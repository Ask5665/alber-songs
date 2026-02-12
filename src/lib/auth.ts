import { cookies } from "next/headers";

const COOKIE_NAME = "alber_auth";

const DEFAULT_ADMIN_EMAIL = "admin@albermusic.com";
const DEFAULT_ADMIN_PASSWORD = "admin123";
const DEFAULT_AUTH_TOKEN = "local-dev-token";

function envOrDefault(name: string, fallback: string) {
  return process.env[name] || fallback;
}

export async function isAuthenticated() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return token && token === envOrDefault("AUTH_TOKEN", DEFAULT_AUTH_TOKEN);
}

export async function login(email: string, password: string) {
  const adminEmail = envOrDefault("ADMIN_EMAIL", DEFAULT_ADMIN_EMAIL);
  const adminPassword = envOrDefault("ADMIN_PASSWORD", DEFAULT_ADMIN_PASSWORD);
  const authToken = envOrDefault("AUTH_TOKEN", DEFAULT_AUTH_TOKEN);

  if (email !== adminEmail || password !== adminPassword) {
    return false;
  }

  const store = await cookies();
  store.set(COOKIE_NAME, authToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return true;
}

export async function logout() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
