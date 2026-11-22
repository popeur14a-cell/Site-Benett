import test from "node:test";
import assert from "node:assert/strict";
import { csvCell, safeFileName, validateRecord } from "../worker/validation.js";

test("gallery validation allows ordinary professional records", () => {
  const result = validateRecord("galleries", { name: "Galerie des Arts", website: "https://example.fr/", email: "INFO@example.fr", priority: 2, status: "to_contact" });
  assert.equal(result.ok, true);
  assert.equal(result.value.email, "info@example.fr");
  assert.equal(result.value.priority, 2);
});

test("validation rejects unsafe URL protocols, bad e-mail, unknown fields and controls", () => {
  assert.equal(validateRecord("galleries", { name: "A", website: "javascript:alert(1)" }).ok, false);
  assert.equal(validateRecord("contacts", { name: "A", email: "bad" }).ok, false);
  assert.equal(validateRecord("galleries", { name: "A", administrator: true }).ok, false);
  assert.equal(validateRecord("galleries", { name: "A\u0000B" }).ok, false);
});

test("updates are partial but cannot write unsupported fields", () => {
  assert.deepEqual(validateRecord("tasks", { status: "done" }, { partial: true }), { ok: true, value: { status: "done" } });
  assert.equal(validateRecord("tasks", { owner_email: "intruder@example.test" }, { partial: true }).ok, false);
});

test("message and interaction records require their defining fields", () => {
  assert.equal(validateRecord("messages", { sender_name: "Client" }).ok, false);
  assert.equal(validateRecord("interactions", { summary: "Appel" }).ok, false);
});

test("CSV cells quote separators and neutralize spreadsheet formulas", () => {
  assert.equal(csvCell('=HYPERLINK("https://example.test")'), '"=HYPERLINK(""https://example.test"")"');
  assert.equal(csvCell("nom, galerie"), '"nom, galerie"');
});

test("document names remove path and control characters", () => {
  assert.equal(safeFileName("../dossier\u0000.pdf"), ".._dossier_.pdf");
});
