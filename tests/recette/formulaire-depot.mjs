export async function fillDeposit(page, subject, description, {
  name = "Visiteur fictif",
  email = "visiteur@example.test",
  phone = "0100000000",
} = {}) {
  for (const [label, value] of [
    ["Nom", name], ["Adresse email", email], ["Téléphone", phone],
    ["Objet", subject], ["Description", description],
  ]) await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByLabel("Catégorie", { exact: true }).selectOption("informations");
}
