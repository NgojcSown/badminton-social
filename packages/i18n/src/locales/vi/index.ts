import { auth } from "./auth";
import { clubs } from "./clubs";
import { common } from "./common";
import { courts } from "./courts";
import { errors } from "./errors";
import { feed } from "./feed";
import { nav } from "./nav";
import { partners } from "./partners";
import { player } from "./player";
import { safety } from "./safety";

export const vi = {
  common,
  auth,
  nav,
  errors,
  safety,
  courts,
  player,
  feed,
  partners,
  clubs,
} as const;
