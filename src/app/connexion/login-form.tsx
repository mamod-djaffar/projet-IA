"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { login } from "./actions";

export default function LoginForm() {
  const [result, action, pending] = useActionState(login, { status: "idle" });
  const [email, setEmail] = useState("");
  const [visible, setVisible] = useState(false);
  const error = useRef<HTMLParagraphElement>(null);

  useEffect(() => { if (result.status !== "idle") error.current?.focus(); }, [result]);

  const message = result.status === "invalid" ? "Adresse email ou mot de passe incorrect." :
    result.status === "disabled" ? "Votre compte est désactivé. Contactez le support." :
    result.status === "limited" ? `Trop de tentatives rapprochées. Réessayez dans ${result.retryAfter} secondes.` :
    result.status === "unavailable" ? "La connexion est momentanément indisponible. Réessayez dans quelques instants." : "";

  return (
    <>
      <form className="login-form" action={action} aria-busy={pending}>
        {message && !pending && <p className="error-summary" role="alert" ref={error} tabIndex={-1}>{message}</p>}
        <fieldset disabled={pending}>
          <div className="field">
            <label htmlFor="login-email">Adresse email</label>
            <input id="login-email" name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" maxLength={254} required />
          </div>
          <div className="field">
            <label htmlFor="login-password">Mot de passe</label>
            <div className="password-control">
              <input id="login-password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" maxLength={1024} required />
              <button className="secondary-action" type="button" aria-controls="login-password" onClick={() => setVisible(!visible)}>
                {visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              </button>
            </div>
          </div>
        </fieldset>
        <div className="form-actions">
          <button type="submit" disabled={pending}>{pending ? "Connexion…" : "Se connecter"}</button>
        </div>
      </form>
      <span className="sr-only" role="status">{pending ? "Connexion en cours." : ""}</span>
    </>
  );
}
