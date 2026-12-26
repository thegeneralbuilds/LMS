import { useEffect, useRef } from "react";
import type { AppData } from "../types/domain";
import { getLmsRepository, LmsDataError } from "../data/repositories";
import { logLmsError, logLmsEvent } from "../lib/logger";

export function useLmsPersistence(data: AppData) {
  const initialData = useRef(data);

  useEffect(() => {
    // Do not write the bootstrap fallback over a malformed legacy snapshot.
    // The first intentional state change is the first persisted update.
    if (data === initialData.current) return;

    // Coalesce rapid UI edits into one storage write.
    const timer = window.setTimeout(() => {
      try {
        getLmsRepository().save(data);\n        logLmsEvent("debug", "PERSISTENCE_SAVE_SUCCEEDED", "Application data saved.");
        window.dispatchEvent(new CustomEvent("lms-persistence-status", { detail: { status: "saved" } }));
      } catch (error) {
        logLmsError("PERSISTENCE_SAVE_FAILED", error);\n        const dataError = error instanceof LmsDataError
          ? error
          : new LmsDataError("STORAGE_WRITE_FAILED", "LMS changes could not be saved.", error);
        window.dispatchEvent(new CustomEvent("lms-persistence-status", {
          detail: { status: "error", code: dataError.code, message: dataError.message },
        }));
      }
    }, 150);

    return () => window.clearTimeout(timer);
  }, [data]);
}
