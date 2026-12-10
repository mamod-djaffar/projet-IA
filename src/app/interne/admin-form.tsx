"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import type { AdminResult } from "@/lib/internal/admin";

const errors = {
  invalid: "Vérifiez la saisie ou choisissez une action autorisée.",
  duplicate: "Une catégorie active porte déjà ce nom. Choisissez un autre nom.",
  "last-active": "Gardez au moins une catégorie active.",
  "last-admin": "Gardez au moins un administrateur actif.",
  missing: "Cet élément est indisponible. Rechargez la page.",
  conflict: "Cet élément a changé entre-temps. Rechargez la page avant de recommencer.",
  forbidden: "Vous ne pouvez pas effectuer cette action.",
  unavailable: "Impossible de confirmer l’enregistrement. Votre saisie est conservée.",
  wait: "Un envoi a déjà été demandé. Attendez une minute avant de réessayer.",
  "email-unavailable": "Impossible de confirmer l’envoi de l’email. Vérifiez la liste avant de réessayer.",
};

type Props = {
  label: string;
  title: string;
  effect?: string;
  fields: Record<string, string>;
  commandKey?: boolean;
  successMessage?: string;
  duplicateMessage?: string;
  roleChoice?: boolean;
  input?: { label: string; initial: string; type?: "email"; limit: number };
  action: (_previous: AdminResult, form: FormData) => Promise<AdminResult>;
};

export default function AdminForm({
  label, title, effect, fields, commandKey, successMessage, duplicateMessage, roleChoice, input, action,
}: Props) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(input?.initial ?? "");
  const [submitted, setSubmitted] = useState(false);
  const [submittedFields, setSubmittedFields] = useState(fields);
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const error = useRef<HTMLParagraphElement>(null);
  const router = useRouter();
  const [result, dispatch, pending] = useActionState(async (previous: AdminResult, form: FormData) => {
    const feedback = await action(previous, form).catch((failure: unknown): AdminResult => {
      if (failure instanceof TypeError) return "unavailable";
      throw failure;
    });
    if (feedback === "saved") {
      setOpen(false);
      router.refresh();
    }
    if (feedback === "email-unavailable") router.refresh();
    return feedback;
  }, "idle");
  const message = !submitted || result === "saved" || result === "idle" ? ""
    : result === "duplicate" && duplicateMessage ? duplicateMessage : errors[result];

  useEffect(() => {
    if (open) {
      if (dialog.current && !dialog.current.open) dialog.current.showModal();
      heading.current?.focus();
    }
    else if (result === "saved") opener.current?.focus();
  }, [open, result]);
  useEffect(() => { if (open && message) error.current?.focus(); }, [open, message, result]);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setSubmitted(true);
    startTransition(() => dispatch(data));
  }

  function cancel() {
    if (pending) return;
    dialog.current?.close();
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  }

  const editor = <form method="post" className="admin-edit-panel" aria-label={title} aria-busy={pending} onSubmit={submit}>
    <h3 ref={heading} id={titleId} tabIndex={-1}>{title}</h3>
    {effect && <p>{effect}</p>}
    {message && <p ref={error} role="alert" tabIndex={-1} className="error-summary">{message}</p>}
    {Object.entries(submittedFields).map(([field, content]) => <input key={field} type="hidden" name={field} value={content} />)}
    {input && <label className="field">{input.label}
      <input name="value" type={input.type ?? "text"} value={value}
        maxLength={input.limit} required disabled={pending}
        onChange={(event) => setValue(event.target.value)} />
    </label>}
    {roleChoice && <label className="field">Rôle
      <select name="role" defaultValue="collaborator" disabled={pending}>
        <option value="collaborator">Collaborateur</option>
        <option value="admin">Administrateur</option>
      </select>
    </label>}
    <div className="form-actions">
      <button type="submit" disabled={pending}>{pending ? "Enregistrement…" : effect ? "Confirmer" : "Enregistrer"}</button>
      <button type="button" disabled={pending} onClick={cancel}>Annuler</button>
    </div>
  </form>;

  return (
    <div className="admin-edit">
      <button ref={opener} type="button" className="secondary-action" hidden={open} onClick={() => {
        setValue(input?.initial ?? "");
        setSubmittedFields(commandKey ? { ...fields, command: crypto.randomUUID() } : fields);
        setSubmitted(false);
        setOpen(true);
      }}>{label}</button>
      {open && (effect ? <dialog ref={dialog} className="admin-confirmation" aria-labelledby={titleId}
        onCancel={(event) => { event.preventDefault(); cancel(); }}>{editor}</dialog> : editor)}
      {!open && submitted && result === "saved" && <p role="status">{successMessage ?? "Modification enregistrée."}</p>}
    </div>
  );
}
