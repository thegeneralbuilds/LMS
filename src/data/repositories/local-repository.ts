import type { AppData } from "../../types/domain";
import { starter } from "../starter-data";
import { LmsDataError, type LmsRepository, type RepositoryHealth } from "./contracts";
import { validateAppData } from "./validation";

export const LMS_STORAGE_KEY = "lms-data";
export const LMS_STORAGE_VERSION = 1;

type StoredEnvelope = {
  version: number;
  updatedAt: string;
  data: AppData;
};

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function cloneStarter(): AppData {
  return JSON.parse(JSON.stringify(starter)) as AppData;
}

export class LocalLmsRepository implements LmsRepository {
  private lastError: LmsDataError | null = null;

  getHealth(): RepositoryHealth {
    return { provider: "local", persistent: browserStorage() !== null, lastError: this.lastError };
  }

  load(): AppData {
    const storage = browserStorage();
    if (!storage) return cloneStarter();

    let raw: string | null;
    try {
      raw = storage.getItem(LMS_STORAGE_KEY);
    } catch (error) {
      this.lastError = new LmsDataError("STORAGE_READ_FAILED", "LMS data could not be read from browser storage.", error);
      return cloneStarter();
    }
    if (!raw) return cloneStarter();

    try {
      const parsed: unknown = JSON.parse(raw);
      // Remove the temporary seeded demo workspace from earlier builds.
      // This migration only targets the known demo workspace ID; it does not touch unrelated workspaces.
      const storedData = typeof parsed === "object" && parsed !== null && "version" in parsed && "data" in parsed
        ? (parsed as Partial<StoredEnvelope>).data
        : parsed;
      if (storedData && typeof storedData === "object" && "workspaces" in storedData &&
          Array.isArray((storedData as AppData).workspaces) &&
          (storedData as AppData).workspaces.some((workspace) => workspace.id === "ws-demo")) {
        const migratedWorkspaces = (storedData as AppData).workspaces
          .filter((workspace) => workspace.id !== "ws-demo");
        const migrated = {
          ...validateAppData(storedData),
          workspaces: migratedWorkspaces,
          activeId: migratedWorkspaces[0]?.id ?? null,
        };
        const cleanData = migrated.workspaces.length ? migrated : cloneStarter();
        this.writeEnvelope(cleanData);
        this.lastError = null;
        return cleanData;
      }

      // Version 1 envelope.
      if (typeof parsed === "object" && parsed !== null && "version" in parsed && "data" in parsed) {
        const envelope = parsed as Partial<StoredEnvelope>;
        if (envelope.version !== LMS_STORAGE_VERSION) {
          throw new LmsDataError("INVALID_DATA", `Unsupported LMS storage version: ${String(envelope.version)}.`);
        }
        this.lastError = null;
        return validateAppData(envelope.data);
      }

      // Migrate the original unversioned AppData snapshot without discarding user data.
      const legacyData = validateAppData(parsed);
      this.writeEnvelope(legacyData);
      this.lastError = null;
      return legacyData;
    } catch (error) {
      this.lastError = error instanceof LmsDataError
        ? error
        : new LmsDataError("INVALID_DATA", "Saved LMS data is malformed and was not overwritten.", error);
      // Preserve the original storage value for recovery; do not silently replace it.
      return cloneStarter();
    }
  }

  save(data: AppData): void {
    const validData = validateAppData(data);
    this.writeEnvelope(validData);
    this.lastError = null;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("lms-data-saved", { detail: { updatedAt: new Date().toISOString() } }));
    }
  }

  clear(): void {
    const storage = browserStorage();
    if (!storage) throw new LmsDataError("STORAGE_UNAVAILABLE", "Browser storage is unavailable.");
    try {
      storage.removeItem(LMS_STORAGE_KEY);
      this.lastError = null;
    } catch (error) {
      this.lastError = new LmsDataError("STORAGE_WRITE_FAILED", "LMS data could not be removed from browser storage.", error);
      throw this.lastError;
    }
  }

  subscribe(listener: (data: AppData) => void): () => void {
    if (typeof window === "undefined") return () => undefined;
    const onStorage = (event: StorageEvent) => {
      if (event.key === LMS_STORAGE_KEY) listener(this.load());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }

  private writeEnvelope(data: AppData): void {
    const storage = browserStorage();
    if (!storage) throw new LmsDataError("STORAGE_UNAVAILABLE", "Browser storage is unavailable.");
    const envelope: StoredEnvelope = {
      version: LMS_STORAGE_VERSION,
      updatedAt: new Date().toISOString(),
      data,
    };
    try {
      storage.setItem(LMS_STORAGE_KEY, JSON.stringify(envelope));
    } catch (error) {
      const quotaExceeded = error instanceof DOMException && (error.name === "QuotaExceededError" || error.code === 22);
      throw new LmsDataError(
        "STORAGE_WRITE_FAILED",
        quotaExceeded ? "Browser storage is full. Export or remove data before adding more." : "LMS data could not be saved to browser storage.",
        error,
      );
    }
  }
}
