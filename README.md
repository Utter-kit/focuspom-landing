# FocusPom Landing Page

FocusPom 是一个基于 React + Vite 的动态产品官网，用来展示 iOS 专注番茄钟应用的核心功能、视觉风格和交互体验。

页面融合了罗马衬线艺术字、雪山湖泊风景、科技扫描线、数据轨道、玻璃面板和多层动态动画，适合作为产品展示页、作品集项目或 Netlify 静态站点部署。

## 功能亮点

- iOS 专注番茄钟产品介绍
- 25 / 5 / 15 番茄工作节奏展示
- 专注、短休、长休三种状态切换
- 任务进度、统计复盘、灵动岛与锁屏说明
- AI 产品助手弹窗交互
- 鼠标跟随光晕、极光、扫描线、轨道、卡片扫光等动态效果
- 响应式布局，适配桌面和移动端
- Netlify 部署配置已包含

## 技术栈

- React
- Vite
- CSS Animations
- Netlify

## 本地运行

安装依赖：

```bash
npm install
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

```bash
npm run build
```

构建产物会生成在：

```text
dist/
```

## Netlify 部署

项目已经包含 `netlify.toml`：

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

Netlify 配置：

- Build command: `npm run build`
- Publish directory: `dist`

## 项目结构

```text
.
├── assets/
│   ├── alpine-tech-landscape.png
│   ├── focuspom-demo.png
│   ├── focuspom-overview.png
│   ├── focuspom-prototype-full.png
│   └── focuspom-screens.png
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── index.html
├── netlify.toml
├── package.json
└── README.md
```

## 设计方向

页面采用深色科技视觉基调，搭配青色、珊瑚色、金色和蓝色光效。大标题使用罗马衬线字体栈，形成更强的作品集和高级官网气质。

主要视觉资产 `assets/alpine-tech-landscape.png` 是为首屏生成的风景科技背景图，用来承载雪山、湖面、极光和透明数据界面的氛围。
