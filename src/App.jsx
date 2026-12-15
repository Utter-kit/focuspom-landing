import React, { useLayoutEffect, useState } from "react";
import { tryGuideTask } from "./demo.js";
import { copy, scenes } from "./locale.mjs";

function selectedScene() {
  try {
    return scenes.find(scene => scene.id === Number(sessionStorage.getItem("focuspom.scene"))) ?? scenes[0];
  } catch { return scenes[0]; }
}

export default function App() {
  const [scene, setScene] = useState(selectedScene);
  const minute = copy(" 分钟", " min");
  // The guide fills an initially empty section above the gallery and stats.
  // Align a deep link after that section has its final height.
  useLayoutEffect(() => {
    if (!location.hash || performance.getEntriesByType("navigation")[0]?.type === "back_forward") return;
    const section = document.getElementById(location.hash.slice(1));
    if (section?.matches("main, section, details, #phoneDemo")) {
      section.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, []);

  function select(item) {
    setScene(item);
    try { sessionStorage.setItem("focuspom.scene", item.id); } catch { /* Memory-only mode. */ }
  }
  return (
    <div className="guide-layout">
      <div className="guide-intro">
        <span className="chapter">{copy("使用场景", "Use cases")}</span>
        <h2 id="guide-title">{copy("这一轮，做什么？", "What will you tackle?")}</h2>
        <div className="scene-choices" role="radiogroup" aria-label={copy("选择使用场景", "Choose a task type")}>
          {scenes.map((item) => (
            <label key={item.label}>
              <input type="radio" name="guide-scene" checked={scene === item} aria-controls="scene-story" onChange={() => select(item)} />
              <span>
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d={item.icon} />
                </svg>
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>
      <article id="scene-story" className="scene-story" aria-labelledby="scene-title">
        <div key={scene.id} className="scene-content" aria-live="polite">
          <h3 id="scene-title">{scene.title}</h3>
          <div className="scene-scale" aria-hidden="true">
            {Array.from({ length: scene.minutes }, (_, i) =>
              <i key={i} className={i < scene.first ? "work" : "finish"} style={{ "--step": i }} />
            )}
          </div>
          <ol className="scene-steps">
            {scene.steps.map((step, i) => (
              <li key={step}><strong>{i ? scene.minutes - scene.first : scene.first}{minute}</strong>{step}</li>
            ))}
          </ol>
        </div>
        <button className="use-task" type="button" onClick={() => tryGuideTask(scene)}>
          {copy("使用此任务", "Use this task")} <span aria-hidden="true">→</span>
        </button>
      </article>
    </div>
  );
}
