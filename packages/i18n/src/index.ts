export * from "./config";
export * from "./format";
export * from "./types";
export { vi } from "./locales/vi";
export { en } from "./locales/en";
export { useTranslation, I18nextProvider } from "react-i18next";
export type { i18n as I18nInstance } from "i18next";

import type { vi } from "./locales/vi";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: typeof vi;
  }
}
export * from "./profile-sync";
