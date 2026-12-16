import { emailLink } from "@/lib/deposit/fields";
import { readSupportEmail } from "@/lib/deposit/store";

export default async function SupportContact() {
  const email = await readSupportEmail().catch(() => null);
  return (
    <footer className="support">
      {email ? <>Besoin d’aide ? <a href={emailLink(email)}>{email}</a></> : "Le contact de support est indisponible pour le moment."}
    </footer>
  );
}
