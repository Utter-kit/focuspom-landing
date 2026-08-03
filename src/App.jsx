import { useEffect, useMemo, useRef, useState } from "react";

const phases = [
  { id: "focus", label: "专注", minutes: 25, tone: "#ff7a50" },
  { id: "short", label: "短休", minutes: 5, tone: "#2ff3a6" },
  { id: "deep", label: "长休", minutes: 15, tone: "#5dd7ff" },
];

const cards = [
  ["I", "iOS 专注番茄钟", "面向学生、创作者和知识工作者，把专注计时、任务推进、休息提醒和复盘统计放进一个清爽流程。"],
  ["II", "25 / 5 / 15 节奏", "默认 25 分钟专注、5 分钟短休息，完成 4 轮后自动进入 15 分钟长休息。"],
  ["III", "任务自动联动", "专注页可关联当前任务；每完成一个番茄，任务进度自动 +1，减少手动记录。"],
  ["IV", "灵动岛与锁屏", "后台专注时通过 Live Activity 同步剩余时间、轮次和状态，支持通知与触觉反馈。"],
  ["V", "统计复盘", "统计页支持周、月、年筛选，用柱状图和完成趋势看见专注效率变化。"],
  ["VI", "AI 产品助手", "内置说明书知识库，可回答六种状态、任务联动、系统要求、预约试用和学习效率建议。"],
];

const stats = [
  { label: "默认节奏", value: "25/5/15" },
  { label: "专注状态", value: "6 种" },
  { label: "系统要求", value: "iOS 17+" },
];

function usePointerGlow() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (reduce || !fine) return;

    let raf = 0;
    const move = (event) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        document.documentElement.style.setProperty("--x", `${event.clientX}px`);
        document.documentElement.style.setProperty("--y", `${event.clientY}px`);
        raf = 0;
      });
    };

    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);
}

function useReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("is-visible");
        });
      },
      { threshold: 0.16 }
    );

    document.querySelectorAll(".reveal").forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
}

function App() {
  usePointerGlow();
  useReveal();

  const [activePhase, setActivePhase] = useState(phases[0]);
  const [intensity, setIntensity] = useState(68);
  const [chatOpen, setChatOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([
    { from: "bot", text: "你好，我是 FocusPom AI 助手。可以问我番茄节奏、统计复盘、灵动岛和预约试用。" },
  ]);
  const heroRef = useRef(null);

  const ringStyle = useMemo(
    () => ({
      "--phase-color": activePhase.tone,
      "--ring": 628 * (1 - intensity / 100),
    }),
    [activePhase, intensity]
  );

  function handleHeroMove(event) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    heroRef.current.style.setProperty("--tilt-x", `${x * 10}deg`);
    heroRef.current.style.setProperty("--tilt-y", `${y * -8}deg`);
  }

  function askBot(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;
    const reply = text.includes("预约")
      ? "可以。点击右上角或首屏按钮的「预约试用」，留下姓名和联系方式即可。"
      : text.includes("灵动岛")
        ? "FocusPom 会在灵动岛和锁屏展示剩余时间、轮次与当前阶段，后台专注也不丢状态。"
        : "FocusPom 默认 25 分钟专注、5 分钟短休息、4 轮后 15 分钟长休息，并自动记录任务进度。";
    setMessages((items) => [...items, { from: "user", text }, { from: "bot", text: reply }]);
    setQuestion("");
  }

  return (
    <>
      <div className="ambient" aria-hidden="true">
        <div className="cursorGlow" />
        <div className="aurora auroraA" />
        <div className="aurora auroraB" />
        <div className="dataRibbon ribbonA" />
        <div className="dataRibbon ribbonB" />
        <div className="starField" />
        <div className="scan" />
        <div className="romanGhost">FOCVS</div>
      </div>

      <header className="topbar">
        <a className="brand" href="#top" aria-label="FocusPom 首页">
          <span className="brandMark">F</span>
          <span>FocusPom</span>
        </a>
        <nav>
          <a href="#experience">Experience</a>
          <a href="#motion">Motion</a>
          <a href="#assistant">Assistant</a>
        </nav>
        <button className="pillButton" type="button" onClick={() => setChatOpen(true)}>
          AI Concierge
        </button>
      </header>

      <main id="top">
        <section className="hero">
          <div className="heroBackdrop" />
          <div className="heroCopy reveal">
            <p className="kicker">Roman Serif · Landscape Technology</p>
            <h1>
              Clarity in an
              <span>Endlessly Noisy</span>
              Universe
            </h1>
            <p>
              FocusPom 把专注计时、任务推进和 AI 咨询包进一层会呼吸的风景科技界面。
            </p>
            <div className="heroActions">
              <button className="primary" type="button" onClick={() => setChatOpen(true)}>
                Start the Flow
              </button>
              <a className="secondary" href="#experience">
                Explore Motion
              </a>
            </div>
          </div>

          <div
            className="deviceStage reveal"
            ref={heroRef}
            onPointerMove={handleHeroMove}
            onPointerLeave={() => {
              heroRef.current?.style.setProperty("--tilt-x", "0deg");
              heroRef.current?.style.setProperty("--tilt-y", "0deg");
            }}
            style={ringStyle}
          >
            <div className="glassOrbit orbitOne" />
            <div className="glassOrbit orbitTwo" />
            <div className="phone">
              <div className="island">
                <span />
                {activePhase.label} {activePhase.minutes}:00
              </div>
              <div className="phoneScreen">
                <p className="phoneKicker">Today</p>
                <h2>{activePhase.label}</h2>
                <div className="timerRing">
                  <svg viewBox="0 0 220 220">
                    <circle cx="110" cy="110" r="100" />
                    <circle className="progress" cx="110" cy="110" r="100" />
                  </svg>
                  <strong>{activePhase.minutes}:00</strong>
                </div>
                <div className="phaseButtons">
                  {phases.map((phase) => (
                    <button
                      key={phase.id}
                      className={phase.id === activePhase.id ? "active" : ""}
                      type="button"
                      onClick={() => setActivePhase(phase)}
                    >
                      {phase.label}
                    </button>
                  ))}
                </div>
                <label className="intensity">
                  光效强度
                  <input
                    type="range"
                    min="32"
                    max="96"
                    value={intensity}
                    onChange={(event) => setIntensity(Number(event.target.value))}
                  />
                </label>
              </div>
            </div>
          </div>
        </section>

        <section className="ticker" aria-label="动态关键词">
          <div>
            <span>25 MIN FOCUS</span>
            <span>5 MIN REST</span>
            <span>15 MIN DEEP REST</span>
            <span>LIVE ACTIVITY</span>
            <span>TASK SYNC</span>
            <span>AI ASSISTANT</span>
            <span>FOCUSPOM</span>
          </div>
        </section>

        <section className="section experience" id="experience">
          <div className="sectionHead reveal">
            <p className="kicker">Product Manual Highlights</p>
            <h2>说明书里的核心能力</h2>
            <p>这些内容来自 FocusPom 产品说明：节奏、状态、任务、统计、提醒和 AI 咨询都放在第一屏之后，方便用户快速理解产品。</p>
          </div>
          <div className="cardGrid">
            {cards.map(([num, title, text], index) => (
              <article className={`motionCard reveal card${index}`} key={title}>
                <span className="cardNumber">{num}</span>
                <div className="cardText">
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="section motionLab" id="motion">
          <div className="landscapePanel reveal">
            <img src="/assets/alpine-tech-landscape.png" alt="雪山湖泊与未来科技线框融合的风景背景" />
            <div className="panelMotion" aria-hidden="true">
              <span className="node nodeA" />
              <span className="node nodeB" />
              <span className="node nodeC" />
              <span className="trace traceA" />
              <span className="trace traceB" />
              <span className="trace traceC" />
            </div>
            <div className="panelCopy">
              <p className="kicker">Scenic Intelligence</p>
              <h2>把专注状态放进风景里</h2>
              <p>FocusPom 用橙红表示专注、绿色表示短休息、蓝色表示长休息；时间、轮次和任务进度会同步到页面演示、锁屏与灵动岛。</p>
            </div>
          </div>
          <div className="statsStrip reveal">
            {stats.map((item) => (
              <div key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="section assistantBlock" id="assistant">
          <div className="assistantCopy reveal">
            <p className="kicker">AI Concierge</p>
            <h2>产品咨询也变成沉浸式交互</h2>
            <p>保留 AI 客服能力，同时用更艺术化的浮层和动态反馈，让它像产品体验的一部分。</p>
          </div>
          <button className="launchChat reveal" type="button" onClick={() => setChatOpen(true)}>
            Open Assistant
          </button>
        </section>
      </main>

      <aside className={`chatPanel ${chatOpen ? "open" : ""}`} aria-hidden={!chatOpen}>
        <div className="chatHead">
          <div>
            <strong>FocusPom Oracle</strong>
            <span>Roman tech assistant</span>
          </div>
          <button type="button" onClick={() => setChatOpen(false)} aria-label="关闭 AI 助手">
            ×
          </button>
        </div>
        <div className="chatBody">
          {messages.map((message, index) => (
            <p className={message.from} key={`${message.from}-${index}`}>
              {message.text}
            </p>
          ))}
        </div>
        <form className="chatForm" onSubmit={askBot}>
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="问：灵动岛怎么展示？"
          />
          <button type="submit">Send</button>
        </form>
      </aside>
    </>
  );
}

export default App;
