# Design Ensemble 1.2.0

将整个 design-ensemble 文件夹复制到项目的 `.agents/skills/`。不要只复制 SKILL.md。打开新对话，输入 `$design-ensemble 改进当前页面，保留业务逻辑`。同一作用域保留一份。

- 设计规则不依赖任何工具。两期计算需要 Node.js 20 或更高版本。在此目录运行 `node scripts/rates.mjs examples/counts.json`。
- 浏览器检查需要本机 Chrome、Edge 或配套 Chromium。首次在此目录执行 `npm ci --ignore-scripts --no-audit --no-fund`，仅安装锁定版本的 playwright-core。
- 示例命令为 `node scripts/audit.mjs http://127.0.0.1:3000 --out .ui-audit/check1`。交互测试和截图对比见 [审查说明](references/audit.md)。仅限可信本地页面，输出不要提交到公共仓库。

[来源与许可证](NOTICE.md)
