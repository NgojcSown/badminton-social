import type { Widen } from "../../types";
import type { errors as vi } from "../vi/errors";

export const errors: Widen<typeof vi> = {
  generic: "Something went wrong. Please try again.",
  network: "No network connection.",
  notFound: "Content not found.",
  unauthorized: "You need to sign in to continue.",
  pageError: {
    title: "Something went wrong",
    description: "This page could not be loaded. You can try again or go back home.",
    retry: "Try again",
    home: "Go home",
  },
  pageNotFound: {
    title: "Page not found",
    description: "The page you are looking for does not exist or has moved.",
    home: "Go home",
  },
};
