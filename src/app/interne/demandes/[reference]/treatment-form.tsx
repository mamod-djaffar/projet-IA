"use client";

import { startTransition, useActionState, useEffect, useRef, useState, useSyncExternalStore, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { sensitiveDataHelp } from "@/lib/deposit/fields";
import { treatmentChoices, treatmentCommentLimit, treatmentInput, type RequestStatus, type TreatmentResult, type TreatmentTarget } from "@/lib/internal/contracts";
import { saveTreatment } from "./treatment-action";

const errors = {
  "invalid-transition": "Choisissez un changement de statut autorisé.",
  "invalid-comment": "Retirez les caractères non valides du commentaire.",
  "too-long": "Le commentaire dépasse 1 000 caractères. Votre saisie est conservée.",
  required: "Décrivez l’intervention effectuée pour passer la demande à Traitée.",
  unavailable: "L’enregistrement du traitement n’a pas pu être confirmé. Votre saisie est conservée.",
} as const;

const subscribeToHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export default function TreatmentForm({ reference, status, version }: { reference: string; status: RequestStatus; version: number }) {
  const router = useRouter();
  const ready = useSyncExternalStore(subscribeToHydration, clientReady, serverReady);
  const [target, setTarget] = useState<TreatmentTarget | "">("");
  const [comment, setComment] = useState("");
  const [requestedReload, setRequestedReload] = useState(false);
  const [reloadPending, startReload] = useTransition();
  const [result, action, pending] = useActionState(async (previous: Parameters<typeof saveTreatment>[1], form: FormData) => {
    const input = treatmentInput(form);
    if (input.status !== "valid") return input;
    setRequestedReload(false);
    const response = await saveTreatment(reference, previous, form).catch((error: unknown): TreatmentResult => {
      if (error instanceof TypeError) return { status: "unavailable" };
      throw error;
    });
    if (response.status === "saved") {
      setComment("");
      setTarget("");
      router.refresh();
    }
    return response;
  }, { status: "idle" });
  const summary = useRef<HTMLParagraphElement>(null);
  const choices = treatmentChoices(status);
  const selected = target && choices.includes(target) ? target : "";
  const waitingForSave = result.status === "saved" && version < result.version;
  const conflict = result.status === "conflict" && (!requestedReload || version <= result.version);
  const dirty = Boolean(target || comment);
  const message = conflict ? "Cette demande a été modifiée entre-temps. Rechargez sa version actuelle. Votre commentaire reste disponible." :
    result.status in errors ? errors[result.status as keyof typeof errors] : "";
  const commentError = result.status === "required" || result.status === "too-long" || result.status === "invalid-comment";

  useEffect(() => { if (message) summary.current?.focus(); }, [message, result]);
  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = true; }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function reload() {
    setRequestedReload(true);
    startReload(() => router.refresh());
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || conflict || waitingForSave || reloadPending || pending) return;
    const form = new FormData(event.currentTarget);
    startTransition(() => action(form));
  }

  return (
    <section className="panel" aria-labelledby="traitement">
      <h2 id="traitement">Traitement</h2>
      {message && <p className="error-summary" role="alert" tabIndex={-1} ref={summary}>{message}</p>}
      {result.status === "saved" && !waitingForSave && <p role="status">Le statut et le commentaire ont été enregistrés dans l’historique.</p>}
      {result.status === "conflict" && !conflict && <p role="status">La version actuelle est affichée. Votre commentaire est conservé.</p>}
      <form className="treatment-form" method="post" aria-busy={!ready || pending || waitingForSave} onSubmit={submit}>
        <input type="hidden" name="version" value={version} />
        <fieldset disabled={!ready || pending || waitingForSave || reloadPending}>
          <div className="field">
            <label htmlFor="target-status">Nouveau statut</label>
            <select id="target-status" name="target" value={selected} required onChange={(event) => setTarget(event.target.value as TreatmentTarget | "")}>
              <option value="">Choisissez un statut</option>
              {choices.map((choice) => <option key={choice}>{choice}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="treatment-comment">Commentaire d’intervention</label>
            <p className="field-help" id="treatment-comment-help">
              {selected === "Traitée" ? "Commentaire obligatoire." : "Commentaire facultatif."} Maximum 1 000 caractères. {sensitiveDataHelp}
            </p>
            <textarea id="treatment-comment" name="comment" rows={5} value={comment}
              onChange={(event) => setComment(event.target.value)} aria-invalid={commentError || undefined}
              aria-describedby="treatment-comment-help treatment-comment-count" />
            <p className="character-count" id="treatment-comment-count">{Array.from(comment).length.toLocaleString("fr-FR")} / {treatmentCommentLimit.toLocaleString("fr-FR")}</p>
          </div>
        </fieldset>
        {conflict || waitingForSave ? (
          <button type="button" className="secondary-action" disabled={reloadPending || pending} onClick={reload}>Recharger l’état actuel</button>
        ) : (
          <div className="form-actions"><button type="submit" disabled={!ready || pending || reloadPending}>{pending ? "Enregistrement…" : "Enregistrer le traitement"}</button></div>
        )}
      </form>
    </section>
  );
}
