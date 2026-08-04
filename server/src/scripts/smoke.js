// Exercises health/ready/tickets. Logs in as a seeded user to obtain a token,
// since tickets are auth-gated. Requires the server to already be running
// (npm start / npm run dev) AND the DB to have been seeded (npm run seed).
// Manual/dev-invoked only - not wired into CI.

const BASE_URL = process.env.SMOKE_BASE_URL || "http://localhost:4000";
const SEED_EMAIL = "alice@example.com";
const SEED_PASSWORD = "password123";

const results = [];

function record(name, passed, detail) {
  results.push({ name, passed });
  console.log(`${passed ? "PASS" : "FAIL"} - ${name}${detail ? ` (${detail})` : ""}`);
}

async function callApi(path, options = {}) {
  const res = await fetch(`${BASE_URL}/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    // no body / non-JSON response
  }
  return { status: res.status, body };
}

async function main() {
  const healthRes = await callApi("/health");
  const healthOk = healthRes.status === 200 && healthRes.body?.status === "ok";
  record("GET /health -> 200 {status:'ok'}", healthOk, healthOk ? undefined : JSON.stringify(healthRes));

  const readyRes = await callApi("/ready");
  const readyOk =
    readyRes.status === 200 && readyRes.body?.status === "ready" && typeof readyRes.body?.tickets === "number";
  record(
    "GET /ready -> 200 {status:'ready', tickets:<number>}",
    readyOk,
    readyOk ? undefined : JSON.stringify(readyRes)
  );

  const noTokenTicketsRes = await callApi("/tickets");
  const noTokenOk = noTokenTicketsRes.status === 401;
  record(
    "GET /tickets with no token -> 401 (not 500)",
    noTokenOk,
    noTokenOk ? undefined : `status=${noTokenTicketsRes.status}`
  );

  const loginRes = await callApi("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: SEED_EMAIL, password: SEED_PASSWORD }),
  });
  const loginOk = loginRes.status === 200 && typeof loginRes.body?.token === "string";
  record(
    "POST /auth/login as seeded alice -> 200 with token",
    loginOk,
    loginOk ? undefined : `status=${loginRes.status} body=${JSON.stringify(loginRes.body)} (did you run 'npm run seed'?)`
  );
  const token = loginRes.body?.token;
  const authHeaders = { Authorization: `Bearer ${token}` };

  const listRes = await callApi("/tickets", { headers: authHeaders });
  const listOk = listRes.status === 200 && Array.isArray(listRes.body);
  record("GET /tickets (authed) -> 200, array", listOk, listOk ? undefined : JSON.stringify(listRes));
  const firstTicketId = Array.isArray(listRes.body) && listRes.body.length > 0 ? listRes.body[0].id : null;

  const countRes = await callApi("/tickets/count", { headers: authHeaders });
  const countOk = countRes.status === 200 && typeof countRes.body?.count === "number";
  record(
    "GET /tickets/count (authed) -> 200 {count:<number>}",
    countOk,
    countOk ? undefined : JSON.stringify(countRes)
  );

  if (firstTicketId) {
    const getRes = await callApi(`/tickets/${firstTicketId}`, { headers: authHeaders });
    const getOk = getRes.status === 200;
    record(`GET /tickets/${firstTicketId} (authed) -> 200`, getOk, getOk ? undefined : JSON.stringify(getRes));
  } else {
    record("GET /tickets/:id (authed) -> 200", false, "no ticket returned from list to test against; is the DB seeded?");
  }

  const badIdRes = await callApi("/tickets/not-a-uuid", { headers: authHeaders });
  const badIdOk = badIdRes.status === 400 && badIdRes.body?.error?.code === "VALIDATION";
  record("GET /tickets/not-a-uuid (authed) -> 400 VALIDATION", badIdOk, badIdOk ? undefined : JSON.stringify(badIdRes));

  const passed = results.filter((r) => r.passed).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  if (passed !== results.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error("smoke crashed:", err);
  process.exitCode = 1;
});
