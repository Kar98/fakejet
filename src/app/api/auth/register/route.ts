import { insertUser } from "@/lib/db";
import { readJson, validationError } from "@/lib/api";
import { hashPassword, startSession } from "@/lib/auth";
import { validateRegister, type RegisterInput } from "@/lib/validation";

/** Creates an account and logs straight in. */
export async function POST(request: Request) {
  const input = await readJson<RegisterInput>(request);
  if (!input) return validationError({ form: "Request body must be JSON" });

  const errors = validateRegister(input);
  if (Object.keys(errors).length > 0) return validationError(errors);

  const user = {
    email: String(input.email).trim().toLowerCase(),
    firstName: String(input.firstName).trim(),
    lastName: String(input.lastName).trim(),
  };
  const id = insertUser({ ...user, passwordHash: await hashPassword(String(input.password)) });
  if (!id) return Response.json({ errors: { "register-email": "An account with that email already exists" } }, { status: 409 });

  await startSession(id, request);
  return Response.json({ user: { id, ...user } }, { status: 201 });
}
