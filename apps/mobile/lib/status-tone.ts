import type { StatusTone } from "@bsn/ui/native";

const TOURNAMENT: Record<string, StatusTone> = {
  draft: "warning",
  registration_open: "success",
  in_progress: "success",
  finished: "info",
};
const ENTRY: Record<string, StatusTone> = {
  invited: "info",
  pending: "warning",
  approved: "success",
  rejected: "danger",
  withdrawn: "danger",
};
const MATCH: Record<string, StatusTone> = {
  waiting: "info",
  scheduled: "info",
  awaiting_confirmation: "warning",
  disputed: "danger",
  confirmed: "success",
};

export const tournamentTone = (s: string): StatusTone => TOURNAMENT[s] ?? "info";
export const entryTone = (s: string): StatusTone => ENTRY[s] ?? "info";
export const matchTone = (s: string): StatusTone => MATCH[s] ?? "info";
