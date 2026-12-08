import React from "react";
import ReactDOM from "react-dom/client";
// @ts-ignore App.tsx requires the JSX compiler option, which is not set here.
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);