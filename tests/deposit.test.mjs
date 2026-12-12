import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { test } from "node:test";
import { Client } from "pg";

const endpoint = process.env.NOVA_DEPOSIT_TEST_URL;
const database = process.env.NOVA_DEPOSIT_TEST_DATABASE_URL;

test("Le dépôt public résiste aux interruptions et aux envois répétés", {
  skip: !endpoint || !database ? "Utiliser un serveur et la base locale nova_story12_test." : false,
}, async () => {
  const url = new URL(endpoint);
  const sqlUrl = new URL(database);
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(sqlUrl.hostname, "127.0.0.1");
  assert.equal(sqlUrl.pathname, "/nova_story12_test");

  const admin = new Client({ connectionString: database });
  const marker = randomUUID();
  const testCategory = `test-${marker}`;
  const values = {
    name: "Dépôt fictif", email: "test@example.net", phone: "0100000000",
    subject: marker, category: testCategory, description: "Données fictives pour la reprise.",
  };
  const left = randomUUID();
  const right = randomUUID();
  const rejected = randomUUID();
  const address = `198.19.${parseInt(marker.slice(0, 2), 16)}.${parseInt(marker.slice(2, 4), 16)}`;
  const rateKeys = [address, "127.0.0.1"].map((ip) =>
    createHmac("sha256", process.env.NOVA_DEPOSIT_IP_SECRET ?? "nova-depot-local").update(ip).digest("hex"));

  async function send(key, fields = values) {
    const response = await fetch(new URL("/api/demandes", url), {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Real-IP": address },
      body: JSON.stringify({ key, values: fields }),
    });
    return { code: response.status, data: await response.json() };
  }

  async function recorded(key) {
    const { rows } = await admin.query(`
      SELECT r.reference, r.status, e.kind, q.state
      FROM nova.requests r
      LEFT JOIN nova.request_events e ON e.request_reference = r.reference
      LEFT JOIN nova.confirmation_queue q ON q.request_reference = r.reference
      WHERE r.submission_key = $1`, [key]);
    return rows;
  }

  await admin.connect();
  try {
    await admin.query("INSERT INTO nova.categories (id, name) VALUES ($1, $1)", [testCategory]);
    const readCategories = async () => {
      const response = await fetch(new URL("/api/demandes/categories", url));
      assert.equal(response.status, 200);
      return (await response.json()).categories;
    };
    assert.ok((await readCategories()).some(({ id }) => id === testCategory), "Le serveur utilise la base de test");

    const invalid = await send(rejected, { ...values, phone: " " });
    assert.equal(invalid.code, 422);
    assert.ok(invalid.data.errors.phone);
    assert.deepEqual(await recorded(rejected), []);
    for (const [field, value] of [["email", "adresse-invalide"], ["description", "x".repeat(5001)], ["name", "   "]]) {
      const result = await send(rejected, { ...values, [field]: value });
      assert.equal(result.code, 422);
      assert.ok(result.data.errors[field]);
      assert.deepEqual(await recorded(rejected), []);
    }
    const unknownCategory = await send(rejected, { ...values, category: `introuvable-${marker}` });
    assert.equal(unknownCategory.code, 422);
    assert.equal(unknownCategory.data.categoryUnavailable, true);
    assert.deepEqual(await recorded(rejected), []);

    const [first, repeated] = await Promise.all([send(left), send(left)]);
    assert.equal(first.code, 200);
    assert.match(first.data.reference, /^NS-[A-F0-9]{32}$/);
    assert.deepEqual(repeated, first);
    assert.deepEqual(await recorded(left), [
      { reference: first.data.reference, status: "Nouvelle", kind: "creation", state: "pending" },
    ]);
    assert.equal((await send(left, { ...values, description: "Saisie modifiée" })).code, 409);

    await admin.query("UPDATE nova.categories SET active=false WHERE id=$1", [testCategory]);
    assert.deepEqual(await send(left), first);
    const inactive = await send(right);
    assert.equal(inactive.code, 422);
    assert.equal(inactive.data.status, "invalid");
    assert.equal(inactive.data.categoryUnavailable, true);
    assert.ok(inactive.data.errors.category);
    assert.ok(!(await readCategories()).some(({ id }) => id === testCategory));
    assert.deepEqual(await recorded(right), []);

    await admin.query("UPDATE nova.categories SET active=true WHERE id=$1", [testCategory]);
    const another = await send(right);
    assert.equal(another.code, 200);
    assert.notEqual(another.data.reference, first.data.reference);
    assert.equal((await recorded(right)).length, 1);
  } finally {
    await admin.query("DELETE FROM nova.confirmation_queue WHERE request_reference IN (SELECT reference FROM nova.requests WHERE category_id=$1)", [testCategory]);
    await admin.query("DELETE FROM nova.request_events WHERE request_reference IN (SELECT reference FROM nova.requests WHERE category_id=$1)", [testCategory]);
    await admin.query("DELETE FROM nova.requests WHERE category_id=$1", [testCategory]);
    await admin.query("DELETE FROM nova.categories WHERE id=$1", [testCategory]);
    await admin.query("DELETE FROM nova.deposit_counts WHERE network_key = ANY($1::text[])", [rateKeys]);
    await admin.end();
  }
});
