import { redirect } from "next/navigation";
import { MyBookings } from "../../components/booking/MyBookings";
import { getServerClient } from "../../lib/supabase/server";

const RESULTS = ["pending", "succeeded", "failed", "cancelled", "refunded"];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const {
    data: { user },
  } = await (await getServerClient()).auth.getUser();
  if (!user) redirect("/sign-in");
  return <MyBookings paymentResult={RESULTS.includes(status ?? "") ? status : undefined} />;
}
