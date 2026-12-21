import { existsSync, readFileSync, writeFileSync } from "fs";
import { config, parse } from "dotenv";
import { Role, type UserStruct, activeRoles } from "./roles";
import { type Page, chromium } from "@playwright/test";
import path from "path";

// Load playwright/.env, then playwright/.env.<PW_ENV> (e.g. .env.dev), before any env vars are read below,
// whatever folder Playwright is started from. Values in .env win over .env.<PW_ENV>.
config({ path: path.join(__dirname, "..", ".env") });
if (process.env.PW_ENV) {
  const envFile = path.join(__dirname, "..", `.env.${process.env.PW_ENV.toLowerCase()}`);
  if (existsSync(envFile)) config({ path: envFile });
}

// Set global vars
/** Playwright environment */
export const PW_ENV = process.env.PW_ENV!;
/** If true, this will print out additional information */
export const PW_DEBUG = process.env.PW_DEBUG!;
/** Log name that the log.log() messages get written to */
export const PW_LOGFILENAME = generateLogname();
/** Base front end page URL */
export const PW_PAGEURL = process.env.PW_PAGEURL!;
/** Base API URL */
export const PW_APIURL = process.env.PW_APIURL!;
/** File where the tokens are stored for authentication */
export const PW_TOKEN_FILEPATH = path.join(__dirname, `${PW_ENV}.tokens.json`);

/**
 * Front end URL of each environment. DEV is the main branch and SIT the sit branch, both on Cloud Run;
 * `scripts/deploy.sh` (in the repo root) prints the URL after a deploy.
 * PW_BASEURL, in the shell or a .env file, overrides the URL for a run, e.g. to point at another deployment.
 */
const ENVIRONMENTS = {
  local: "http://localhost:3100",
  dev: "https://fakejet-dev-15428403258.australia-southeast1.run.app",
  sit: "https://fakejet-dev-15428400000.australia-southeast1.run.app",
} as const;

export type EnvName = keyof typeof ENVIRONMENTS;

//#region config setup

/** Returns the front end and API base URLs for an environment (local, dev, sit) */
export function getEnvUrls(env: string) {
  const name = env.toLowerCase();
  if (!(name in ENVIRONMENTS)) {
    throw new Error(`Invalid environment var '${name}'. Use one of: ${Object.keys(ENVIRONMENTS).join(", ")}`);
  }
  const page = (process.env.PW_BASEURL || ENVIRONMENTS[name as EnvName]).replace(/\/+$/, "");
  if (!page) {
    throw new Error(`No URL is set for '${name}'. Add it to ENVIRONMENTS in config/global-setup.ts, or set PW_BASEURL.`);
  }
  return { page, api: `${page}/api` };
}

/**
 * Asks the server which environment it is (GET /api/health) and stops the run if it can't be reached or is a
 * different environment, so a run never tests the wrong site. A Cloud Run instance can take a few seconds to start.
 */
async function checkEnvironment(env: string, pageUrl: string) {
  const healthUrl = `${pageUrl}/api/health`;
  let response: Response;
  try {
    response = await fetch(healthUrl, { signal: AbortSignal.timeout(60_000) });
  } catch (e) {
    const hint = env.toLowerCase() === "local" ? " Is the site running ('npm run dev' in the repo root)?" : "";
    throw new Error(`Could not reach ${healthUrl}.${hint} (${e})`);
  }
  if (!response.ok) throw new Error(`${healthUrl} returned ${response.status}`);
  const health = (await response.json()) as { env: string; commit: string | null };
  if (health.env !== env.toLowerCase()) {
    throw new Error(`PW_ENV is '${env}' but ${pageUrl} says it is '${health.env}'. Check the URL for '${env}'.`);
  }
  console.log(`*** ${PW_ENV} environment: ${pageUrl} (commit ${health.commit ?? "local"}) ***`);
}

/** Generates a log name that the log.log() messages to written to */
function generateLogname() {
  let tmpdate = new Date().toLocaleString();
  tmpdate = tmpdate.replace(/\//g, "-");
  tmpdate = tmpdate.replace(/:/g, ".");
  return tmpdate + ".txt";
}

export function getStorageStatePath(role: Role) {
  const storageStatePath = path.join(__dirname, "..", "storage-state", `${Role[role]}_storageState.json`);
  return storageStatePath;
}

/** This will return if the user is logged in */
export function isValidUser(role: Role) {
  const storageStatePath = getStorageStatePath(role);
  /**
   * For FE example:  https://github.com/KablamoOSS/rfs-athena-ui/blob/main/packages/app/web-integration-tests/config/global-setup.ts#L48
   */

  // This is dummy code. It will only check to see if the user has a token
  if (existsSync(PW_TOKEN_FILEPATH)) {
    const contents = readFileSync(PW_TOKEN_FILEPATH, { encoding: "utf-8" });
    const json = JSON.parse(contents);

    return json[`${role}`] !== undefined;
  }
  return false;
}

/** This will go through all the roles and see if the storage state has been set for each role. If it has been set then it will check if it's expired or not.
 * If the role is not set, or is expired, then it will return it as a role that needs to have it's auth token set.
 * @param roles A list of roles to be checked if they require a token to be refreshed
 */
function getRolesForLogin(roles: readonly Role[]) {
  const loginNeeded: Role[] = [];
  for (const role of roles) {
    if (!isValidUser(role)) {
      loginNeeded.push(role);
    }
  }
  return loginNeeded;
}

/** This will iterate through the roles and log in with each role provided. If there is no username/password for that role assigned, then this function will log a message but not fail.
 * If a login is successful and save_to_disk is set, then it will be written to the .env.{env} file
 */
async function setAuthenticationForRoles(roles: Role[]) {
  const envvars = process.env;
  const doLogin: UserStruct[] = [];
  if (roles.length === 0) {
    return [];
  }

  // Get the username/passwords for each role
  for (const role of roles) {
    // Check if a username and password have been assigned to the user. If not, print to console.
    const roleAsString = `${Role[role]}`; // Role name in string form
    const username = envvars[`${roleAsString}_USERNAME`];
    const password = envvars[`${roleAsString}_PASSWORD`];
    if (username === undefined || password === undefined) {
      console.log(`${roleAsString} did not have a username and password. No log in will be done for that role`);
      continue;
    }
    // This is dummy code. Replace with how you do your login
    // doSomeLogin(username, password);
    console.log(`Role ${role} has dummy token set`);
    doLogin.push({ role, roleStr: roleAsString, username, password, token: "placeholder.token" });
  }

  return doLogin;
}

/** Save the user information to file */
function saveToFile(filepath: string, roles: UserStruct[]) {
  if (!existsSync(filepath)) {
    writeFileSync(filepath, "{}");
  }
  const file = readFileSync(filepath, { encoding: "utf-8" });
  const json = JSON.parse(file);
  for (const role of roles) {
    json[role.roleStr] = role.token;
  }

  writeFileSync(filepath, JSON.stringify(json, null, 4));
}

//#endregion

async function globalSetup() {
  if (PW_ENV === undefined || PW_ENV == "") {
    throw new Error("PW_ENV was not set");
  }

  if (process.env.PW_GEN_REPORT_NAME === "true") {
    const now = new Date();
    const env = PW_ENV;
    const name = `${env}-${now.getDate()}-${now.getMonth() + 1}-${now.getFullYear()}`;
    process.env.PLAYWRIGHT_JSON_OUTPUT_NAME = `test-reports/${name}/`;
    process.env.PLAYWRIGHT_HTML_REPORT = `test-reports/${name}/`;
    process.env.PW_TEST_HTML_REPORT_OPEN = "never";
  }

  // .env.<PW_ENV> was loaded when this file was imported, above.
  const urls = getEnvUrls(PW_ENV);
  process.env.PW_PAGEURL = urls.page;
  process.env.PW_APIURL = urls.api;

  await checkEnvironment(PW_ENV, urls.page);
  // *CORE_CHECKS*
  /**
   * Get all the active user roles
   * Then find out if the user is logged in or not.
   * * If the user is not logged in, then add them to a list of users that need to be logged in
   * * If the user is logged in, then no login needs to be done
   * Then log in for each user and return a list of users that have been logged in
   * Save the list of users that have been logged in to a file
   */
  // Will find all the users that require a log in as their authentication has not been set.
  const debugFlag = PW_DEBUG === "true"
  if (debugFlag) console.log("activeRoles", activeRoles);
  const needLogin = getRolesForLogin(activeRoles);
  if (debugFlag) console.log("Users that will need to have their authentication set", needLogin);
  const usersThatWereLoggedIn = await setAuthenticationForRoles(needLogin);
  if (debugFlag) console.log("roles that have been set", usersThatWereLoggedIn);
  // Save any bearer tokens to file
  saveToFile(PW_TOKEN_FILEPATH, usersThatWereLoggedIn);
  // After this line, all users in activeRoles can be assumed to be logged in
}

export default globalSetup;
