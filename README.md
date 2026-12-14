# FocusPom Landing Page

FocusPom 是一个基于 React + Vite 的动态产品官网，用来展示 iOS 专注番茄钟应用的核心功能、视觉风格和交互体验。

线上入口为 [FocusPom 交互演示](https://luminous-longma-4a916d.netlify.app/#demo)。顶栏右侧的「AI 助手」提供产品问答，菜单里可以暂停背景、切换深浅色。背景也会遵循系统的减少动态效果设置。

## 功能亮点

- iOS 专注番茄钟产品介绍
- 阅读 5 分钟、写作或错题 10 分钟，示例任务可直接带入模拟器
- 网页模拟器支持 5 或 10 分钟真实倒计时、1 分钟短休和每四轮 5 分钟长休；本标签页刷新可恢复，完整专注会计入任务和模拟器统计
- 阅读、写作和备考指南，示例任务可以直接带入计时器
- 任务进度、统计复盘和模拟手机的实时活动预览
- 助手按 FocusTime 原生 App 和网页演示分别说明操作，支持查询自定义专注周期的用时。构建时根据 App 支持的四项设置生成周期表，查询时按专注分钟数读取对应文件。
- 首屏至页脚使用冷白色放射光束，光源随标题位置调整，离开视口即暂停
- 响应式布局，适配桌面和移动端
- Netlify 部署配置已包含

## 技术栈

- React
- Vite
- CSS Animations
- Netlify

## 本地运行

建议使用 Node.js 22.12 或更高版本。在仓库根目录安装锁定的依赖。

```bash
npm ci
```

启动开发服务器：

```bash
npm run dev
```

默认访问：

```text
http://127.0.0.1:5173/
```

也可以指定端口：

```bash
npm run dev -- --host 0.0.0.0 --port 5174
```

## 构建

### 个人助手知识库

仓库自带检索索引 `src/prd-index.json` 和产品问答，克隆后即可运行。开发、测试和构建前会自动生成约 16 MB 的专注周期数据。助手在当前页面读取计时、任务和统计记录。

如需更新索引，将 `FocusPom-PRD.docx` 放在项目根目录，安装 Python 3 后运行 `npm run knowledge`。脚本会核对原文并更新索引。原文和完整副本 `src/prd-data.json` 仅保存在本地。产品规则有变化时，请一并核对 `src/prd.mjs`、`src/product-guides.mjs` 和 `src/assistant.mjs` 里的回答。

运行测试

```bash
npm test
```

### 构建网站

```bash
npm run build
```

构建产物会生成在：

```text
dist/
```

## Netlify 部署

仓库根目录的 `netlify.toml` 已将构建命令设为 `npm run build`，发布目录设为 `dist`。知识库文件缺失时，网站返回 404，助手改用本地公式计算周期。

## 项目结构

```text
.
├── assets/
│   ├── alpine-tech-landscape.png
│   ├── app-focus.webp
│   ├── app-stats.webp
│   ├── app-tasks.webp
│   ├── focuspom-overview.png
│   └── focuspom-prototype-full.png
├── public/assets/
│   ├── focuspom-demo.png
│   └── focuspom-screens.png
├── src/
│   ├── App.jsx
│   ├── section-scenery.js
│   ├── section-scenery.css
│   ├── demo.js
│   ├── main.jsx
│   ├── navigation.js
│   ├── dialogs.css
│   ├── timer.css
│   ├── scenery.css
│   └── styles.css
├── index.html
├── netlify.toml
├── package.json
└── README.md
```

## 设计方向

首屏到页脚都有两层朝不同方向流动的光带。Canvas 在可见区域实时绘制光带，标题后的冷白光束独立转动。背景默认跟随系统动态偏好，也可以在菜单中开启或暂停。
