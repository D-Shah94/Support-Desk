import dotenv from "dotenv";

dotenv.config();

// make JWT_SECRET required
function requireEnv(name) {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(
      `${name} is not set. Copy server/.env.example to server/.env and set it. ` +
        "The JWT secret is a credential - never hard-code it and never commit it.",
    );
  }
  return value;
}

const env = process.env.NODE_ENV || "development";

function parseTrustProxy(value) {
  if (value === undefined || value === "") {
    return env === "production" ? 1 : false;
  }
  if (value === "true") return true;
  if (value === "false") return false;
  const numeric = Number(value);
  return Number.isNaN(numeric) ? value : numeric;
}

const config = {
  env,
  host: process.env.HOST || (env === "production" ? "0.0.0.0" : "localhost"),
  port: Number(process.env.PORT) || 4000,
  corsOrigin: process.env.CORS_ORIGIN || "*",
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  databaseUrl: process.env.DATABASE_URL || "",

  jwtSecret: requireEnv("JWT_SECRET"),
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || "15m",
  refreshTokenTtl: process.env.REFRESH_TOKEN_TTL || "30d",
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),
};

if (config.env === "production" && config.corsOrigin === "*") {
  console.warn(
    "WARNING: CORS_ORIGIN is wildcard ('*') in production. " +
      "Set it to your real origin(s) before exposing this server publicly.",
  );
}

export default config;
