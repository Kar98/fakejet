import { config } from "dotenv";
import { Role, activeRoles } from "./roles";
import { PW_APIURL, PW_DEBUG, PW_ENV, PW_PAGEURL, PW_TOKEN_FILEPATH } from "./global-setup";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
config({ path: path.join(__dirname, "..", ".env") });

interface FeatureFlags {
  /** Some details about this flag */
  flag1: boolean;
  /** Other details about this flag */
  flag2: boolean;
}

export const VIEWPORT = { width: 1200, height: 800 };
export class TestData {
  /** Stores the current environment that the tests are running in */
  env: string;
  /** Base API URL */
  baseApiUrl: string;
  /** Collection of auth tokens for the APIs */
  tokens: Record<Role, string>;
  /** List of feature flags enabled in the environment */
  flags: FeatureFlags;
  /** For testing only */
  debug: boolean;

  constructor() {
    this.env = PW_ENV;
    this.debug = PW_DEBUG == "true";
    this.baseApiUrl = PW_APIURL ?? "API_NOTSET";
    // If vscode throws an error here, add a dummy json file to config/ with {}. Name the file to what the missing file is called.
    if (existsSync(PW_TOKEN_FILEPATH)) {
      const file = readFileSync(PW_TOKEN_FILEPATH, { encoding: "utf-8" });
      const json = JSON.parse(file);
      this.tokens = Object.fromEntries(
        Object.values(activeRoles).map((role) => [role, json[role]]),
      ) as typeof this.tokens;
    } else {
      this.tokens = {} as typeof this.tokens;
    }

    this.flags = {
      flag1: true,
      flag2: false,
    };
    if (this.debug) {
      const debugInfo = `
      this.baseApiUrl : ${this.baseApiUrl}
      PW_PAGEURL : ${PW_PAGEURL}
      this.flags.flag1 : ${this.flags.flag1}
      this.flags.flag2 : ${this.flags.flag2}
      this.tokens : ${JSON.stringify({ ...this.tokens })}
      `;
      console.log(debugInfo);
    }
  }
}
