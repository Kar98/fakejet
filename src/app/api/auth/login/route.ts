import { findUserByEmail } from "@/lib/db";
import { readJson, unauthorized, validationError } from "@/lib/api";
import { hashForUnknownUser, startSession, toUser, verifyPassword } from "@/lib/auth";
import { validateLogin, PASSWORD_MAX_LENGTH, type LoginInput } from "@/lib/validation";

const LOGIN_FAILED = "Incorrect email or password";

export async function POST(request: Request) {
  const input = await readJson<LoginInput>(request);
  if (!input) return validationError({ form: "Request body must be JSON" });

  const errors = validateLogin(input);
  if (Object.keys(errors).length > 0) return validationError(errors);

  const password = String(input.password);
  if (password.length > PASSWORD_MAX_LENGTH) return unauthorized(LOGIN_FAILED);

  // The same message, and about the same time, whether the email or the password is wrong.
  const user = findUserByEmail(String(input.email));
  const ok = await verifyPassword(password, user?.password_hash ?? (await hashForUnknownUser()));
  if (!user || !ok) return unauthorized(LOGIN_FAILED);

  await startSession(user.id, request);
  return Response.json({ user: toUser(user) });
}
