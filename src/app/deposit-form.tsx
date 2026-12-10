"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import {
  emptyValues, fields, fieldOrder, validate,
  type Category, type Errors, type Field, type SubmissionResult, type Values,
} from "@/lib/deposit/fields";
import ConfirmationEmailStatus from "./confirmation-email-status";

const subscribeToHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;
const uncertainMessage = "Nous n’avons pas pu vérifier le résultat de l’envoi. Votre saisie est conservée. Réessayez pour retrouver la même demande si elle a été enregistrée.";

type Notice = { kind: "uncertain" | "failed" | "limited" | "conflict"; message: string };

function FieldRow({
  field, help, error, children,
}: { field: Field; help?: string; error?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={field}>{fields[field].label}</label>
      {help && <p className="field-help" id={`${field}-help`}>{help}</p>}
      {children}
      {error && <p className="field-error" id={`${field}-error`}>{error}</p>}
    </div>
  );
}

export default function DepositForm({
  categories: initialCategories, supportEmail,
}: { categories: Category[]; supportEmail: string }) {
  const [values, setValues] = useState<Values>(emptyValues);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmation, setConfirmation] = useState<{ reference: string; key: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [categories, setCategories] = useState(initialCategories);
  const [categoryRefresh, setCategoryRefresh] = useState<"idle" | "loading" | "unavailable" | "empty">("idle");
  const ready = useSyncExternalStore(subscribeToHydration, clientReady, serverReady);
  const submitting = useRef(false);
  const attempt = useRef<{ key: string; values: Values } | null>(null);
  const errorBox = useRef<HTMLDivElement>(null);
  const confirmationTitle = useRef<HTMLHeadingElement>(null);
  const dirty = !confirmation && fieldOrder.some((field) => values[field] !== "");
  const invalidFields = fieldOrder.filter((field) => errors[field]);
  const retrySame = notice?.kind === "uncertain";

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => { errorBox.current?.focus(); }, [errors, notice]);
  useEffect(() => { if (confirmation) confirmationTitle.current?.focus(); }, [confirmation]);

  function control(field: Field, hasHelp = false) {
    const describedBy = [hasHelp ? `${field}-help` : "", errors[field] ? `${field}-error` : ""]
      .filter(Boolean).join(" ");
    return {
      id: field,
      name: field,
      value: values[field],
      required: true,
      "aria-invalid": errors[field] ? true : undefined,
      "aria-describedby": describedBy || undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setValues((current) => ({ ...current, [field]: event.target.value }));
      },
    };
  }

  async function refreshCategories() {
    setCategoryRefresh("loading");
    try {
      const response = await fetch("/api/demandes/categories", { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error("Actualisation indisponible");
      const result = await response.json() as { categories: Category[] };
      if (!Array.isArray(result.categories)) throw new Error("Liste de catégories absente");
      setCategories(result.categories);
      setCategoryRefresh(result.categories.length ? "idle" : "empty");
    } catch {
      setCategoryRefresh("unavailable");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !categories.length || notice?.kind === "conflict") return;
    const submittedValues = retrySame && attempt.current ? attempt.current.values : values;
    const fieldErrors = validate(submittedValues);
    setErrors(fieldErrors);
    setNotice(null);
    if (Object.keys(fieldErrors).length) return;

    submitting.current = true;
    setPending(true);
    try {
      const submitted = { key: attempt.current?.key ?? crypto.randomUUID(), values: submittedValues };
      attempt.current = submitted;
      const response = await fetch("/api/demandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitted),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json() as SubmissionResult;
      switch (result.status) {
        case "ok":
          if (!response.ok || typeof result.reference !== "string" || !result.reference.trim()) {
            setNotice({ kind: "uncertain", message: "" });
          } else {
            setConfirmation({ reference: result.reference, key: submitted.key });
          }
          break;
        case "invalid":
          setErrors(result.errors);
          if (result.categoryUnavailable) {
            setCategories([]);
            setValues((current) => ({ ...current, category: "" }));
            await refreshCategories();
          }
          break;
        case "limited":
          setNotice({ kind: retrySame ? "uncertain" : "limited", message: `Trop de tentatives rapprochées. Réessayez dans ${result.retryAfter} secondes.` });
          break;
        case "failed":
          setNotice(retrySame ? { kind: "uncertain", message: "" } : {
            kind: "failed",
            message: "Votre demande n’a pas pu être enregistrée. Votre saisie est conservée. Vous pouvez la corriger ou réessayer.",
          });
          break;
        case "conflict":
          setNotice({ kind: "conflict", message: "Le contenu de cet envoi ne correspond pas à celui déjà enregistré. Contactez le support." });
          break;
        default:
          setNotice({ kind: "uncertain", message: "" });
      }
    } catch {
      setNotice({ kind: "uncertain", message: "" });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <>
      {confirmation ? (
        <section className="panel confirmation" aria-labelledby="confirmation">
          <h1 ref={confirmationTitle} id="confirmation" tabIndex={-1}>Votre demande est enregistrée</h1>
          <p>Conservez cette référence pour vos échanges avec Nova Services.</p>
          <p className="reference-label">Référence de votre demande</p>
          <p className="reference" role="status">{confirmation.reference}</p>
          <ConfirmationEmailStatus reference={confirmation.reference} submissionKey={confirmation.key} />
          <div className="form-actions">
            <button type="button" onClick={() => window.location.reload()}>Déposer une autre demande</button>
          </div>
        </section>
      ) : (
        <>
          <div className="page-heading">
            <h1>Déposer une demande</h1>
            <p>Décrivez votre besoin. Une référence vous sera communiquée après l’enregistrement.</p>
          </div>
          <form className="panel" method="post" action="/api/demandes" noValidate onSubmit={submit} aria-busy={pending}>
            {(invalidFields.length > 0 || notice) && (
              <div className="error-summary" role="alert" ref={errorBox} tabIndex={-1}>
                {retrySame && <p>{uncertainMessage}</p>}
                {notice?.message && <p>{notice.message}</p>}
                {invalidFields.length > 0 && (
                  <>
                    <p><strong>Vérifiez les champs indiqués. Votre saisie est conservée.</strong></p>
                    <ul>
                      {invalidFields.map((field) => (
                        <li key={field}><a href={`#${field}`}>{fields[field].label} — {errors[field]}</a></li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
            <p className="required-note">Tous les champs sont obligatoires.</p>
            <fieldset disabled={pending || retrySame || !ready}>
              <legend>Vos coordonnées</legend>
              <div className="contact-fields">
                <FieldRow field="name" help="120 caractères maximum." error={errors.name}>
                  <input {...control("name", true)} autoComplete="name" />
                </FieldRow>
                <FieldRow field="email" help="La référence sera envoyée à cette adresse. 254 caractères maximum." error={errors.email}>
                  <input {...control("email", true)} type="text" inputMode="email" autoComplete="email" />
                </FieldRow>
              </div>
              <FieldRow field="phone" help="Vous pouvez inclure un indicatif. 30 caractères maximum." error={errors.phone}>
                <input {...control("phone", true)} type="tel" autoComplete="tel" />
              </FieldRow>
            </fieldset>
            <fieldset disabled={pending || retrySame || !ready}>
              <legend>Votre demande</legend>
              <FieldRow field="subject" help="150 caractères maximum." error={errors.subject}>
                <input {...control("subject", true)} />
              </FieldRow>
              <FieldRow field="category" error={errors.category}>
                <select {...control("category")} disabled={!categories.length}>
                  <option value="">Choisissez une catégorie</option>
                  {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </FieldRow>
              {(categoryRefresh === "unavailable" || categoryRefresh === "empty") && (
                <p className="field-help" role="status">
                  {categoryRefresh === "unavailable" ? "Impossible d’actualiser la liste des catégories." : "Aucune catégorie n’est disponible pour le moment."}
                </p>
              )}
              <FieldRow field="description" help="Ne communiquez aucun mot de passe, secret ou donnée sensible." error={errors.description}>
                <textarea {...control("description", true)} aria-describedby={`${control("description", true)["aria-describedby"]} description-count`} rows={6} />
                <p className="field-help character-count" id="description-count">
                  {Array.from(values.description).length.toLocaleString("fr-FR")} / 5 000 caractères
                </p>
              </FieldRow>
            </fieldset>
            <div className="form-actions">
              {!categories.length && !pending ? (
                <button type="button" disabled={categoryRefresh === "loading"} onClick={refreshCategories}>
                  {categoryRefresh === "loading" ? "Actualisation des catégories…" : "Actualiser les catégories"}
                </button>
              ) : (
                <button type="submit" disabled={pending || !ready || notice?.kind === "conflict"}>
                  {pending ? "Enregistrement…" : retrySame ? "Réessayer le même envoi" : notice?.kind === "failed" ? "Réessayer" : "Envoyer ma demande"}
                </button>
              )}
            </div>
            <details className="privacy">
              <summary>Vos données personnelles</summary>
              <p>Les informations saisies servent à enregistrer et traiter votre demande et à vous communiquer sa référence.</p>
              <p>Pour toute question sur vos données, contactez Nova Services à <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.</p>
            </details>
          </form>
          <span className="sr-only" role="status">{pending ? "Enregistrement en cours." : ""}</span>
          <noscript><p>Activez JavaScript pour remplir et envoyer ce formulaire.</p></noscript>
        </>
      )}
      <footer className="support">Besoin d’aide ? <a href={`mailto:${supportEmail}`}>{supportEmail}</a></footer>
    </>
  );
}
