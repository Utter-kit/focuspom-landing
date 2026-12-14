import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./navigation.js";
import "./section-scenery.js";
import "./localization.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
