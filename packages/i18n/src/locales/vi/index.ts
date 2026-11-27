import { auth } from "./auth";
import { common } from "./common";
import { errors } from "./errors";
import { nav } from "./nav";

export const vi = { common, auth, nav, errors } as const;
