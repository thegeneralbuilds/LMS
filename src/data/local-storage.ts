import type { AppData } from "../types/domain";
import { getLmsRepository, LMS_STORAGE_KEY } from "./repositories";

export const STORAGE_KEY = LMS_STORAGE_KEY;

/** Backwards-compatible synchronous loader used by the current App bootstrap. */
export const loadInitialData = (): AppData => getLmsRepository().load();
