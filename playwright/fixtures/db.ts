import { mkdirSync, existsSync, writeFileSync, readFileSync } from "fs";
import path from "path";
import { PW_ENV } from "../config/global-setup";

/** Mongo DB like class that does very basic read/write functionality into a flat json file. */
export class Db {
  private readonly basedir = path.join(__dirname, "..", "test-artifacts");
  private readonly filepath = path.join(this.basedir, `${PW_ENV}.json`);

  constructor() {
    if (!existsSync(this.basedir)) {
      mkdirSync(this.basedir);
    }
  }

  /** Checks if a file exists and if it does not then creates it and writes an empty dict to the file */
  private checkFileExists(filepath: string) {
    if (!existsSync(filepath)) {
      writeFileSync(this.filepath, "{}");
    }
  }

  /** Writes out */
  write(key: string, value: unknown) {
    this.checkFileExists(this.filepath);
    const file = readFileSync(this.filepath, { encoding: "utf-8" });
    const json = JSON.parse(file);
    try {
      json[key] = value;
    } catch {
      throw new Error(`Could not write to key '${key}'`);
    }
    try {
      writeFileSync(this.filepath, JSON.stringify(json, null, 4));
    } catch (e) {
      console.log(e);
      throw new Error(`Error occurred when writing to ${this.filepath}`);
    }
  }

  /** Read from the test data file. This will return 'undefined' if the key is not present */
  read(key: string) {
    this.checkFileExists(this.filepath);
    const file = readFileSync(this.filepath, { encoding: "utf-8" });
    const json = JSON.parse(file);
    try {
      return json[key];
    } catch (e) {
      return undefined;
    }
  }
}
