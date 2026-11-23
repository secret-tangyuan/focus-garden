<!-- 站群根规范指针 -->
> 本项目遵循站群规范。根文档在 `C:\Users\Administrator\Desktop\works\web_work\`：
> - **常用规范**（怎么做）：`../../AGENTS.md`
> - **设计规范**（长什么样）：`../../design.md`
> - **全局跨项目规范**：`C:\Users\Administrator\.codex\AGENTS.md`
>
> 与根规范冲突时以根规范为准；下面只写**本项目特有**的内容。
<!-- /站群根规范指针 -->

## 本项目特有约定

- 专注学习站 `focus.secret-tangyuan.com`，Nuxt 3，**基于上游 FocusTide（MIT）改造**：上游远端 `upstream` = Hanziness/FocusTide，LICENSE 与 `NOTICE.md` 保留在仓库根目录，改造说明写 `NOTICE.md`。
- 数据（树、专注记录、登录记录）存在浏览器 localStorage，**未接服务端**；跨设备同步要另做 auth-center 接口。
- 本地构建 `scripts/build_wsl_test_env.sh`；地址唯一来源 `deploy/env/local.env`（`FOCUS_BASE_URL` / `FOCUS_HOST`）。
- 图标用 `@tabler/icons-vue`（本仓已在用，是站群图标集基准）。

