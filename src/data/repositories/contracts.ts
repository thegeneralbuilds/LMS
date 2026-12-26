import type { AppData } from "../../types/domain";

export type LmsDataErrorCode =
  | "STORAGE_UNAVAILABLE"
  | "STORAGE_READ_FAILED"
  | "STORAGE_WRITE_FAILED"
  | "INVALID_DATA"
  | "QUERY_FAILED"
  | "SCHEMA_NOT_CONFIGURED";

export class LmsDataError extends Error {
  readonly code: LmsDataErrorCode;
  readonly causeValue?: unknown;

  constructor(code: LmsDataErrorCode, message: string, causeValue?: unknown) {
    super(message);
    this.name = "LmsDataError";
    this.code = code;
    this.causeValue = causeValue;
  }
}

export interface LmsRepository {
  load(): AppData;
  save(data: AppData): void;
  clear(): void;
  subscribe(listener: (data: AppData) => void): () => void;
}

export type RepositoryHealth = {
  provider: "local";
  persistent: boolean;
  lastError: LmsDataError | null;
};
