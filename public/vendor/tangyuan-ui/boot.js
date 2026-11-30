/**
 * 首屏加载层控制脚本
 *
 * 为什么是同源外链而不是内联 <script>：
 *   主站 CSP 为 `script-src 'self'`（无 unsafe-inline），内联脚本会被浏览器直接拦掉。
 *   内联 <style> 是允许的（style-src 含 'unsafe-inline'），所以样式走 index.html 内联。
 *
 * 职责：
 *   1. 首帧前同步主题，避免加载层配色与站点主题不一致造成闪色
 *   2. 内容就绪 + logo 画完一轮后淡出加载层
 *   3. bfcache 恢复 / 资源异常 / 超时 三重兜底，绝不让加载层永久遮挡页面
 */
(function () {
  'use strict'

  var THEME_KEY = 'secret-tangyuan:theme'
  /** 超过这个时间还没就绪，才把加载层亮出来（快的时候完全不放） */
  var SHOW_DELAY = 350
  /** 加载层露出超过这个时间还没撤，就告诉访客我们在做什么 */
  var HINT_DELAY = 1000
  var MAX_MS = 30000

  var start = Date.now()
  var hintTimer = 0
  var contentReady = false
  var shown = false
  var removed = false
  var showTimer = 0

  // 1) 主题同步：站点默认暗色，手动切换存 localStorage
  try {
    var stored = localStorage.getItem(THEME_KEY)
    if (stored === 'light' || stored === 'dark') {
      document.documentElement.setAttribute('data-theme', stored)
    }
  } catch (e) { /* 隐私模式下 localStorage 可能不可用，忽略 */ }

  function bootEl() {
    return document.getElementById('boot')
  }

  function show() {
    if (shown || removed) return
    shown = true
    var el = bootEl()
    if (el) el.classList.add('is-visible')
    window.clearTimeout(hintTimer)
    hintTimer = window.setTimeout(showHint, HINT_DELAY)
  }

  /** 加载层停留超过 1s：补一句「正在加速构建」，别让人以为卡死 */
  function showHint() {
    if (removed) return
    var el = bootEl()
    if (!el || el.querySelector('.boot-hint')) return
    var hint = document.createElement('p')
    hint.className = 'boot-hint'
    hint.textContent = '请稍后，我们正在加速构建'
    el.appendChild(hint)
  }

  function remove() {
    if (removed) return
    removed = true
    var el = bootEl()
    if (!el) return
    el.classList.add('is-done')
    el.classList.remove('is-visible')
    // 不依赖 transitionend：动画被跳过/中断时也要能移除
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el)
    }, 420)
  }

  // 慢加载才亮：350ms 内就绪的页面一次都不会闪
  showTimer = window.setTimeout(function () {
    if (!contentReady) show()
  }, SHOW_DELAY)

  // 供 main.ts 调用：Vue 已挂载、内容可见 → 立刻收
  window.__boot = {
    ready: function () {
      contentReady = true
      window.clearTimeout(showTimer)
      remove()
    },
    fail: function () {
      contentReady = true
      window.clearTimeout(showTimer)
      remove()
    },
  }

  // bfcache 恢复：页面已是完整状态，不该再有加载层
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) remove()
  })

  // 兜底：脚本异常 / 长时间卡住也要把加载层撤掉
  window.addEventListener('error', function () { remove() })
  window.addEventListener('unhandledrejection', function () { remove() })
  setTimeout(remove, MAX_MS)
})()
