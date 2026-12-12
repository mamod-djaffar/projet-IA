import type { PrivacyNotice } from "@/lib/deposit/privacy-notice";

export default function DepositPrivacyNotice({ notice, supportEmail }: { notice: PrivacyNotice | null; supportEmail: string }) {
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
