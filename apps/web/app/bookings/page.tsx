import { redirect } from "next/navigation";
import { MyBookings } from "../../components/booking/MyBookings";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const {
    data: { user },
  } = await (await getServerClient()).auth.getUser();
  if (!user) redirect("/sign-in");
  return <MyBookings />;
}
