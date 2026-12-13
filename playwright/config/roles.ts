/** TODO: Set the names of the roles to what you want. The name is used as a prefix for then getting username and password.
 * If you add a new enum, this will automatically populate the TestData.tokens property
 */
export enum Role {
  USER1 = "USER1",
  USER2 = "USER2",
  ADMIN1 = "ADMIN1",
}
// These need to have string values as well so the key can be set correctly

// TODO: Set the users that are required to be able to test
/** This is a list of roles that the automation suite uses. If you want to add others, add to the array. The array gets used in the global-setup.ts */
export const activeRoles = [Role.USER1, Role.USER2];
/** A struct to help package the data into a single spot */
export interface UserStruct {
  role: Role;
  roleStr: string;
  username: string;
  password: string;
  token: string;
}
