import { useEffect } from "react";
import type { AppData } from "../types/domain";
import { STORAGE_KEY } from "../data/local-storage";

export function useLmsPersistence(data: AppData) {
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);
}
