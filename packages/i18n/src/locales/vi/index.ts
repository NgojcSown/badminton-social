import { auth } from "./auth";
import { booking } from "./booking";
import { chat } from "./chat";
import { clubs } from "./clubs";
import { common } from "./common";
import { courts } from "./courts";
import { display } from "./display";
import { errors } from "./errors";
import { feed } from "./feed";
import { manage } from "./manage";
import { nav } from "./nav";
import { notifications } from "./notifications";
import { partners } from "./partners";
import { player } from "./player";
import { ratings } from "./ratings";
import { safety } from "./safety";
import { tournaments } from "./tournaments";

export const vi = {
  common,
  auth,
  nav,
  notifications,
  errors,
  safety,
  courts,
  player,
  feed,
  partners,
  clubs,
  chat,
  tournaments,
  ratings,
  booking,
  manage,
  display,
} as const;
