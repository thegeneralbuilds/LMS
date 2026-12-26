import { LocalLmsRepository } from "./local-repository";
import type { LmsRepository } from "./contracts";

let repository: LmsRepository | null = null;

/** Returns the single application repository instance. Provider selection stays out of UI code. */
export function getLmsRepository(): LmsRepository {
  repository ??= new LocalLmsRepository();
  return repository;
}

export { LmsDataError } from "./contracts";
export type { LmsRepository, RepositoryHealth, LmsDataErrorCode } from "./contracts";
export { LocalLmsRepository, LMS_STORAGE_KEY, LMS_STORAGE_VERSION } from "./local-repository";
export { validateAppData } from "./validation";
