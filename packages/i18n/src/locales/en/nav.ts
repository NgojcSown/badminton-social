import type { Widen } from "../../types";
import type { nav as vi } from "../vi/nav";

export const nav: Widen<typeof vi> = {
  home: "Home",
  feed: "Feed",
  profile: "Profile",
  settings: "Settings",
};
