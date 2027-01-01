import User from "../models/user.js";
import { TRole } from "../types.js";

const roles: TRole[] = ["admin", "operator", "viewer"];

// There is no signup, so the first users are added from here
const addInitialUsers = async (passwords: Record<TRole, string>) => {
  let addedCount = 0;

  for (const role of roles) {
    const isUserExist = await User.exists({ username: role });
    if (isUserExist) continue;

    await User.create({ username: role, password: passwords[role], role });
    addedCount++;
  }

  return addedCount;
};

export { addInitialUsers };
