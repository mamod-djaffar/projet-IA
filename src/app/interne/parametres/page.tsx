import { Suspense } from "react";
import { redirect } from "next/navigation";
import { readSettings } from "@/lib/internal/admin";
import { requireInternalIdentity } from "@/lib/internal/session";
import { saveCategory, saveSupport } from "../admin-actions";
import AdminForm from "../admin-form";
import InternalFrame from "../internal-frame";

async function SettingsScreen() {
  const userId = await requireInternalIdentity();
  const settings = await readSettings(userId).catch(() => undefined);
  if (settings === null) redirect("/interne/acces?motif=interdit");

  return (
    <InternalFrame admin={settings !== undefined} current="settings">
      <h1>Paramètres</h1>
      {!settings ? <p role="alert">Impossible de charger les paramètres. Réessayez en actualisant la page.</p> : (
        <div className="detail-content">
          <section aria-labelledby="categories" className="panel">
            <h2 id="categories">Catégories</h2>
            <AdminForm label="Ajouter une catégorie" title="Nouvelle catégorie"
              fields={{ operation: "add" }} input={{ label: "Nom de la catégorie", initial: "", limit: 120 }} action={saveCategory} />
            <ul className="admin-items">
              {settings.categories.map(({ id, name, active }) => {
                const target = { target: id, previous: name, state: active ? "active" : "disabled" };
                const nameInput = { label: "Nom de la catégorie", initial: name, limit: 120 };
                return (
                  <li key={id} className="admin-category">
                    <h3>{name}</h3>
                    <p>{active ? "Active" : "Inactive"}</p>
                    <div className="admin-commands">
                      <AdminForm label="Renommer" title={`Renommer ${name}`} fields={{ ...target, operation: "rename" }}
                        input={nameInput} action={saveCategory} />
                      <AdminForm label={active ? "Désactiver" : "Réactiver"} title={`${active ? "Désactiver" : "Réactiver"} ${name}`}
                        fields={{ ...target, operation: active ? "disable" : "enable" }} action={saveCategory}
                        effect={active ? "La catégorie disparaîtra des nouveaux formulaires. Les demandes existantes garderont ce rattachement." : "La catégorie sera de nouveau proposée dans le formulaire."}
                        input={active ? undefined : nameInput} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
          <section aria-labelledby="support" className="panel">
            <h2 id="support">Contact de support</h2>
            <p>{settings.support || "Aucun contact configuré."}</p>
            <AdminForm label="Modifier le contact" title="Adresse de support"
              input={{ label: "Adresse email de support", initial: settings.support, type: "email", limit: 254 }}
              fields={{ previous: settings.support }} action={saveSupport} />
          </section>
        </div>
      )}
    </InternalFrame>
  );
}

export default function SettingsPage() {
  return <Suspense fallback={<main className="requests-page" role="status">Chargement des paramètres…</main>}><SettingsScreen /></Suspense>;
}
