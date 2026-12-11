import { Suspense } from "react";
import { redirect } from "next/navigation";
import { readTeam } from "@/lib/internal/admin";
import { requireInternalIdentity } from "@/lib/internal/session";
import { areAccountEmailsEnabled } from "@/lib/internal/account-links";
import { saveTeamAccess, saveTeamRecovery } from "../admin-actions";
import AdminForm from "../admin-form";
import InternalFrame from "../internal-frame";

const roles = { admin: "Administrateur", collaborator: "Collaborateur" };
const states = { active: "Actif", disabled: "Désactivé", pending: "Activation attendue" };

async function TeamScreen() {
  const userId = await requireInternalIdentity();
  const team = await readTeam(userId).catch(() => undefined);
  if (team === null) redirect("/interne/acces?motif=interdit");
  const emailEnabled = areAccountEmailsEnabled();

  return (
    <InternalFrame admin={team !== undefined} current="team">
      <h1>Utilisateurs</h1>
      {team === undefined ? <p role="alert">Impossible de charger les utilisateurs. Réessayez en actualisant la page.</p>
        : <ul className="admin-items">
          {team.map((member) => {
            const target = { target: member.id, role: member.role, state: member.state };
            const changedRole = member.role === "admin" ? "collaborator" : "admin";
            const enable = member.state === "disabled";
            return (
              <li key={member.id} className="panel">
                <h2>{member.email}</h2>
                <p>{roles[member.role]} · {states[member.state]}</p>
                {emailEnabled && member.state === "active" && <AdminForm
                  label="Envoyer un lien de réinitialisation" title={`Réinitialisation pour ${member.email}`}
                  effect="La personne recevra un lien pour choisir un nouveau mot de passe."
                  fields={{ target: member.id }} successMessage="Lien de réinitialisation demandé." action={saveTeamRecovery} />}
                {member.state !== "pending" && <div className="admin-commands">
                  <AdminForm label="Changer le rôle" title={`Changer le rôle de ${member.email}`}
                    effect={`Le compte deviendra ${roles[changedRole].toLowerCase()}.`}
                    fields={{ ...target, operation: changedRole }} action={saveTeamAccess} />
                  <AdminForm label={enable ? "Réactiver le compte" : "Désactiver le compte"}
                    title={`${enable ? "Réactiver" : "Désactiver"} ${member.email}`}
                    effect={enable ? "La personne devra se reconnecter pour retrouver l’accès." : "L’accès sera retiré dès sa prochaine action. Ses interventions restent dans l’historique."}
                    fields={{ ...target, operation: enable ? "enable" : "disable" }} action={saveTeamAccess} />
                </div>}
              </li>
            );
          })}
        </ul>}
    </InternalFrame>
  );
}

export default function TeamPage() {
  return <Suspense fallback={<main className="requests-page" role="status">Chargement des utilisateurs…</main>}><TeamScreen /></Suspense>;
}
