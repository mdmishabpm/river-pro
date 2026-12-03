/**
 * Demo access gate.
 *
 * NOTE: this is a client-side gate for the prototype build. It keeps the
 * console locked and gives the UI a realistic sign-in flow, but it is NOT a
 * security boundary — a production deployment must validate credentials in
 * the FastAPI service (OAuth2 / OIDC) and protect every endpoint server-side.
 */

const SESSION_KEY = "riverguard.session.v2";
const SESSION_TTL = 8 * 60 * 60 * 1000; // 8 hours

export const DEMO_ACCOUNT = {
  email: "operator@riverguard.ai",
  code: "RIVER-2026",
};

function isBrowser() {
  return typeof window !== "undefined";
}

export function readSession() {
  if (!isBrowser()) return null;
  try {
    const raw =
      window.sessionStorage.getItem(SESSION_KEY) ||
      window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    const session = JSON.parse(raw);
    if (!session?.email || !session?.expiresAt) return null;
    if (Date.now() > session.expiresAt) {
      signOut();
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function signOut() {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

function persist(session, remember) {
  const payload = JSON.stringify(session);
  try {
    if (remember) {
      window.localStorage.setItem(SESSION_KEY, payload);
      window.sessionStorage.removeItem(SESSION_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, payload);
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    /* ignore */
  }
}

export function validate({ email, code }) {
  const errors = {};
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = "Enter a valid operations email address.";
  }
  if (!code || code.trim().length < 5) {
    errors.code = "Access code must contain at least 5 characters.";
  }
  return errors;
}

export async function signIn({ email, code, remember = false }) {
  const errors = validate({ email, code });
  if (Object.keys(errors).length) {
    const error = new Error("Check the highlighted fields.");
    error.fieldErrors = errors;
    throw error;
  }

  // Simulated network round-trip so the UI shows a realistic auth state.
  await new Promise((resolve) => {
    setTimeout(resolve, 720);
  });

  const matchesEmail =
    email.trim().toLowerCase() === DEMO_ACCOUNT.email.toLowerCase();
  const matchesCode =
    code.trim().toUpperCase().replace(/\s+/g, "") === DEMO_ACCOUNT.code;

  if (!matchesEmail || !matchesCode) {
    throw new Error(
      "Invalid credentials. Use the demonstration account shown below the form."
    );
  }

  const issuedAt = Date.now();
  const session = {
    email: email.trim().toLowerCase(),
    name: "Duty Operator",
    role: "Basin control · Tier 2",
    issuedAt,
    expiresAt: issuedAt + SESSION_TTL,
    remember,
  };

  persist(session, remember);
  return session;
}

export function sessionTimeLeft(session) {
  if (!session?.expiresAt) return "—";
  const remaining = session.expiresAt - Date.now();
  if (remaining <= 0) return "expired";
  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}
