import type { PrivacyNotice } from "@/lib/deposit/privacy-notice";

export default function DepositPrivacyNotice({ notice, supportEmail }: {
  notice: PrivacyNotice | "challenge" | null;
  supportEmail: string;
}) {
  if (notice === "challenge") {
    const contact = <a href={`mailto:${encodeURIComponent(supportEmail).replace(/%40/g, "@")}`}>contact de support affiché</a>;
    return (
      <section className="privacy privacy-notice" aria-labelledby="privacy-title">
        <h2 id="privacy-title">Démo Nova Services · Vos données</h2>
        <p>Nova Services est une entreprise fictive créée pour un challenge pédagogique. Saisissez un nom, un numéro de téléphone et une demande inventés. Utilisez uniquement une boîte email de recette que vous contrôlez pour recevoir la confirmation. Évitez les mots de passe, les informations de santé et les coordonnées d’autres personnes. L’équipe du projet se sert des exemples pour vérifier le dépôt, l’email de confirmation et le traitement de la demande. Pour une question sur les données de l’essai, utilisez le {contact} sur cette page.</p>
        <details>
          <summary>En savoir plus sur vos données</summary>
          <p>Les champs marqués comme obligatoires sont nécessaires pour enregistrer le dépôt de test. L’application conserve ce que vous saisissez, la référence, les dates et l’historique de la demande pour permettre à l’équipe habilitée de vérifier le parcours.</p>
          <p>Supabase héberge la base de recette. Scaleway TEM reçoit l’adresse de la boîte de recette et les informations nécessaires pour acheminer la confirmation, qui contient la référence et le contact de support. Le choix de la boîte de recette détermine où le message est reçu. Une adresse de recette qui permet d’identifier une personne reste une donnée personnelle.</p>
          <p>L’équipe prévoit de retirer les demandes et les comptes de test de la base active dans les 30 jours suivant la fin de la recette. Les journaux de diagnostic et les sauvegardes de recette sont prévus pour 30 jours à compter de leur création. Une trace peut être conservée plus longtemps si un incident l’exige et que l’équipe en documente le motif et la date de réexamen. Les prestataires appliquent leurs propres délais techniques. L’équipe vérifiera les conditions d’effacement des informations d’acheminement chez Scaleway.</p>
          <p>Utilisez le {contact} pour demander l’accès à une information qui vous concerne, sa correction ou son effacement. Indiquez la référence si vous l’avez. L’équipe vérifiera que la demande vous concerne avant d’agir.</p>
        </details>
      </section>
    );
  }
  if (!notice) return (
    <details className="privacy">
      <summary>Vos données personnelles</summary>
      <p>Les informations saisies servent à enregistrer et traiter votre demande et à vous communiquer sa référence.</p>
      <p>Pour toute question sur vos données, contactez Nova Services à <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.</p>
    </details>
  );

  return (
    <section className="privacy privacy-notice" aria-labelledby="privacy-title">
      <h2 id="privacy-title">Vos données personnelles</h2>
      <p>{notice.controller} utilise les informations de ce formulaire pour enregistrer et traiter votre demande et vous communiquer sa référence.</p>
      <p>Pour exercer vos droits sur vos données, écrivez à <a href={`mailto:${encodeURIComponent(notice.rightsEmail).replace(/%40/g, "@")}`}>{notice.rightsEmail}</a>.</p>
      <details>
        <summary>En savoir plus sur vos données</summary>
        <dl>
          <dt>Responsable du traitement et coordonnées</dt><dd>{notice.controller} · {notice.controllerContact}</dd>
          <dt>Données nécessaires</dt>
          <dd>Votre nom, votre email, votre téléphone, l’objet, la catégorie et la description servent à enregistrer et suivre votre demande. Le dépôt ne peut pas être enregistré si un champ obligatoire reste vide.</dd>
          <dt>Base juridique</dt><dd>{notice.legalBasis}</dd>
          <dt>Destinataires et prestataires</dt><dd>{notice.recipients}</dd>
          <dt>Transferts de données</dt><dd>{notice.transfers}</dd>
          <dt>Durées de conservation</dt><dd>{notice.retention}</dd>
          <dt>Vos droits</dt><dd>{notice.rights}</dd>
        </dl>
      </details>
    </section>
  );
}
