"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import {
  emptyValues, fields, fieldOrder, validate,
  type Category, type Errors, type Field, type SubmissionResult, type Values,
} from "@/lib/deposit/fields";

const subscribeToHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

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
  categories, supportEmail,
}: { categories: Category[]; supportEmail: string }) {
  const [values, setValues] = useState<Values>(emptyValues);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  const [pending, setPending] = useState(false);
  const ready = useSyncExternalStore(subscribeToHydration, clientReady, serverReady);
  const submitting = useRef(false);
  const key = useRef("");
  const errorBox = useRef<HTMLDivElement>(null);
  const confirmationTitle = useRef<HTMLHeadingElement>(null);
  const dirty = !reference && fieldOrder.some((field) => values[field] !== "");
  const invalidFields = fieldOrder.filter((field) => errors[field]);

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => { errorBox.current?.focus(); }, [errors, message]);
  useEffect(() => { if (reference) confirmationTitle.current?.focus(); }, [reference]);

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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const fieldErrors = validate(values);
    setErrors(fieldErrors);
    setMessage("");
    if (Object.keys(fieldErrors).length) return;

    submitting.current = true;
    setPending(true);
    try {
      key.current ||= crypto.randomUUID();
      const response = await fetch("/api/demandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: key.current, values }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json() as SubmissionResult;
      switch (result.status) {
        case "ok": setReference(result.reference); break;
        case "invalid": setErrors(result.errors); break;
        case "limited":
          setMessage(`Trop de tentatives rapprochées. Réessayez dans ${result.retryAfter} secondes.`);
          break;
        case "conflict":
          setMessage("Cet envoi a déjà été enregistré avec une autre saisie. Contactez le support si nécessaire.");
          break;
        default:
          setMessage("Nous n’avons pas pu confirmer l’enregistrement. Votre saisie est conservée.");
      }
    } catch {
      setMessage("Nous n’avons pas pu confirmer l’enregistrement. Votre saisie est conservée.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <>
      {reference ? (
        <section className="panel confirmation" aria-labelledby="confirmation">
          <h1 ref={confirmationTitle} id="confirmation" tabIndex={-1}>Votre demande est enregistrée</h1>
          <p>Conservez cette référence pour vos échanges avec Nova Services.</p>
          <p className="reference-label">Référence de votre demande</p>
          <p className="reference" role="status">{reference}</p>
          <p>L’email de confirmation est à envoyer.</p>
        </section>
      ) : (
        <>
          <div className="page-heading">
            <h1>Déposer une demande</h1>
            <p>Décrivez votre besoin. Une référence vous sera communiquée après l’enregistrement.</p>
          </div>
          <form className="panel" method="post" action="/api/demandes" noValidate onSubmit={submit} aria-busy={pending}>
            {(invalidFields.length > 0 || message) && (
              <div className="error-summary" role="alert" ref={errorBox} tabIndex={-1}>
                {message && <p>{message}</p>}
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
            <fieldset disabled={pending || !ready}>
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
            <fieldset disabled={pending || !ready}>
              <legend>Votre demande</legend>
              <FieldRow field="subject" help="150 caractères maximum." error={errors.subject}>
                <input {...control("subject", true)} />
              </FieldRow>
              <FieldRow field="category" error={errors.category}>
                <select {...control("category")}>
                  <option value="">Choisissez une catégorie</option>
                  {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </FieldRow>
              <FieldRow field="description" help="Ne communiquez aucun mot de passe, secret ou donnée sensible." error={errors.description}>
                <textarea {...control("description", true)} aria-describedby={`${control("description", true)["aria-describedby"]} description-count`} rows={6} />
                <p className="field-help character-count" id="description-count">
                  {Array.from(values.description).length.toLocaleString("fr-FR")} / 5 000 caractères
                </p>
              </FieldRow>
            </fieldset>
            <div className="form-actions">
              <button type="submit" disabled={pending || !ready}>
                {pending ? "Enregistrement…" : "Envoyer ma demande"}
              </button>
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
