"use client";

import { useActionState } from "react";
import { enroll, verify } from "./actions";

const input = "w-full rounded-md border border-border-strong bg-bg px-3 py-2.5";
const button = "w-full rounded-md bg-accent px-4 py-2.5 text-sm font-bold text-text-inverse disabled:opacity-60";

export function VerifyCode() {
  return (
    <form action={verify} className="grid gap-4">
      <label className="grid gap-2 text-sm font-semibold">Doğrulama kodu
        <input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} className={input} />
      </label>
      <button className={button}>Doğrula ve giriş yap</button>
    </form>
  );
}

export function Enrollment({ pending }: { pending: boolean }) {
  const [state, action, saving] = useActionState(enroll, {});
  if (state.qr || pending) return (
    <div className="grid gap-4">
      {state.qr ? (
        <>
          <p className="text-sm text-text-secondary">Bu QR kodu doğrulama uygulamanda tara. Ardından uygulamanın gösterdiği kodu gir.</p>
          {/* The server supplies an SVG image from Supabase. It is never inserted as markup. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.qr} width={200} height={200} alt="Doğrulama uygulaması için kurulum QR kodu" className="mx-auto bg-white p-2" />
        </>
      ) : <p className="text-sm text-text-secondary">QR kodu taradıysan doğrulama kodunu gir. Yeniden QR almak için oturumu baştan aç.</p>}
      <VerifyCode />
    </div>
  );
  return (
    <form action={action} className="grid gap-4">
      <p className="text-sm text-text-secondary">İlk girişte doğrulama uygulamanı bağlamak için yönetici kurulum kodunu kullan.</p>
      {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      <label className="grid gap-2 text-sm font-semibold">Kurulum kodu
        <input name="setupCode" required type="password" autoComplete="off" maxLength={256} className={input} />
      </label>
      <button className={button} disabled={saving}>QR kodunu göster</button>
    </form>
  );
}
