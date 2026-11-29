import type { Widen } from "../../types";
import type { common as vi } from "../vi/common";

export const common: Widen<typeof vi> = {
  appName: "Badminton Social Network",
  appShortName: "Badminton",
  welcome: "Welcome to the badminton community",
  tagline: "The social network just for badminton players",
  sharedFlag: "Shared feature flag: {{value}}",
  language: { label: "Language", vi: "Tiếng Việt", en: "English" },
  placeholder: { title: "Coming soon", description: "This feature is under construction." },
  loading: "Loading",
  yes: "Yes",
  no: "No",
};
