import React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { restoreReadingPosition } from "./navigation.js";
import "./section-scenery.js";

// Give the browser the full page height before it restores a history entry.
const guide = createRoot(document.getElementById("root"));
flushSync(() => {
  guide.render(<React.StrictMode><App /></React.StrictMode>);
});
restoreReadingPosition();
