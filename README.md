# FocusPom

**简体中文** · [English](./README.en.md)

[在线体验](https://luminous-longma-4a916d.netlify.app/#demo) · [选择任务](https://luminous-longma-4a916d.netlify.app/#guide) · [常见问题](https://luminous-longma-4a916d.netlify.app/#faq)

FocusPom 是一款番茄钟。选一件小事，专心做上几分钟，结束后就能看到这件事花了多少时间。

这个仓库包含用 React 和 Vite 开发的产品官网、交互式计时模拟器和双语个人助手。网页支持桌面和手机浏览。点击顶部语言按钮可在[中文](https://luminous-longma-4a916d.netlify.app/)与[英文](https://luminous-longma-4a916d.netlify.app/en/)之间切换，同一标签页内的计时、任务和统计会保留。

<p align="center">
  <img src="./assets/app-focus.webp" width="22%" alt="手机应用的专注倒计时">
  <img src="./assets/app-tasks.webp" width="22%" alt="今日任务及预计轮数">
  <img src="./assets/app-stats.webp" width="22%" alt="每周专注时长和任务分布">
</p>

## 试一轮 5 分钟的专注

1. 打开[使用场景](https://luminous-longma-4a916d.netlify.app/#guide)，选择「阅读」，点击「使用此任务」。模拟器会选中「读两页并记下要点」。
2. 点击「开始专注」。用前 4 分钟读两页，最后 1 分钟合上书，试着复述一个要点。
3. 到点后点击「查看统计」。这次记录会增加 **1 轮、5 分钟**。下次也可以选「写作」或「备考」，试试 10 分钟。

网页按真实时间倒计时。前三轮结束后可短休 1 分钟，第 4 轮结束后可长休 5 分钟。手机 App 默认每轮专注 25 分钟。

[使用场景](https://luminous-longma-4a916d.netlify.app/#guide)提供六种两步计划。阅读和会议准备用 5 分钟，写作、备考、编程和设计用 10 分钟。选择「使用此任务」即可把任务和建议时长带入待开始的计时器。

## 怎样看人数和进度

- **首页人数**估算最近一分钟内运行过网页专注计时的浏览器数。同一浏览器打开多个标签页只计一次。普通浏览、休息、状态预览和手机 App 使用均不计入。
- **专注趋势**用 D3 绘制示例曲线。移动指针、轻触或按方向键查看各时段的轮数。点「查看我的记录」进入当前标签页的个人统计。

## 个人助手与记录

点击右上角的「AI 助手」，用中文提问。助手可以查看当前标签页的模拟器进度。试试先发箭头左边的问题，再发右边的追问。

| 想了解的内容 | 可以这样问 |
| --- | --- |
| 当前任务和剩余时间 | 我正在做哪项任务？ → 这轮还剩多久？ |
| 专注记录 | 今天完成了几轮？ → 那这周呢？ |
| 时间安排 | 只有 5 分钟怎么复习？ → 那 10 分钟呢？ |
| 网页与 App 的区别 | 模拟器怎么改时长？ → 那手机上呢？ |

- **查看进度**　模拟器的「统计」只计入做完的专注。跳过、休息和状态预览都不计入。官网下方的「专注趋势」使用示例数据。
- **保存数据**　任务、计时状态和记录保存在当前标签页，刷新后可以恢复。手机 App 的记录单独保存。刷新网页会清空对话。
- **调整外观**　移动鼠标会照亮附近的光带，点击或轻触时会泛起波纹。右上角菜单可以切换深浅色，关闭「流动背景」可同时暂停指针动效。默认跟随系统的「减少动态效果」设置。

## 本地开发

建议使用 Node.js 22.12 或更高版本和 npm。

```bash
git clone https://github.com/Utter-kit/focuspom-landing.git
cd focuspom-landing
npm ci
npm run dev
```

打开 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。如果端口已占用，请使用终端显示的地址。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 测试计时恢复、统计、助手问答和周期计算 |
| `npm run build` | 生成可部署的 `dist/` 目录 |
| `npm run preview` | 在本地预览上一次构建的结果 |
| `npm run knowledge` | 重新生成周期数据，并在本地有 PRD 时更新检索索引 |

[Netlify 配置](./netlify.toml)已指定构建命令 `npm run build` 和发布目录 `dist`。

[人数接口](./netlify/functions/focusing.mjs)通过 Netlify Functions 和按部署隔离的 Blobs 存储工作。专注期间每 25 秒发送一次短期随机码，服务端仅保存摘要和接收时间，按 60 秒窗口去重，在后续请求中清理过期条目。浏览器不发送任务内容、专注记录或聊天。禁用存储或开启 GPC、DNT 的浏览器不参与上报。纯静态预览或接口不可用时，首页隐藏人数，计时照常使用。

## 维护指南

| 模块 | 主要文件 |
| --- | --- |
| 页面与使用场景 | [中文](./index.html) · [英文](./en/index.html) · [App.jsx](./src/App.jsx) |
| 模拟器与记录 | [demo.js](./src/demo.js) · [simulator.mjs](./src/simulator.mjs) |
| 问题匹配与上下文 | [中文问答](./src/assistant.mjs) · [英文问答](./src/assistant-en.mjs) · [会话上下文](./src/assistant-context.mjs) |
| 产品知识与周期计算 | [prd.mjs](./src/prd.mjs) · [product-guides.mjs](./src/product-guides.mjs) · [focus-cycles.mjs](./src/focus-cycles.mjs) |
| 动态背景 | [WebGL 2](./src/section-scenery.js) · [指针光效](./src/pointer-light.js) · [着色器](./src/silk.frag) · [Canvas 备用实现](./src/light-currents.js) |
| 视觉与数据 | [页面样式](./src/landing.css) · [场景计划](./src/locale.mjs) · [示例趋势](./src/trend.mjs) · [网页人数](./src/presence.mjs) |

### 更新知识库

助手在浏览器里匹配问题和产品回答，中英文页面共用模拟器数据和周期计算逻辑。中文助手还会使用[检索索引](./src/prd-index.json)。开发、测试和构建前会自动生成约 16 MB 的周期数据，浏览器按需读取。读取失败时，助手用同一公式在本地计算。

只有从产品需求文档（PRD）重建索引时才需要 Python 3。把 `FocusPom-PRD.docx` 放到项目根目录，运行 `npm run knowledge`，再核对相关回答并运行 `npm test`。原始文档和完整副本 `src/prd-data.json` 仅保留在本地。

### 背景效果来源

流动背景改编自 David Haz 的 React Bits Silk 效果。相关许可见 [React Bits 许可文件](./public/react-bits-license.txt)。
