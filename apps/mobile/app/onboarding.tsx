import { ProfileEditor } from "../components/profile/ProfileEditor";

/** Shown right after sign-up until level + district are saved (see the guards in _layout). */
export default function OnboardingScreen() {
  return <ProfileEditor mode="onboarding" />;
}
