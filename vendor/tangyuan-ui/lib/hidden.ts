/**
 * 被管理员设为「不显示」的文案键集合。
 *
 * 约定：管理员把某条文案清空 = 这条元素在页面上不显示。
 * 单独记一份集合，是因为 i18n 对空字符串的返回并不稳定
 * （可能回退到基准值，也可能吐出 key 本身），
 * 所以要隐藏的地方一律用 isHidden(key) 判断，不依赖 t() 的空值行为。
 */
export const hiddenKeys = new Set<string>()

/** 这条文案是否被设为不显示。 */
export function isHidden(key: string): boolean {
  return hiddenKeys.has(key)
}