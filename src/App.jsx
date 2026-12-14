import React, { useState } from "react";
import { tryGuideTask } from "./demo.js";

const scenes = [
  {
    label: "阅读",
    title: "用 5 分钟读两页。",
    minutes: 5,
    task: "读两页并记下要点",
    description: "合上书，用一句话复述作者的观点。",
  },
  {
    label: "写作",
    title: "用 10 分钟写一段。",
    minutes: 10,
    task: "写完开头的第一稿",
    description: "先写完开头，把润色留给下一轮。",
  },
  {
    label: "备考",
    title: "用 10 分钟重做一题。",
    minutes: 10,
    task: "重做一道错题",
    description: "盖住答案重做一遍，找出走偏的那一步。",
  },
];

export default function App() {
  const [scene, setScene] = useState(scenes[0]);
  return (
    <div className="guide-layout">
      <div className="guide-intro">
        <h2 id="guide-title">这一轮，做什么？</h2>
        <div className="scene-choices" role="radiogroup" aria-label="选择使用场景">
          {scenes.map((item) => (
            <label key={item.label}>
              <input type="radio" name="guide-scene" checked={scene === item} aria-controls="scene-story" onChange={() => setScene(item)} />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </div>
      <article id="scene-story" className="scene-story" aria-labelledby="scene-title">
        <div key={scene.label} className="scene-content">
          <h3 id="scene-title">{scene.title}</h3>
          <p>{scene.description}</p>
        </div>
        <button className="use-task" type="button" onClick={() => tryGuideTask(scene.task, scene.minutes)}>
          使用此任务 <span aria-hidden="true">→</span>
        </button>
      </article>
    </div>
  );
}
