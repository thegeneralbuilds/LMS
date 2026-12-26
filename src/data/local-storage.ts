import type { AppData } from "../types/domain";
import { starter } from "./starter-data";

export const STORAGE_KEY = "lms-data";

export const loadInitialData=():AppData=>{try{const raw=localStorage.getItem("lms-data");return raw?JSON.parse(raw):starter}catch{return starter}};
