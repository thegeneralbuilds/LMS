import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { AuthGate } from "./auth/AuthGate";
import { AppErrorBoundary } from "./components/shared/AppErrorBoundary";
import { installGlobalErrorHandlers, logLmsError } from "./lib/logger";
import "./styles.css";

installGlobalErrorHandlers();

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    const appBaseUrl = new URL(import.meta.env.BASE_URL, window.location.href);
    const serviceWorkerUrl = new URL("sw.js", appBaseUrl);

    navigator.serviceWorker
      .register(serviceWorkerUrl, { scope: appBaseUrl.pathname })
      .catch((error) => {
        console.error("LMS service worker registration failed:", error);
      });
  });
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppErrorBoundary><AuthGate><App /></AuthGate></AppErrorBoundary>
  </React.StrictMode>
);