import type { Widen } from "../../types";
import type { manage as vi } from "../vi/manage";

export const manage: Widen<typeof vi> = {
  cancel: "Cancel",
  keep: "Keep",
  postDelete: {
    title: "Delete this post?",
    description: "This cannot be undone.",
    confirm: "Delete post",
  },
  cancelSession: {
    title: "Cancel session “{{name}}”?",
    description: "Everyone signed up will be notified. This cannot be undone.",
    confirm: "Cancel session",
    keep: "Keep session",
  },
  removeMember: {
    title: "Remove {{name}} from the club?",
    description: "They will lose access to the club.",
    confirm: "Remove from club",
  },
  makeOwner: {
    title: "Transfer ownership to {{name}}?",
    description: "You become an admin and cannot take ownership back yourself.",
    confirm: "Transfer ownership",
  },
  memberMenu: "Actions for {{name}}",
  blockUser: {
    title: "Block {{name}}?",
    description: "Neither of you will be able to message or see the other's content.",
    confirm: "Block",
  },
  unnamedUser: "this user",
  moderation: {
    remove_content: { title: "Remove this content?", confirm: "Remove content" },
    ban_user: { title: "Ban {{name}}?", confirm: "Ban user" },
    reasonLabel: "Reason (required)",
    reasonHint: "The reason is kept in the admin log.",
  },
  unpublish: {
    title: "Move “{{name}}” to draft?",
    description: "Players will no longer see this court until it is published again.",
    confirm: "Move to draft",
  },
  rejectSubmission: {
    title: "Reject suggestion “{{name}}”?",
    description: "The suggestion is closed and no court is created.",
    confirm: "Reject",
    reasonLabel: "Reason for rejecting (required)",
    reasonHint: "Written down so other admins know why.",
  },
  submissionMap: "Suggested location on the map",
  courts: {
    search: "Search by court name",
    province: "Province / city",
    allProvinces: "All provinces",
    status: "Status",
    allStatuses: "All statuses",
    results: "{{count}} courts",
    results_one: "{{count}} court",
    none: "No courts match.",
    page: "Page {{page}} of {{pages}}",
    prev: "Previous",
    next: "Next",
    pagination: "Court list pages",
  },
};
