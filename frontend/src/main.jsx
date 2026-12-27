import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import ThemeProvider from "./workbench/ThemeProvider";
import "./workbench/theme.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>,
);
