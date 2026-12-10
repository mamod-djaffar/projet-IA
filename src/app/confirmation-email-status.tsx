"use client";

import { useEffect, useState } from "react";
import { confirmationMessages, isConfirmationState, type ConfirmationState } from "@/lib/deposit/fields";

export default function ConfirmationEmailStatus({ reference, submissionKey }: { reference: string; submissionKey: string }) {
  const [state, setState] = useState<ConfirmationState | "unavailable">("pending");

  useEffect(() => {
    const lifetime = new AbortController();
    let timer: ReturnType<typeof setTimeout>;

    async function refresh() {
      if (document.visibilityState === "visible") {
        try {
          const response = await fetch("/api/demandes/confirmation", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reference, key: submissionKey }),
            signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(8000)]),
          });
          if (!response.ok) throw new Error("État indisponible");
          const { state: current } = await response.json() as { state: unknown };
          if (!isConfirmationState(current)) throw new Error("État inconnu");
          if (lifetime.signal.aborted) return;
          setState(current);
          if (current === "failed") return;
        } catch {
          if (lifetime.signal.aborted) return;
          setState("unavailable");
        }
      }
      timer = setTimeout(refresh, 15000);
    }

    void refresh();
    return () => { lifetime.abort(); clearTimeout(timer); };
  }, [reference, submissionKey]);

  return <p aria-live="polite">
    {state === "unavailable"
      ? "L’état de l’email est momentanément indisponible. Votre demande reste enregistrée."
      : confirmationMessages[state]}
  </p>;
}
