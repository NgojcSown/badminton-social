import { Screen } from "@bsn/ui/native";
import { PlaceholderScreen } from "../components/PlaceholderScreen";
import { LanguageSwitcher } from "../components/LanguageSwitcher";

export default function ProfileScreen() {
  return (
    <>
      <PlaceholderScreen titleKey="profile" />
      <Screen>
        {/* Language switcher slot */}
        <LanguageSwitcher />
      </Screen>
    </>
  );
}
