# FocusPom

[简体中文](./README.md) · **English**

[Live demo](https://luminous-longma-4a916d.netlify.app/en/#demo) · [Choose a task](https://luminous-longma-4a916d.netlify.app/en/#guide) · [FAQ](https://luminous-longma-4a916d.netlify.app/en/#faq)

FocusPom is a Pomodoro timer. Pick a small task, give it a few minutes of undivided attention, then see how much time you spent on it.

This repository contains the React and Vite website, an interactive timer simulator, and a built-in assistant. Both the [English](https://luminous-longma-4a916d.netlify.app/en/) and [Chinese](https://luminous-longma-4a916d.netlify.app/) pages work on desktop and mobile. Use the language switch in the header to keep your timer, tasks and stats in the same tab.

<p align="center">
  <img src="./assets/app-focus-en.webp" width="22%" alt="Focus timer with 14 minutes and 20 seconds left in session 2 of 4">
  <img src="./assets/app-tasks-en.webp" width="22%" alt="Today's tasks with Draft the product spec in progress">
  <img src="./assets/app-stats-en.webp" width="22%" alt="Weekly stats showing 18 sessions and 7.5 hours of focus time">
</p>

## Try a five-minute session

1. Open [Choose a task](https://luminous-longma-4a916d.netlify.app/en/#guide). Select **Reading**, then **Use this task**. The simulator selects “Read two pages.”
2. Click **Start focus**. Spend four minutes reading two pages. Close the book and use the last minute to recall one key idea.
3. When the timer ends, click **View stats**. Your totals increase by **one session and five minutes**. For a ten-minute session, try **Writing** or **Exam prep**.

The web timer runs in real time. You can take a one-minute break after each of the first three sessions and a five-minute break after the fourth. The mobile app defaults to 25-minute focus sessions.

[Use cases](https://luminous-longma-4a916d.netlify.app/en/#guide) offers six two-step plans. Reading and meeting prep take five minutes. Writing, exam prep, coding and design take ten. Select **Use this task** to load the task and its suggested duration into the idle timer.

## Activity and progress

- **Web focus** estimates how many unique browsers ran a focus timer in the past minute. Multiple tabs in the same browser count once. Browsing, breaks, previews and mobile app use are excluded.
- **Focus trends** uses D3 to plot sample data. Hover, tap or use the arrow keys to inspect each period. Choose **See my stats** to view your own records in this tab.

## Assistant and session history

Open **AI Assistant** in the upper-right corner, or tap **Ask AI** on your phone. The assistant can check your progress in the current tab. Send the prompt to the left of each arrow first, then try the follow-up on the right.

| What to ask | Try these prompts |
| --- | --- |
| Current task and time left | What am I working on? → How much time is left? |
| Sessions completed today, then this week | How many sessions have I finished today? → What about this week? |
| A five-minute study plan, then a ten-minute one | How can I study for 5 minutes? → What about 10 minutes? |
| Changing session length on the web, then on the phone | How do I change the duration? → What about the app? |

- The simulator’s **Stats** tab counts completed sessions. Skipped sessions, breaks, and previews do not count. The **Focus trends** chart farther down the page uses sample data.
- **Refreshing the page** preserves tasks, timer state, and completed sessions in the same tab, but clears the conversation. The mobile app keeps separate records.
- Move your pointer to light up the background, or click or tap to send out a ripple. Use the **upper-right menu** to switch themes or turn off **Motion** to pause both the background and pointer effects. Motion follows your system’s reduced motion preference by default.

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

The [activity endpoint](./netlify/functions/focusing.mjs) uses a Netlify Function and deploy-specific Blobs. During focus, the browser sends a short-lived random code every 25 seconds. Only its hash and server receipt time are stored. Requests count unique hashes over 60 seconds and clean up expired entries. Tasks, session history and chats stay local. Browsers with storage disabled, Global Privacy Control or Do Not Track enabled skip reporting. On static previews or if the endpoint is unavailable, the count disappears and the timer keeps working.

## Maintainer guide

| Area | Main files |
| --- | --- |
| Page and task examples | [English](./en/index.html) · [Chinese](./index.html) · [App.jsx](./src/App.jsx) |
| Simulator and history | [demo.js](./src/demo.js) · [simulator.mjs](./src/simulator.mjs) |
| Question matching and conversation context | [English](./src/assistant-en.mjs) · [Chinese](./src/assistant.mjs) · [Session context](./src/assistant-context.mjs) |
| Product knowledge and cycle calculations | [prd.mjs](./src/prd.mjs) · [product-guides.mjs](./src/product-guides.mjs) · [focus-cycles.mjs](./src/focus-cycles.mjs) |
| Animated background | [WebGL 2](./src/section-scenery.js) · [Pointer light](./src/pointer-light.js) · [Shader](./src/silk.frag) · [Canvas fallback](./src/light-currents.js) |
| Design and data | [Page styles](./src/landing.css) · [Task plans](./src/locale.mjs) · [Sample chart](./src/trend.mjs) · [Web activity](./src/presence.mjs) |

### Updating the knowledge base

The assistant answers locally in both languages. The [English replies](./src/assistant-en.mjs) and [Chinese replies](./src/assistant.mjs) share simulator data and cycle calculations. The Chinese assistant also uses the included [search index](./src/prd-index.json). Development, test, and build commands generate about 16 MB of cycle data. The browser loads only the data it needs. If the lookup fails, the assistant uses the same formula locally.

Python 3 is only needed to rebuild the index from the product requirements document (PRD). Place `FocusPom-PRD.docx` at the project root and run `npm run knowledge`. Review the affected answers and run `npm test`. The original document and its full text in `src/prd-data.json` stay local.

### Background credits

The animated background adapts David Haz’s Silk effect from React Bits. See the [React Bits license](./public/react-bits-license.txt) for details.
