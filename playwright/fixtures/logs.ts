import { mkdirSync, existsSync, appendFileSync } from "fs";
import { EOL } from "os";
import path from "path";
import { PW_DEBUG, PW_LOGFILENAME } from "../config/global-setup";

export class Logging {
  private readonly basedir = path.join(__dirname, "..", "test-logs");
  private readonly filename = path.join(this.basedir, PW_LOGFILENAME);
  private readonly debug = PW_DEBUG == "true";

  /** Output to a log file located in test-logs/
   * @param data Can be text or an array. If it's an array then the output will display like [item1,item2]. Use log_array for a different implementation.
   * @param print If true will print to console as well.
   */
  log(data: string | number | readonly string[], print: boolean = false) {
    // cannot use a FileStream as an error gets returned. Playwright might instantiate 2 of these when using fixtures causing it to throw.
    // Error: EPERM: operation not permitted, unlink '<filename>'
    if (!existsSync(this.basedir)) {
      mkdirSync(this.basedir);
    }
    if (data instanceof Array) {
      appendFileSync(this.filename, `[${data.join(", ")}]${EOL}`);
    } else {
      appendFileSync(this.filename, `${data}${EOL}`);
    }

    if (this.debug || print) {
      console.log(`${data}`);
    }
  }
}
