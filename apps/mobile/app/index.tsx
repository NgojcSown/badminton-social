import { Redirect } from "expo-router";
import { useHomeRoute } from "../lib/useHomeRoute";

export default function Index() {
  const href = useHomeRoute();
  return href ? <Redirect href={href} /> : null;
}
