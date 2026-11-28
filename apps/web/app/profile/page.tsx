import { Screen } from "@bsn/ui/web";
import { DeleteAccountSection } from "../../components/safety/DeleteAccountSection";
import { PlaceholderPage } from "../../components/PlaceholderPage";

export default function Page() {
  return (
    <>
      <PlaceholderPage titleKey="nav:profile" />
      <Screen>
        <DeleteAccountSection />
      </Screen>
    </>
  );
}
