import type { Widen } from "../../types";
import type { auth as vi } from "../vi/auth";

export const auth: Widen<typeof vi> = {
  signIn: "Sign in",
  signUp: "Sign up",
  signOut: "Sign out",
  email: "Email",
  password: "Password",
};
