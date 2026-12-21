"use client";

import { useActionState, useRef } from "react";
import { setPassword } from "./actions";

export function PasswordForm() {
  const token = useRef<string | null>(null);
  const [state, submit, pending] = useActionState(async (previous: { error: string }, form: FormData) => {
    if (token.current === null) {
      const link = new URLSearchParams(window.location.hash.slice(1));
      token.current = link.get("type") === "recovery" ? link.get("access_token") ?? "" : "";
      window.history.replaceState(window.history.state, "", window.location.pathname);
    }
    form.set("token", token.current);
    return setPassword(previous, form);
  }, { error: "" });
  const input = "rounded-md border border-border-strong bg-bg px-3 py-2.5";
  return (
    <form action={submit} className="grid gap-4">
      {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      <label className="grid gap-2 text-sm font-semibold">Yeni parola
        <input required name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} className={input} />
      </label>
      <label className="grid gap-2 text-sm font-semibold">Yeni parolayı tekrar gir
        <input required name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={72} className={input} />
      </label>
      <button className="rounded-md bg-accent px-4 py-2.5 text-sm font-bold text-text-inverse disabled:opacity-60" disabled={pending}>Parolayı kaydet</button>
    </form>
  );
}
