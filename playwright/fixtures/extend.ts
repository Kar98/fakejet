import { test as base } from "@playwright/test";
import { TestData } from "../config/testdata";
import { Logging } from "./logs";
import { Db } from "./db";

type LocalTestData = {
  td: TestData;
  log: Logging;
  db: Db;
};
export const test = base.extend<LocalTestData>({
  td: new TestData(),
  log: new Logging(),
  db: new Db(),
});
