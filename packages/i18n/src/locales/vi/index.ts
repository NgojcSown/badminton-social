import { auth } from "./auth";
import { common } from "./common";
import { errors } from "./errors";
import { nav } from "./nav";
import { safety } from "./safety";

export const vi = { common, auth, nav, errors, safety } as const;
