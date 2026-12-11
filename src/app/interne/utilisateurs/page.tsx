import { Suspense } from "react";
import { redirect } from "next/navigation";
import { readTeam } from "@/lib/internal/admin";
import { requireInternalIdentity } from "@/lib/internal/session";
import { areAccountEmailsEnabled } from "@/lib/internal/account-links";
import { saveTeamAccess, saveTeamInvitation, saveTeamRecovery } from "../admin-actions";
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
      {team !== undefined && (emailEnabled
        ? <section className="panel" aria-label="Invitation">
          <AdminForm label="Inviter une personne" title="Nouvelle invitation" fields={{}}
            input={{ label: "Adresse email", initial: "", type: "email", limit: 254 }} roleChoice
            duplicateMessage="Cette adresse est déjà utilisée. Utilisez le renvoi sur le compte en attente ou reprenez l’invitation si la ligne manque."
            successMessage="Invitation demandée." action={saveTeamInvitation} />
          <AdminForm label="Reprendre une invitation" title="Reprendre une invitation interrompue"
            effect="Renseignez l’adresse et le rôle de l’invitation initiale. Un lien sera redemandé pour cette même invitation."
            fields={{ operation: "retry" }} input={{ label: "Adresse email", initial: "", type: "email", limit: 254 }} roleChoice
            duplicateMessage="Cette invitation ne peut pas être reprise avec cette adresse et ce rôle."
            successMessage="Invitation demandée." action={saveTeamInvitation} />
        </section>
        : <p role="status">Les invitations et réinitialisations par email sont momentanément indisponibles.</p>)}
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
                {emailEnabled && member.state === "pending" && <AdminForm
                  label="Renvoyer l’invitation" title={`Renvoyer l’invitation à ${member.email}`}
                  effect="La personne recevra un lien pour terminer l’activation."
                  fields={{ value: member.email, role: member.role, operation: "retry" }} successMessage="Invitation demandée."
                  duplicateMessage="Ce compte ne peut plus recevoir cette invitation." action={saveTeamInvitation} />}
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
