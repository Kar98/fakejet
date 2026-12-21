import { connection } from "next/server";

/**
 * Which environment this server is, so tests can check they're pointed at the right one.
 * `APP_ENV` and `APP_COMMIT` are set by scripts/deploy.sh; a local run reports `local`.
 */
export async function GET() {
  // Read the variables when the request comes in, not when the build prerenders this route.
  await connection();
  return Response.json({
    status: "ok",
    env: process.env.APP_ENV ?? "local",
    commit: process.env.APP_COMMIT ?? null,
  });
}
