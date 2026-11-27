import type { Widen } from "../../types";
import type { errors as vi } from "../vi/errors";

export const errors: Widen<typeof vi> = {
  generic: "Something went wrong. Please try again.",
  network: "No network connection.",
  notFound: "Content not found.",
  unauthorized: "You need to sign in to continue.",
};
