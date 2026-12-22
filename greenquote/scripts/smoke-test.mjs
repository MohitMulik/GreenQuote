#!/usr/bin/env node
/**
 * GreenQuote deployment smoke test.
 *
 * Exercises every deployment-critical flow against a running instance (local `next start`,
 * a Vercel URL or a Render URL) using only the public HTTP API:
 *
 *   node scripts/smoke-test.mjs http://localhost:3000
 *   node scripts/smoke-test.mjs https://your-app.vercel.app
 *
 * Requires an instance with DEMO_MODE on (the default) so demo users exist and OTPs are returned.
 * Note: it creates real records (quotes, prequalifications, e-sign) in the target database.
 */

const BASE = (process.argv[2] || process.env.SMOKE_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const PASSWORD = "Password123!";

let passed = 0;
let failed = 0;

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
  } else {
    failed += 1;
    console.log(`  \x1b[31m✗ ${name}\x1b[0m ${detail}`);
  }
}

/** Tiny cookie jar per "browser". */
function createClient() {
  const jar = new Map();
  return {
    jar,
    async request(path, { method = "GET", body, headers = {}, redirect = "manual" } = {}) {
      const cookie = [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
      const res = await fetch(`${BASE}${path}`, {
        method,
        redirect,
        headers: {
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(cookie ? { Cookie: cookie } : {}),
          ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      for (const raw of res.headers.getSetCookie?.() ?? []) {
        const [pair, ...attrs] = raw.split(";");
        const eq = pair.indexOf("=");
        const name = pair.slice(0, eq).trim();
        const value = pair.slice(eq + 1).trim();
        const expired = attrs.some((a) => /max-age=0/i.test(a.trim())) || value === "";
        if (expired) jar.delete(name);
        else jar.set(name, value);
      }
      let json = null;
      const text = await res.text();
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
      return { status: res.status, json, text, headers: res.headers };
    },
  };
}

async function login(email) {
  const client = createClient();
  const res = await client.request("/v1/auth/login", { method: "POST", body: { email, password: PASSWORD } });
  return { client, res };
}

async function main() {
  console.log(`\nGreenQuote smoke test → ${BASE}\n`);

  console.log("Health");
  const anon = createClient();
  let res = await anon.request("/health");
  check("GET /health → 200", res.status === 200 && res.json?.status === "healthy", JSON.stringify(res.json));
  res = await anon.request("/v1/health?deep=1");
  check("GET /v1/health?deep=1 → database connected", res.json?.database?.status === "connected", JSON.stringify(res.json));
  const isProduction = res.json?.config?.nodeEnv === "production";

  console.log("Contractor auth (cookies + middleware)");
  res = await anon.request("/contractor/pipeline");
  check("Protected page without session → redirect to login", [302, 307].includes(res.status) && /contractor\/login/.test(res.headers.get("location") || ""));

  const { client: owner, res: loginRes } = await login("sanjay@apexhvac.com");
  check("POST /v1/auth/login (demo owner) → 200", loginRes.status === 200, JSON.stringify(loginRes.json));
  check("Login sets gq_access + gq_refresh cookies", owner.jar.has("gq_access") && owner.jar.has("gq_refresh"));
  check("Login response does not leak tokens in body", !JSON.stringify(loginRes.json ?? {}).includes("eyJ"));

  res = await owner.request("/contractor/pipeline");
  check("Protected page with session → 200", res.status === 200, `status ${res.status}`);
  res = await owner.request("/v1/quotes/pipeline");
  check("GET /v1/quotes/pipeline → 200 with seeded quote", res.status === 200 && Array.isArray(res.json?.pipeline) && res.json.pipeline.length > 0);

  // Expired access token + valid refresh cookie → middleware refreshes transparently.
  const refreshOnly = createClient();
  refreshOnly.jar.set("gq_refresh", owner.jar.get("gq_refresh"));
  res = await refreshOnly.request("/contractor/pipeline");
  const loc = res.headers.get("location") || "";
  check("Expired access token → middleware routes through /v1/auth/refresh", /\/v1\/auth\/refresh\?redirect=/.test(loc), loc);
  res = await refreshOnly.request(loc.startsWith("http") ? new URL(loc).pathname + new URL(loc).search : loc);
  check(
    "GET /v1/auth/refresh rotates session and redirects back (relative Location)",
    res.status === 307 && res.headers.get("location") === "/contractor/pipeline" && refreshOnly.jar.has("gq_access"),
    `${res.status} ${res.headers.get("location")}`
  );
  res = await owner.request("/v1/auth/refresh", { method: "POST", body: {} });
  check("Old (rotated) refresh token is rejected", res.status === 401, `status ${res.status}`);

  console.log("Validation & error mapping");
  res = await anon.request("/v1/auth/login", { method: "POST", body: { email: "not-an-email" } });
  check("Invalid login payload → 400 VALIDATION_ERROR", res.status === 400 && res.json?.code === "VALIDATION_ERROR", JSON.stringify(res.json));
  res = await anon.request("/v1/auth/login", { method: "POST", body: { email: "sanjay@apexhvac.com", password: "wrong" } });
  check("Wrong password → 401", res.status === 401);
  const owner2 = (await login("sanjay@apexhvac.com")).client;
  res = await owner2.request("/v1/quotes/not-a-valid-id");
  check("Malformed ObjectId → 404 (not 500)", res.status === 404, `status ${res.status}`);
  res = await anon.request("/v1/equipment/search?q=(a%2B)%2B%24");
  check("Regex metacharacters in equipment search are escaped → 200", res.status === 200, `status ${res.status}`);

  console.log("Contractor quote → homeowner journey");
  res = await owner2.request("/v1/quotes", {
    method: "POST",
    body: {
      currency: "INR",
      homeowner: { fullName: "Priya Verma", phone: "+919876500001", email: "priya@example.in" },
      property: { streetAddress: "12 MG Road, Indiranagar", city: "Bengaluru", state: "KA", pinCode: "560038", existingHeatingFuel: "grid_electric" },
      options: [
        { tier: "good", title: "3 kW Rooftop Solar", priceMinor: 20000000, lineItems: [{ type: "equipment", label: "3 kW ALMM solar panels", amountMinor: 20000000 }] },
      ],
    },
  });
  check("POST /v1/quotes → 201", res.status === 201, JSON.stringify(res.json));
  const quoteId = res.json?._id;
  res = await owner2.request(`/v1/quotes/${quoteId}/send`, { method: "POST", body: {} });
  check("POST /v1/quotes/:id/send → link", res.status === 200 && /^\/quote\//.test(res.json?.link || ""), JSON.stringify(res.json));

  const homeowner = createClient();
  res = await homeowner.request("/v1/quotes/public/demo-token");
  check("Public quote (unverified) → PII masked", res.status === 200 && res.json?.requiresVerification === true && !/Rajesh Kumar/.test(JSON.stringify(res.json?.homeowner)));
  check("Demo quote has good/better/best options", Array.isArray(res.json?.options) && res.json.options.length === 3);
  res = await homeowner.request("/v1/auth/homeowner/request-otp", { method: "POST", body: { quoteToken: "demo-token", channel: "sms" } });
  check("Request OTP → demo code returned (DEMO_MODE)", res.status === 200 && /^\d{6}$/.test(res.json?.testOtp || ""), JSON.stringify(res.json));
  const otp = res.json?.testOtp;
  res = await homeowner.request("/v1/auth/homeowner/verify-otp", { method: "POST", body: { quoteToken: "demo-token", code: "000000" } });
  check("Wrong OTP → 401", res.status === 401);
  res = await homeowner.request("/v1/auth/homeowner/verify-otp", { method: "POST", body: { quoteToken: "demo-token", code: otp } });
  check("Correct OTP → verified + homeowner cookie", res.status === 200 && homeowner.jar.has("gq_access"), JSON.stringify(res.json));
  const demoQuoteId = res.json?.quoteId;
  res = await homeowner.request("/v1/quotes/public/demo-token");
  check("Verified homeowner sees unmasked quote", res.json?.isVerified === true && /Rajesh/.test(res.json?.homeowner?.fullName || ""));

  res = await homeowner.request("/v1/prequalifications", {
    method: "POST",
    headers: { "Idempotency-Key": `smoke_${Date.now()}` },
    body: {
      quoteId: demoQuoteId,
      selectedTier: "best",
      downPaymentMinor: 3000000,
      applicant: { dateOfBirth: "1984-07-16", annualIncomeMinor: 120000000, housingPaymentMinor: 2500000, panNumber: "ABCDE1234F" },
      consent: { softPullAgreed: true, tcpaAgreed: true, consentVersion: "2026-v1" },
    },
  });
  check("POST /v1/prequalifications → 201 with 3 lender offers", res.status === 201 && res.json?.offers?.length === 3, JSON.stringify(res.json).slice(0, 300));
  const prequalId = res.json?.prequalification?._id;
  const offerId = res.json?.offers?.[0]?._id;
  res = await homeowner.request(`/v1/prequalifications/${prequalId}/offers`);
  check("Homeowner can read own offers", res.status === 200 && res.json?.offers?.length === 3);
  res = await homeowner.request("/v1/prequalifications", {
    method: "POST",
    headers: { "Idempotency-Key": `smoke_bad_${Date.now()}` },
    body: { quoteId: demoQuoteId, selectedTier: "good", downPaymentMinor: 0, applicant: { dateOfBirth: "1984-07-16", annualIncomeMinor: 1, housingPaymentMinor: 0, panNumber: "BAD" }, consent: { softPullAgreed: true } },
  });
  check("Invalid PAN → 400 validation error", res.status === 400 && res.json?.code === "VALIDATION_ERROR");

  res = await owner2.request("/v1/esign/submit", {
    method: "POST",
    body: { offerId, signatureDataUrl: "data:image/svg+xml;utf8,<svg>Owner</svg>", esignConsentAgreed: true, tilaAcknowledged: true },
  });
  check("Contractor cannot e-sign on homeowner's behalf → 403", res.status === 403, `status ${res.status}`);
  res = await homeowner.request("/v1/esign/submit", {
    method: "POST",
    body: { offerId, signatureDataUrl: "data:image/svg+xml;utf8,<svg>Rajesh</svg>", esignConsentAgreed: true, tilaAcknowledged: true },
  });
  check("Homeowner e-sign → 201 with signature hash", res.status === 201 && /^[a-f0-9]{64}$/.test(res.json?.signatureHash || ""), JSON.stringify(res.json));

  res = await owner2.request(`/v1/milestones/${offerId}`);
  const milestone = Array.isArray(res.json) ? res.json[0] : null;
  check("Contractor sees milestone created for signed loan", res.status === 200 && Boolean(milestone));
  res = await homeowner.request("/v1/milestones/rescind", {
    method: "POST",
    body: { milestoneId: milestone?._id, reason: "Changed my mind within cooling-off", acknowledgement: true },
  });
  check("Homeowner can cancel own loan in cooling-off window", res.status === 200, JSON.stringify(res.json).slice(0, 200));

  console.log("Operations: four-eyes lender configuration (persisted in MongoDB)");
  const ayesha = (await login("ayesha@greenquote.io")).client;
  const vikram = (await login("vikram@greenquote.io")).client;
  res = await owner2.request("/v1/admin/lenders");
  check("Contractor cannot access admin API → 403", res.status === 403);
  res = await ayesha.request("/v1/admin/lenders");
  check("GET /v1/admin/lenders → 3 lenders", res.status === 200 && res.json?.lenders?.length === 3, JSON.stringify(res.json).slice(0, 200));
  res = await ayesha.request("/v1/admin/lenders/lnd_sbi/config-request", { method: "POST", body: { newBaseAprPct: 6.75, newMaxLoanAmountMinor: 70000000 } });
  check("Ayesha proposes SBI rate change", res.status === 200 && res.json?.lender?.pendingChange?.newBaseAprPct === 6.75, JSON.stringify(res.json).slice(0, 200));
  res = await ayesha.request("/v1/admin/lenders/lnd_sbi/approve", { method: "POST", body: {} });
  check("Ayesha self-approval blocked → 403 DUAL_AUTHORIZATION_VIOLATION", res.status === 403 && res.json?.code === "DUAL_AUTHORIZATION_VIOLATION");
  res = await vikram.request("/v1/admin/lenders/lnd_sbi/approve", { method: "POST", body: {} });
  check("Vikram approves (different officer, possibly different instance) → applied", res.status === 200 && res.json?.lender?.baseAprPct === 6.75, JSON.stringify(res.json).slice(0, 200));
  res = await ayesha.request("/v1/admin/lenders/lnd_sbi/config-request", { method: "POST", body: { newBaseAprPct: 7.0, newMaxLoanAmountMinor: 60000000 } });
  res = await vikram.request("/v1/admin/lenders/lnd_sbi/reject", { method: "POST", body: { reason: "Restore not approved" } });
  check("Reject clears pending change", res.status === 200 && !res.json?.lender?.pendingChange);

  console.log("Admin analytics, incentives, lender & mobile parity");
  res = await ayesha.request("/v1/admin/analytics?timeframe=quarter");
  check("GET /v1/admin/analytics → 200", res.status === 200 && Boolean(res.json?.originations));
  res = await ayesha.request("/v1/admin/incentives");
  check("GET /v1/admin/incentives → 200", res.status === 200 && Array.isArray(res.json?.programs));
  res = await owner2.request("/v1/lender/dashboard");
  check("Contractor cannot access lender dashboard API → 403", res.status === 403);
  res = await ayesha.request("/v1/lender/dashboard?lenderId=lnd_sbi");
  check("GET /v1/lender/dashboard → 200", res.status === 200 && Array.isArray(res.json?.rateTiers));
  res = await anon.request("/v1/auth/login", {
    method: "POST",
    headers: { "x-client": "mobile" },
    body: { email: "sanjay@apexhvac.com", password: PASSWORD },
  });
  check("Mobile login (x-client: mobile) returns Bearer accessToken", res.status === 200 && typeof res.json?.accessToken === "string");
  res = await anon.request("/manifest.webmanifest");
  check("GET /manifest.webmanifest → 200", res.status === 200);
  res = await anon.request("/sw.js");
  check("GET /sw.js → 200", res.status === 200);

  console.log("Quote Chat (Homeowner ↔ Installer)");
  const unauthClient = createClient();
  res = await unauthClient.request(`/v1/quotes/${demoQuoteId}/messages`);
  check("Unauthenticated quote chat → 401", res.status === 401, `status ${res.status}`);
  res = await homeowner.request(`/v1/quotes/${demoQuoteId}/messages`, {
    method: "POST",
    body: { body: "Does this include net-metering?" },
  });
  check("Homeowner posts quote message → 201", res.status === 201 && res.json?.message?.senderRole === "homeowner");
  res = await owner2.request(`/v1/quotes/${demoQuoteId}/messages`, {
    method: "POST",
    body: { body: "Yes, DISCOM net-metering is included." },
  });
  check("Contractor replies to quote message → 201", res.status === 201 && res.json?.message?.senderRole === "contractor");

  console.log("Security guards");
  if (isProduction) {
    res = await anon.request("/v1/system/seed", { method: "POST", body: {} });
    check("Seed without admin key → 403 in production", res.status === 403, `status ${res.status}`);
    res = await anon.request("/v1/system/seed", { method: "POST", body: {}, headers: { Authorization: "Bearer anything" } });
    check("Arbitrary Bearer header no longer unlocks seed", res.status === 403, `status ${res.status}`);
  } else {
    // In development the seed endpoint is open and WIPES data, so never call it from here.
    console.log("  - skipped (target is not NODE_ENV=production; seed endpoint is open in development)");
  }

  console.log("Logout");
  res = await owner2.request("/v1/auth/logout", { method: "POST", body: {} });
  check("Logout clears cookies", res.status === 200 && !owner2.jar.has("gq_access") && !owner2.jar.has("gq_refresh"));

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
