import type { FieldErrors } from "./types";

export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export function validationError(errors: FieldErrors) {
  return Response.json({ errors }, { status: 400 });
}

export function notFound(message = "Quote not found") {
  return Response.json({ error: message }, { status: 404 });
}

export function unauthorized(message = "Please log in") {
  return Response.json({ error: message }, { status: 401 });
}
