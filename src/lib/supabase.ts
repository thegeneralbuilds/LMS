import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type SupabaseConfig = {
  url: string;
  publishableKey: string;
};

let cachedClient: SupabaseClient | null = null;
let cachedFingerprint = "";

export function createLmsSupabaseClient(config: SupabaseConfig): SupabaseClient {
  const url = config.url.trim().replace(/\/$/, "");
  const key = config.publishableKey.trim();
  if (!url || !key) throw new Error("Supabase project URL and publishable key are required.");
  const fingerprint = `${url}|${key}`;
  if (!cachedClient || cachedFingerprint !== fingerprint) {
    cachedClient = createClient(url, key, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
    });
    cachedFingerprint = fingerprint;
  }
  return cachedClient;
}

export function getConfiguredLmsSupabaseClient(): SupabaseClient | null {
  try {
    const raw = localStorage.getItem("lms-supabase-config");
    if (!raw) return null;
    const config = JSON.parse(raw) as SupabaseConfig;
    if (!config.url?.trim() || !config.publishableKey?.trim()) return null;
    return createLmsSupabaseClient(config);
  } catch {
    return null;
  }
}

export async function testSupabaseConnection(
  config: SupabaseConfig,
): Promise<{ ok: boolean; message: string }> {
  const url = config.url.trim().replace(/\/$/, "");
  const key = config.publishableKey.trim();
  if (!/^https:\/\/[a-zA-Z0-9-]+\.supabase\.co$/.test(url)) {
    return { ok: false, message: "Enter a valid Supabase project URL (https://your-project.supabase.co)." };
  }
  if (!key) return { ok: false, message: "Enter a Supabase publishable key or legacy anon key." };
  if (key.startsWith("sb_secret_")) {
    return { ok: false, message: "Secret keys cannot be used in the browser. Use a publishable key or legacy anon key." };
  }
  if (key.startsWith("eyJ")) {
    try {
      const payload = JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (payload.role === "service_role") {
        return { ok: false, message: "This is a service_role key. It bypasses Row Level Security and must never be used in the browser." };
      }
    } catch {
      return { ok: false, message: "The legacy API key does not look like a valid JWT. Check the value you copied." };
    }
  }
  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      method: "GET",
      headers: { apikey: key },
    });
    if (!response.ok) {
      return { ok: false, message: response.status === 401 || response.status === 403
        ? "Supabase responded, but rejected this API key. Check that you copied the publishable/anon key."
        : `Supabase responded with HTTP ${response.status}. Check the project URL and API key.` };
    }
    return { ok: true, message: "Connection successful. Supabase Auth endpoint is reachable with this key." };
  } catch {
    return { ok: false, message: "Could not reach Supabase. Check the URL, network connection, and browser access." };
  }
}
