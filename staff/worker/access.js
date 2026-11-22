let keyCache = { issuer: "", expiresAt: 0, keys: [] };

function decodeSegment(segment) {
  const normalized = segment.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function decodeJson(segment) {
  return JSON.parse(new TextDecoder().decode(decodeSegment(segment)));
}

export async function verifyAccessToken(token, env, fetcher = fetch, now = Date.now()) {
  const host = String(env.ACCESS_TEAM_DOMAIN || "").trim().replace(/^https?:\/\//u, "").replace(/\/$/u, "");
  const audience = String(env.ACCESS_AUD || "").trim();
  const allowedEmail = String(env.STAFF_ALLOWED_EMAIL || "").trim().toLowerCase();
  if (!/^[a-z0-9.-]+\.cloudflareaccess\.com$/iu.test(host) || !audience || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(allowedEmail)) throw new Error("Staff authentication is not configured.");
  const issuer = `https://${host}`;
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  let header;
  let claims;
  try {
    header = decodeJson(parts[0]);
    claims = decodeJson(parts[1]);
  } catch {
    return null;
  }
  if (header.alg !== "RS256" || typeof header.kid !== "string") return null;
  if (claims.iss !== issuer || !Array.isArray(claims.aud) || !claims.aud.includes(audience)) return null;
  if (typeof claims.email !== "string" || claims.email.trim().toLowerCase() !== allowedEmail) return null;
  if (!Number.isFinite(claims.exp) || claims.exp <= Math.floor(now / 1000)) return null;
  if (Number.isFinite(claims.nbf) && claims.nbf > Math.floor(now / 1000) + 30) return null;
  if (Number.isFinite(claims.iat) && claims.iat > Math.floor(now / 1000) + 30) return null;

  if (keyCache.issuer !== issuer || keyCache.expiresAt <= now || !keyCache.keys.some((key) => key.kid === header.kid)) {
    const response = await fetcher(`${issuer}/cdn-cgi/access/certs`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error("Could not load Access signing keys.");
    const document = await response.json();
    if (!Array.isArray(document.keys)) throw new Error("Invalid Access signing key set.");
    keyCache = { issuer, expiresAt: now + 5 * 60 * 1000, keys: document.keys };
  }
  const jwk = keyCache.keys.find((key) => key.kid === header.kid && key.kty === "RSA" && key.use === "sig" && key.alg === "RS256");
  if (!jwk) return null;
  try {
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decodeSegment(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    return valid ? { email: claims.email.trim().toLowerCase() } : null;
  } catch {
    return null;
  }
}

export function clearAccessKeyCache() {
  keyCache = { issuer: "", expiresAt: 0, keys: [] };
}
