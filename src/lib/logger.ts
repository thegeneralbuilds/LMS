export type LmsLogLevel = "debug" | "info" | "warn" | "error";
export type LmsLogEntry = {
  id: string;
  level: LmsLogLevel;
  code: string;
  message: string;
  timestamp: string;
  context?: Record<string, string | number | boolean | null>;
};

const MAX_ENTRIES = 100;
const entries: LmsLogEntry[] = [];
const SENSITIVE_KEY = /password|token|secret|authorization|cookie|email|phone|name|address|lead|payload|body|key/i;

function safeContext(context?: Record<string, unknown>): Record<string, string | number | boolean | null> | undefined {
  if (!context) return undefined;
  const safe: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(context).slice(0, 20)) {
    if (SENSITIVE_KEY.test(key)) {
      safe[key] = "[REDACTED]";
    } else if (typeof value === "string") {
      safe[key] = value.slice(0, 160).replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[REDACTED_EMAIL]");
    } else if (typeof value === "number" || typeof value === "boolean" || value === null) {
      safe[key] = value;
    } else {
      safe[key] = "[OMITTED]";
    }
  }
  return safe;
}

function redactMessage(value: string): string {
  return value
    .replace(/[\\w.+-]+@[\\w.-]+\\.[A-Za-z]{2,}/g, "[REDACTED_EMAIL]")
    .replace(/\\b(?:\\+?\\d[\\d .()-]{7,}\\d)\\b/g, "[REDACTED_PHONE]")
    .replace(/\\b(?:eyJ[A-Za-z0-9_-]{20,}|sb_(?:secret|publishable)_[A-Za-z0-9_-]+)\\b/g, "[REDACTED_CREDENTIAL]")
    .replace(/([?&](?:token|key|code|password)=)[^&\\s]+/gi, "$1[REDACTED]")
    .slice(0, 240);
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return redactMessage(error.message);
  if (typeof error === "string") return redactMessage(error);
  return "An unknown application error occurred.";
}

export function logLmsEvent(
  level: LmsLogLevel,
  code: string,
  message: string,
  context?: Record<string, unknown>,
): void {
  const entry: LmsLogEntry = {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    level,
    code: code.slice(0, 80),
    message: redactMessage(message),
    timestamp: new Date().toISOString(),
    context: safeContext(context),
  };
  entries.push(entry);
  if (entries.length > MAX_ENTRIES) entries.splice(0, entries.length - MAX_ENTRIES);

  // Production logs are intentionally metadata-only and stay local until a
  // consented remote observability destination is configured.
  if (import.meta.env.DEV) {
    const method = level === "error" ? console.error : level === "warn" ? console.warn : level === "debug" ? console.debug : console.info;
    method("[LMS]", entry);
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("lms-log", { detail: entry }));
  }
}

export function logLmsError(code: string, error: unknown, context?: Record<string, unknown>): void {
  logLmsEvent("error", code, errorMessage(error), context);
}

export function getRecentLmsLogs(): LmsLogEntry[] {
  return entries.map((entry) => ({ ...entry, context: entry.context ? { ...entry.context } : undefined }));
}

export function clearRecentLmsLogs(): void {
  entries.length = 0;
}

export function installGlobalErrorHandlers(): () => void {
  if (typeof window === "undefined") return () => undefined;
  const onError = (event: ErrorEvent) => {
    logLmsEvent("error", "UNHANDLED_WINDOW_ERROR", event.message || "Unhandled browser error", {
      source: event.filename ? event.filename.split("/").pop() : "unknown",
      line: event.lineno || 0,
      column: event.colno || 0,
    });
  };
  const onRejection = (event: PromiseRejectionEvent) => {
    logLmsError("UNHANDLED_PROMISE_REJECTION", event.reason);
  };
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };
}
