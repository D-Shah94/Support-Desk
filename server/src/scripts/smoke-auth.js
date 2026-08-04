// Exercises the auth flow in isolation: register -> me -> login, plus 401 cases.
// Requires the server to already be running (npm start / npm run dev).
// Does not require a freshly seeded DB - registers its own throwaway user.
// Manual/dev-invoked only - not wired into CI.

const BASE_URL = process.env.SMOKE_BASE_URL || "http://localhost:4000";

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
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `smoke-auth-${suffix}@example.com`;
  const password = "SmokeTest1234!";
  const name = "Smoke Auth";

  const registerRes = await callApi("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, name, password }),
  });
  const registerOk =
    registerRes.status === 201 &&
    registerRes.body?.user?.email === email &&
    typeof registerRes.body?.token === "string" &&
    !("password" in (registerRes.body?.user || {})) &&
    !("password_hash" in (registerRes.body?.user || {}));
  record(
    "POST /auth/register -> 201 with user+token, no password leak",
    registerOk,
    registerOk ? undefined : `status=${registerRes.status} body=${JSON.stringify(registerRes.body)}`
  );

  const userId = registerRes.body?.user?.id;
  const registerToken = registerRes.body?.token;

  const meRes = await callApi("/auth/me", {
    headers: { Authorization: `Bearer ${registerToken}` },
  });
  const meOk = meRes.status === 200 && meRes.body?.user?.id === userId;
  record(
    "GET /auth/me with valid token -> 200, matching user id",
    meOk,
    meOk ? undefined : `status=${meRes.status} body=${JSON.stringify(meRes.body)}`
  );

  const loginRes = await callApi("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  const loginOk =
    loginRes.status === 200 &&
    loginRes.body?.user?.id === userId &&
    typeof loginRes.body?.token === "string";
  record(
    "POST /auth/login with correct credentials -> 200 with user+token",
    loginOk,
    loginOk ? undefined : `status=${loginRes.status} body=${JSON.stringify(loginRes.body)}`
  );

  const noTokenRes = await callApi("/auth/me");
  const noTokenOk = noTokenRes.status === 401 && noTokenRes.body?.error?.code === "UNAUTHENTICATED";
  record(
    "GET /auth/me with no token -> 401 UNAUTHENTICATED",
    noTokenOk,
    noTokenOk ? undefined : `status=${noTokenRes.status} body=${JSON.stringify(noTokenRes.body)}`
  );

  const badTokenRes = await callApi("/auth/me", {
    headers: { Authorization: "Bearer not-a-real-token" },
  });
  const badTokenOk = badTokenRes.status === 401 && badTokenRes.body?.error?.code === "UNAUTHENTICATED";
  record(
    "GET /auth/me with garbage token -> 401 UNAUTHENTICATED",
    badTokenOk,
    badTokenOk ? undefined : `status=${badTokenRes.status} body=${JSON.stringify(badTokenRes.body)}`
  );

  const wrongPwRes = await callApi("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password: "TotallyWrongPassword1" }),
  });
  const wrongPwOk = wrongPwRes.status === 401 && wrongPwRes.body?.error?.code === "UNAUTHENTICATED";
  record(
    "POST /auth/login with wrong password -> 401 UNAUTHENTICATED",
    wrongPwOk,
    wrongPwOk ? undefined : `status=${wrongPwRes.status} body=${JSON.stringify(wrongPwRes.body)}`
  );

  const passed = results.filter((r) => r.passed).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  if (passed !== results.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error("smoke-auth crashed:", err);
  process.exitCode = 1;
});
