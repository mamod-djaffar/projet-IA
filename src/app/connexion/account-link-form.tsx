"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { confirmAccountLink, requestPasswordLink, saveLinkedPassword } from "./account-actions";

const errors: Record<string, string> = {
  invalid: "Vérifiez la saisie avant de continuer.",
  "password-rejected": "Choisissez un autre mot de passe.",
  unavailable: "Le service est momentanément indisponible. Réessayez dans quelques instants.",
};

type Props = { mode: "request" | "password" } | { mode: "confirm"; token: string; flow: "invite" | "recovery" };

export function ExpiredLink({ invitation = false }: { invitation?: boolean }) {
  return <>
    <p role="status">Ce lien est expiré ou a déjà été utilisé.</p>
    {invitation
      ? <p>Demandez à votre administrateur de renvoyer l’invitation.</p>
      : <>
        <Link href="/connexion/recuperation">Demander un nouveau lien</Link>
        <p>Si vous attendiez une invitation, contactez votre administrateur.</p>
      </>}
  </>;
}

export default function AccountLinkForm(props: Props) {
  const action = props.mode === "request" ? requestPasswordLink : props.mode === "confirm" ? confirmAccountLink : saveLinkedPassword;
  const [result, dispatch, pending] = useActionState(action, "");
  const notice = useRef<HTMLDivElement>(null);
  const message = props.mode === "password" && result === "invalid"
    ? "Les deux mots de passe doivent être identiques et respecter la longueur indiquée." : errors[result];
  useEffect(() => { if (result) notice.current?.focus(); }, [result]);

  if (result === "expired") return <div ref={notice} tabIndex={-1}>
    <ExpiredLink invitation={props.mode === "confirm" && props.flow === "invite"} />
  </div>;
  if (result === "requested") return <div ref={notice} tabIndex={-1} role="status">
    Si cette adresse est associée à un compte actif, vous recevrez un lien de réinitialisation.
  </div>;

  return (
    <form action={dispatch} className="login-form" aria-busy={pending}>
      {message && <div ref={notice} tabIndex={-1} className="error-summary" role="alert">{message}</div>}
      {props.mode === "confirm" && <>
        <input type="hidden" name="token" value={props.token} />
        <input type="hidden" name="type" value={props.flow} />
        <p>Confirmez l’ouverture du lien pour pouvoir choisir votre mot de passe.</p>
      </>}
      {props.mode === "request" && <label className="field">Adresse email
        <input type="email" name="email" autoComplete="email" maxLength={254} required disabled={pending} />
      </label>}
      {props.mode === "password" && <fieldset disabled={pending}>
        <p id="password-size">Au moins 12 caractères, avec un maximum de 72 lettres ou chiffres simples. Les caractères accentués ou les symboles peuvent prendre plus de place.</p>
        <label className="field">Nouveau mot de passe
          <input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={72} aria-describedby="password-size" required />
        </label>
        <label className="field">Confirmer le mot de passe
          <input type="password" name="confirmation" autoComplete="new-password" minLength={12} maxLength={72} required />
        </label>
      </fieldset>}
      <div className="form-actions">
        <button type="submit" disabled={pending}>{props.mode === "request"
          ? pending ? "Envoi…" : "Envoyer le lien"
          : props.mode === "confirm" ? pending ? "Vérification…" : "Confirmer le lien"
          : pending ? "Enregistrement…" : "Enregistrer le mot de passe"}</button>
      </div>
    </form>
  );
}
