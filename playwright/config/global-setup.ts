import { existsSync, readFileSync, writeFileSync } from "fs";
import { config, parse } from "dotenv";
import { Role, type UserStruct, activeRoles } from "./roles";
import { type Page, chromium } from "@playwright/test";
import path from "path";

// Load playwright/.env before any env vars are read below, whatever folder Playwright is started from
config({ path: path.join(__dirname, "..", ".env") });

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

// TODO: Set the homepage and base API details
enum Homepage {
  LOCAL = "http://localhost:3100",
  DEV = "https://www.kablamo.com.au",
  UAT = "https://www.kablamo.com.au1",
  TRN = "https://www.kablamo.com.au2",
}

enum HomeApi {
  LOCAL = "http://localhost:3100/api",
  DEV = "https://pokeapi.co/api/v2/",
  UAT = "https://pokeapi.co/api/v2/1",
  TRN = "https://pokeapi.co/api/v2/2",
}

//#region config setup

/** Returns the front end and API base URLs for an environment (local, dev, uat, trn) */
export function getEnvUrls(env: string) {
  switch (env.toLowerCase()) {
    case "local":
      return { page: Homepage.LOCAL, api: HomeApi.LOCAL };
    case "dev":
      return { page: Homepage.DEV, api: HomeApi.DEV };
    case "uat":
      return { page: Homepage.UAT, api: HomeApi.UAT };
    case "trn":
      return { page: Homepage.TRN, api: HomeApi.TRN };
    default:
      throw new Error(`Invalid environment var '${env.toLowerCase()}'`);
  }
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

  // Read global vars
  const configFilepath = path.join(__dirname, "..", `.env.${PW_ENV.toLowerCase()}`);

  /** If no config file is present, then errors can occur */
  if (existsSync(configFilepath)) {
    config({ path: configFilepath });
  } else {
    console.log(`Could not load the config file ${configFilepath}`);
  }
  const urls = getEnvUrls(PW_ENV);
  process.env.PW_PAGEURL = urls.page;
  process.env.PW_APIURL = urls.api;

  console.log(`*** ${PW_ENV} environment ***`);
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
