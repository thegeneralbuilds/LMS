import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { createLmsSupabaseClient, type SupabaseConfig } from "../lib/supabase";

type AuthMode = "signin" | "signup" | "reset" | "update-password";

function readConfig(): SupabaseConfig | null {
  try {
    const value = JSON.parse(localStorage.getItem("lms-supabase-config") || "null") as Partial<SupabaseConfig> | null;
    if (!value?.url?.trim() || !value.publishableKey?.trim()) return null;
    return { url: value.url.trim(), publishableKey: value.publishableKey.trim() };
  } catch {
    return null;
  }
}

function friendlyError(error: unknown): string {
  if (error instanceof Error) {
    const message = error.message;
    if (/invalid login credentials/i.test(message)) return "Email or password is incorrect.";
    if (/email not confirmed/i.test(message)) return "Verify your email before signing in.";
    if (/already registered|user already exists/i.test(message)) return "An account with this email already exists. Sign in instead.";
    if (/password should be at least|weak password/i.test(message)) return "Choose a stronger password that meets your project's password requirements.";
    return message;
  }
  return "Something went wrong. Please try again.";
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<SupabaseConfig | null>(readConfig);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const client: SupabaseClient | null = useMemo(() => {
    if (!config) return null;
    try {
      return createLmsSupabaseClient(config);
    } catch {
      return null;
    }
  }, [config?.url, config?.publishableKey]);

  useEffect(() => {
    const refresh = () => {
      if (!readConfig()) void client?.auth.signOut();
      setConfig(readConfig());
      setSession(null);
      setLoading(true);
      setMode("signin");
      setError("");
      setMessage("");
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("lms-supabase-config-changed", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("lms-supabase-config-changed", refresh); };
  }, []);

  useEffect(() => {
    if (!client) {
      setSession(null);
      setLoading(false);
      return;
    }
    let alive = true;
    const { data: listener } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!alive) return;
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") setMode("update-password");
    });
    client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!alive) return;
      if (sessionError) setError(friendlyError(sessionError));
      setSession(data.session);
      setLoading(false);
    }).catch((reason: unknown) => {
      if (!alive) return;
      setError(friendlyError(reason));
      setLoading(false);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, [client]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "signin") {
        const { error: authError } = await client.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        setMessage("Signed in successfully.");
      } else if (mode === "signup") {
        const { data, error: authError } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (authError) throw authError;
        if (data.session) setMessage("Account created and signed in.");
        else setMessage("Account created. Check your email for the verification link, then return here to sign in.");
      } else if (mode === "reset") {
        const { error: authError } = await client.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (authError) throw authError;
        setMessage("If an account exists for that address, a password recovery email has been sent.");
      } else {
        const { error: authError } = await client.auth.updateUser({ password: newPassword });
        if (authError) throw authError;
        setPassword("");
        setNewPassword("");
        setMode("signin");
        setMessage("Password updated. Sign in with your new password.");
        await client.auth.signOut();
      }
    } catch (reason) {
      setError(friendlyError(reason));
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!client) return;
    setBusy(true);
    setError("");
    const { error: signOutError } = await client.auth.signOut();
    if (signOutError) setError(friendlyError(signOutError));
    setBusy(false);
  }

  if (!config) return <>{children}</>;
  if (!client) return <div className="auth-screen"><section className="auth-card"><h1>Supabase configuration error</h1><p>Review the project URL and publishable key in Settings → Configurations. No privileged key should be entered in this browser.</p></section></div>;
  if (loading) return <div className="auth-screen" role="status"><section className="auth-card"><p>Restoring secure session…</p></section></div>;

  if (session && mode !== "update-password") {
    return <><div className="auth-session-bar"><span>Signed in as <strong>{session.user.email}</strong></span><button type="button" onClick={signOut} disabled={busy}>{busy ? "Signing out…" : "Sign out"}</button></div>{children}</>;
  }

  const title = mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : "Choose a new password";
  return <main className="auth-screen"><section className="auth-card">
    <div className="auth-eyebrow">LEADS MANAGEMENT SYSTEM</div>
    <h1>{title}</h1>
    <p className="auth-description">{mode === "signin" ? "Sign in to continue to your configured LMS environment." : mode === "signup" ? "Create an account for this Supabase project." : mode === "reset" ? "We'll email you a secure password recovery link if the account exists." : "Set a new password for your account."}</p>
    <form onSubmit={submit}>
      {mode !== "update-password" && <label className="auth-field"><span>Email address</span><input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>}
      {(mode === "signin" || mode === "signup") && <label className="auth-field"><span>Password</span><input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></label>}
      {mode === "update-password" && <label className="auth-field"><span>New password</span><input type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={e => setNewPassword(e.target.value)} /></label>}
      {error && <p className="auth-error" role="alert">{error}</p>}
      {message && <p className="auth-message" role="status">{message}</p>}
      <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : mode === "reset" ? "Send recovery email" : "Update password"}</button>
    </form>
    <div className="auth-links">
      {mode === "signin" && <><button type="button" onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>Create account</button><button type="button" onClick={() => { setMode("reset"); setError(""); setMessage(""); }}>Forgot password?</button></>}
      {mode !== "signin" && <button type="button" onClick={() => { setMode("signin"); setError(""); setMessage(""); }}>Back to sign in</button>}
    </div>
    <small className="auth-security-note">Authentication is handled by Supabase. Your publishable key is browser-safe; never use a service-role or secret key here.</small>
  </section></main>;
}
