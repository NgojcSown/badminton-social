import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { fetchMyProfile, isOnboarded } from "@bsn/core";
import { useSession } from "./auth";
import { supabase } from "./supabase";

interface OnboardingState {
  /** `undefined` while checking, `false` until level + district are saved. */
  onboarded: boolean | undefined;
  markOnboarded: () => void;
}

const OnboardingContext = createContext<OnboardingState>({
  onboarded: undefined,
  markOnboarded: () => {},
});

export const useOnboarding = () => useContext(OnboardingContext);

/** Looks up once per signed-in user whether the profile has a level and a district. */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const session = useSession();
  const userId = session?.user.id;
  const [state, setState] = useState<{ userId: string; onboarded: boolean } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void fetchMyProfile(supabase).then((p) => {
      if (!cancelled) setState({ userId, onboarded: isOnboarded(p) });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const markOnboarded = useCallback(() => {
    if (userId) setState({ userId, onboarded: true });
  }, [userId]);

  const onboarded = userId && state?.userId === userId ? state.onboarded : undefined;
  return (
    <OnboardingContext.Provider value={{ onboarded, markOnboarded }}>
      {children}
    </OnboardingContext.Provider>
  );
}
