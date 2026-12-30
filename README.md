# JE_UI

减少 AI 生成界面的模板感，提供贴合业务的设计建议。仓库包含中文 Skill **Design Ensemble**、独立提示词和影院交互示例。

欢迎大家试用 JE_UI，也欢迎在 [Issues 留下建议](https://github.com/LisaZhao0709/JE_UI-ai-UI-/issues/new?template=feedback.md)。我们尤其想知道，哪些设计让你少点了几次，哪些地方仍然像套用模板，以及 AI 在哪一步误解了你的需求。

[下载 Skill](https://github.com/LisaZhao0709/JE_UI-ai-UI-/raw/refs/heads/main/design-ensemble.zip) · [查看设计规则](skills/design-ensemble/SKILL.md) · [复制提示词](prompt.txt) · [来源与许可](skills/design-ensemble/NOTICE.md)

## 同一家影院，两种操作场景

观众先浏览影片，选定电影后只切换日期和场次。座位图和核对区都显示开场时间。售票员需要同时查看场次、余座和票价，支持连续选座、部分退票和同片改签。

| 观众选座 | 售票员操作 |
| --- | --- |
| ![观众端](demo/seats-1360.png) | ![售票员端](demo/desk-sale-1400.png) |

[观众选片样图](demo/dark.png) · [手机选座](demo/seats-390.png) · [退票](demo/desk-refund-1400.png) · [改签](demo/desk-change-1400.png) · [售票统计](demo/desktop.png)

[下载完整项目](https://github.com/LisaZhao0709/JE_UI-ai-UI-/archive/refs/heads/main.zip) 并解压，打开根目录的 `index.html` 体验。示例使用虚构电影、生成的剧照和模拟数据，刷新后重置。不会实际支付、出票或退款。

## 安装

下载仓库 ZIP 后解压，复制整个 `skills/design-ensemble` 到项目的 `.agents/skills/`。如果下载的是独立技能包，解压后直接复制其中的 `design-ensemble`。检查路径为 `.agents/skills/design-ensemble/SKILL.md`。在项目中打开新对话。已在个人目录安装时无需重复复制。

> 用 $design-ensemble 改进订单列表。保留筛选和导出。整行打开详情，仅标出超时订单。用模拟订单检查手机布局、键盘操作和弹窗切换。

普通聊天可以复制 [提示词](prompt.txt)，此模式不执行脚本。离线演示可直接打开 [demo/index.html](demo/index.html)。将仓库根目录发布到 GitHub Pages 可作为分享页。

## 在对话里选方案

先判断用户和任务。风格未说明时，先问有没有预想、喜欢的页面或想避开的设计。可以发草图、截图或链接，也可以说“我没想好，先看图”。

根据反馈展示与实际业务相关的样图。无需从固定风格中选择。可以回复“保留这个排版，把时间改成横向排列”或“都不喜欢，换个方向”。认可后再实现。已有明确偏好时不重复提问。

## 能力和开销

| 任务 | 按需读取 | 额外依赖 |
| --- | --- | --- |
| 业务识别和分阶段选稿 | brief.md | 无 |
| 版式与备选构图 | layout.md，必要时 type.md | 无 |
| 提炼重点与操作文案 | copy.md，必要时 labels.md | 无 |
| 数据口径、图表选择 | data.md，必要时 encoding.md | 两期计算用 Node.js 20+ |
| 点击、键盘与弹窗 | interaction.md，必要时 motion-css.md | 无 |
| 浏览器审查和截图对比 | audit.md | Node.js 20+、playwright-core、Chrome 或 Edge |

按 o200k_base 计，入口 492 token。入口和选稿说明共 1,371。布局、交互、数据和审查说明分别另计 281、267、366 和 587。仅计文档文本，不包含任务、脚本输出、截图或模型生成。参考文件按任务由智能体选择。没有后台常驻进程。

## 本地运行

仓库根目录下执行以下命令。仅浏览器测试需要 npm 安装。目录已存在时换一个输出名称。

```sh
cd skills/design-ensemble
node scripts/rates.mjs examples/counts.json
npm ci --ignore-scripts --no-fund --no-audit
node scripts/audit.mjs ../../demo/index.html --flow examples/cinema.json --out ../../.ui-audit/before
# 此时修改目标页面，再用同一批数据复测
node scripts/audit.mjs ../../demo/index.html --flow examples/cinema.json --out ../../.ui-audit/after --before ../../.ui-audit/before
node ../../tests/regression.mjs
```

默认仅浏览并检查页面。传入 `--flow` 后点击指定的详情行，需要按目标页面改写 [测试配置](skills/design-ensemble/examples/cinema.json)。只使用可信、无写入副作用的本地测试页面。脚本限制外部请求，不提供安全隔离。网络依赖或异步数据可能影响结果。输出含截图，请妥善保管。

[检测范围与排查](skills/design-ensemble/references/audit.md) · [样例报告](demo/review/report.json)

## 一次实际修复

800 像素宽度下，异常标签的百分比单独换行。为片名列设置最小宽度，标签保持单行，并增加标签换行检查。复测 390、800、1280 三个宽度，手机与桌面截图保持不变。洋红色表示发生变化的像素，视觉质量仍需看原图。

[修改前](demo/review/before.png) · [修改后](demo/review/after.png) · [像素差异](demo/review/diff.png)

## 试用与反馈

可以先用熟悉的页面试一次。给 AI 一张截图或一段代码，说清谁在用、希望完成什么，再看看改动有没有解决问题。

欢迎分享实际使用中的问题、设计建议或改进前后的对比图。只写一句感受也可以。提交前请遮住姓名、联系方式、订单号和其他私人信息。

[提交反馈](https://github.com/LisaZhao0709/JE_UI-ai-UI-/issues/new?template=feedback.md) · [查看已有讨论](https://github.com/LisaZhao0709/JE_UI-ai-UI-/issues)

## 特别感谢

非常感谢以下项目的作者、维护者和贡献者。你们公开的设计经验、代码和示例，让我们能把界面设计、数据分析与实际操作验证结合起来。欢迎大家访问原仓库，了解和试用各个项目。

| 项目 | 在 JE_UI 中的使用方式 |
| --- | --- |
| [Anthropic / frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | 选用排版与页面结构指导，帮助确定视觉层级。 |
| [Leonxlnx / taste-skill](https://github.com/Leonxlnx/taste-skill) | 参考视觉方案探索方法，改编两期数据比较模块。 |
| [Paul Bakaus / impeccable](https://github.com/pbakaus/impeccable) | 选用操作和表单文案指导，帮助精简界面文字。 |
| [Emil Kowalski / emil-design-eng](https://github.com/emilkowalski/skills/tree/main/skills/emil-design-eng) | 选用按钮按压和弹窗的 CSS 动效示例。 |
| [Vercel Labs / web-design-guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) | 参考键盘操作、焦点与可访问性检查思路，检查脚本独立实现。 |
| [Otabek Abdiraimov / dashboard-design-skill](https://github.com/abdiraimov-otabek/dashboard-design-skill) | 选用图表编码表，参考独立核对数据的测试方法。 |

具体版本、引用文件和改动见[来源记录](skills/design-ensemble/NOTICE.md)。

## 许可

原创内容采用 [MIT](LICENSE)。上游节选及改编代码适用各自许可，随技能保留 [来源说明](skills/design-ensemble/NOTICE.md) 和 licenses 目录。
