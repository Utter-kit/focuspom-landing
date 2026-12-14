# FocusPom

[简体中文](./README.md) · **English**

[Live demo](https://luminous-longma-4a916d.netlify.app/#demo) · [Choose a task](https://luminous-longma-4a916d.netlify.app/#guide) · [FAQ](https://luminous-longma-4a916d.netlify.app/#faq)

FocusPom is a Pomodoro timer. Pick a small task, give it a few minutes of undivided attention, then see how much time you spent on it.

This repository contains the React and Vite website, an interactive timer simulator, and a built-in assistant. The live site works on desktop and mobile and uses Simplified Chinese. The previews below show the mobile app screens in English.

<p align="center">
  <img src="./assets/app-focus-en.webp" width="22%" alt="Focus timer with 14 minutes and 20 seconds left in session 2 of 4">
  <img src="./assets/app-tasks-en.webp" width="22%" alt="Today's tasks with Draft the product spec in progress">
  <img src="./assets/app-stats-en.webp" width="22%" alt="Weekly stats showing 18 sessions and 7.5 hours of focus time">
</p>

## Try a five-minute session

1. Open [Choose a task](https://luminous-longma-4a916d.netlify.app/#guide). Select **阅读** (Reading), then **使用此任务** (Use this task). The simulator selects “Read two pages and note the key points.”
2. Click **开始专注** (Start focus). Spend four minutes reading two pages. Close the book and use the last minute to recall one key idea.
3. When the timer ends, click **查看统计** (View stats). Your totals increase by **one session and five minutes**. For a ten-minute session, try **写作** (Writing) or **备考** (Exam prep).

The web timer runs in real time. You can take a one-minute break after each of the first three sessions and a five-minute break after the fourth. The mobile app defaults to 25-minute focus sessions.

## Assistant and session history

Open **AI 助手** in the upper-right corner and ask a question in Chinese. The assistant can check your progress in the current tab. Send the prompt to the left of each arrow first, then try the follow-up on the right.

| What to ask | Try these Chinese prompts |
| --- | --- |
| Current task and time left | 我正在做哪项任务？ → 这轮还剩多久？ |
| Sessions completed today, then this week | 今天完成了几轮？ → 那这周呢？ |
| A five-minute study plan, then a ten-minute one | 只有 5 分钟怎么复习？ → 那 10 分钟呢？ |
| Changing session length on the web, then on the phone | 模拟器怎么改时长？ → 那手机上呢？ |

- The simulator’s **统计** (Stats) tab counts completed sessions. Skipped sessions, breaks, and previews do not count. The **专注趋势** (Focus trends) chart farther down the page uses sample data.
- **Refreshing the page** preserves tasks, timer state, and completed sessions in the same tab, but clears the conversation. The mobile app keeps separate records.
- Use the **upper-right menu** to switch themes or pause the animated background. Motion follows your system’s reduced motion preference by default.

## Local development

We recommend Node.js 22.12 or later and npm.

```bash
git clone https://github.com/Utter-kit/focuspom-landing.git
cd focuspom-landing
npm ci
npm run dev
```

Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/). If that port is busy, use the address printed in the terminal.

| Command | What it does |
| --- | --- |
| `npm test` | Test timer recovery, statistics, assistant replies, and cycle calculations |
| `npm run build` | Build the deployable site in `dist/` |
| `npm run preview` | Serve the last production build locally |
| `npm run knowledge` | Regenerate cycle data and refresh the search index if the local PRD is available |

The [Netlify configuration](./netlify.toml) sets the build command to `npm run build` and the publish directory to `dist`.

## Maintainer guide

| Area | Main files |
| --- | --- |
| Page and task examples | [index.html](./index.html) · [App.jsx](./src/App.jsx) |
| Simulator and history | [demo.js](./src/demo.js) · [simulator.mjs](./src/simulator.mjs) |
| Question matching and conversation context | [assistant.mjs](./src/assistant.mjs) · [assistant-context.mjs](./src/assistant-context.mjs) |
| Product knowledge and cycle calculations | [prd.mjs](./src/prd.mjs) · [product-guides.mjs](./src/product-guides.mjs) · [focus-cycles.mjs](./src/focus-cycles.mjs) |
| Animated background | [WebGL 2](./src/section-scenery.js) · [Shader](./src/silk.frag) · [Canvas fallback](./src/light-currents.js) |

### Updating the knowledge base

The assistant matches questions to product answers in the browser using the included [search index](./src/prd-index.json). Development, test, and build commands generate about 16 MB of cycle data. The browser loads only the data it needs. If the lookup fails, the assistant uses the same formula locally.

Python 3 is only needed to rebuild the index from the product requirements document (PRD). Place `FocusPom-PRD.docx` at the project root and run `npm run knowledge`. Review the affected answers and run `npm test`. The original document and its full text in `src/prd-data.json` stay local.

### Background credits

The animated background adapts David Haz’s Silk effect from React Bits. See the [React Bits license](./public/react-bits-license.txt) for details.
