import "server-only";
import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { deleteSession, findUserBySession, insertSession } from "./db";
import type { User, UserRecord } from "./types";

export const SESSION_COOKIE = "fakejet_session";
/** Sessions last a week. */
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

// scrypt cost settings. They're stored with each hash, so they can be raised later without breaking old passwords.
const SCRYPT = { N: 16384, r: 8, p: 1, keyLength: 64 };

function scryptAsync(password: string, salt: Buffer, keyLength: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, keyLength, options, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

/** Hashes a password with a random salt. The result is `scrypt$N$r$p$salt$hash`, salt and hash in base64. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const { N, r, p, keyLength } = SCRYPT;
  const hash = await scryptAsync(password, salt, keyLength, { N, r, p });
  return ["scrypt", N, r, p, salt.toString("base64"), hash.toString("base64")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, N, r, p, salt, hash] = stored.split("$");
  if (algorithm !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await scryptAsync(password, Buffer.from(salt, "base64"), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return timingSafeEqual(actual, expected);
}

/** A hash of a password nobody has, checked when the email isn't registered so the response takes as long. */
let dummyHash: Promise<string> | undefined;
export function hashForUnknownUser(): Promise<string> {
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  return dummyHash;
}

/** Only the hash of a session token is stored, so the database alone can't be used to log in. */
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function toUser(u: UserRecord): User {
  return { id: u.id, email: u.email, firstName: u.first_name, lastName: u.last_name };
}

/** Starts a session for the user and sets the session cookie. Call from a Route Handler. */
export async function startSession(userId: string, request: Request) {
  const token = randomBytes(32).toString("base64url");
  insertSession(hashToken(token), userId, SESSION_MAX_AGE_SECONDS);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Local runs are plain http, where a Secure cookie would be dropped by some browsers.
    secure: new URL(request.url).protocol === "https:",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

/** Ends the current session, if any, and clears the cookie. Call from a Route Handler. */
export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) deleteSession(hashToken(token));
  store.delete(SESSION_COOKIE);
}

/** The logged-in user, or null. Reads the session cookie, so in a page it must sit inside <Suspense>. */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const user = findUserBySession(hashToken(token));
  return user ? toUser(user) : null;
}
