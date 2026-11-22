import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/index.js";
import { clearAccessKeyCache, verifyAccessToken } from "../worker/access.js";

const now = 1_800_000_000_000;
const env = { ACCESS_TEAM_DOMAIN: "benett.cloudflareaccess.com", ACCESS_AUD: "audience-staff-test", STAFF_ALLOWED_EMAIL: "owner@example.test", APP_ORIGIN: "https://staff.example.test" };

function base64url(bytes) {
  const binary = typeof bytes === "string" ? bytes : String.fromCharCode(...new Uint8Array(bytes));
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
function encode(value) { return base64url(JSON.stringify(value)); }

async function signedToken(overrides = {}, keyPair) {
  const keys = keyPair || await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", keys.publicKey);
  Object.assign(jwk, { kid: "staff-test-key", use: "sig", alg: "RS256" });
  const head = encode({ alg: "RS256", typ: "JWT", kid: "staff-test-key" });
  const claims = encode({ iss: "https://benett.cloudflareaccess.com", aud: ["audience-staff-test"], email: "owner@example.test", iat: Math.floor(now / 1000) - 30, exp: Math.floor(now / 1000) + 300, ...overrides });
  const message = `${head}.${claims}`;
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(message));
  return { token: `${message}.${base64url(signature)}`, jwk, keys };
}

function mockKeyFetch(jwk) {
  return async (url) => {
    assert.equal(url, "https://benett.cloudflareaccess.com/cdn-cgi/access/certs");
    return Response.json({ keys: [jwk] });
  };
}

test("Access verification accepts the one signed, allowed identity", async () => {
  clearAccessKeyCache();
  const signed = await signedToken();
  const identity = await verifyAccessToken(signed.token, env, mockKeyFetch(signed.jwk), now);
  assert.deepEqual(identity, { email: "owner@example.test" });
});

test("Access verification rejects other audience, e-mail, expiry, and tampered signature", async () => {
  clearAccessKeyCache();
  let signed = await signedToken({ aud: ["wrong-audience"] });
  assert.equal(await verifyAccessToken(signed.token, env, mockKeyFetch(signed.jwk), now), null);
  clearAccessKeyCache();
  signed = await signedToken({ email: "someone-else@example.test" });
  assert.equal(await verifyAccessToken(signed.token, env, mockKeyFetch(signed.jwk), now), null);
  clearAccessKeyCache();
  signed = await signedToken({ exp: Math.floor(now / 1000) - 1 });
  assert.equal(await verifyAccessToken(signed.token, env, mockKeyFetch(signed.jwk), now), null);
  clearAccessKeyCache();
  signed = await signedToken();
  const [header, claims, signature] = signed.token.split(".");
  const changed = `${header}.${claims}.${signature[0] === "a" ? "b" : "a"}${signature.slice(1)}`;
  assert.equal(await verifyAccessToken(changed, env, mockKeyFetch(signed.jwk), now), null);
});

test("missing Access configuration fails closed", async () => {
  await assert.rejects(() => verifyAccessToken("anything", {}, async () => { throw new Error("must not fetch"); }, now), /not configured/u);
});

test("Worker refuses private pages and APIs without an Access assertion", async () => {
  const api = await worker.fetch(new Request("https://staff.example.test/api/dashboard", { headers: { origin: env.APP_ORIGIN } }), env);
  assert.equal(api.status, 401);
  const page = await worker.fetch(new Request("https://staff.example.test/"), { ...env, ASSETS: { fetch: async () => new Response("private page") } });
  assert.equal(page.status, 401);
});

test("Worker rejects cross-origin mutation before touching the database", async () => {
  const response = await worker.fetch(new Request("https://staff.example.test/api/galleries", { method: "POST", headers: { origin: "https://attacker.example", "cf-access-jwt-assertion": "not-a-token" }, body: "{}" }), env);
  assert.equal(response.status, 403);
});

test("Worker serves a signed-in identity and adds noindex/security headers", async () => {
  clearAccessKeyCache();
  const current = Math.floor(Date.now() / 1000);
  const signed = await signedToken({ iat: current - 30, exp: current + 300 });
  const priorFetch = globalThis.fetch;
  globalThis.fetch = mockKeyFetch(signed.jwk);
  try {
    const api = await worker.fetch(new Request("https://staff.example.test/api/me", { headers: { "cf-access-jwt-assertion": signed.token } }), env);
    assert.equal(api.status, 200);
    assert.deepEqual(await api.json(), { email: "owner@example.test" });
    const page = await worker.fetch(new Request("https://staff.example.test/", { headers: { "cf-access-jwt-assertion": signed.token } }), { ...env, ASSETS: { fetch: async () => new Response("private page") } });
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-security-policy"), /frame-ancestors 'none'/u);
    assert.equal(page.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
  } finally {
    globalThis.fetch = priorFetch;
    clearAccessKeyCache();
  }
});
