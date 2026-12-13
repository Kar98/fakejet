import type { Page } from "@playwright/test";

/** This is a template */
export class LoginPage {
  public constructor(protected page: Page) {
    this.page = page;
  }
  public async login(username: string, password: string) {
    console.log(`Login with '${username}' and '${password}'`);
    // do something here
  }

  public async loginWithLink(pageUrl: string, username: string, password: string) {
    // Go to link
    await this.page.goto(pageUrl);
    await this.login(username, password);
  }
}
