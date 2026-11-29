import type { Widen } from "../../types";
import type { notifications as vi } from "../vi/notifications";

export const notifications: Widen<typeof vi> = {
  today: "Today",
  yesterday: "Yesterday",
  loadMore: "Load more",
  loading: "Loading…",
  unreadDot: "Unread",
  unreadNew: "New",
  text: {
    like: {
      one: "{{name}} liked your post",
      oneOther: "{{name}} and 1 other liked your post",
      many: "{{name}} and {{count}} others liked your post",
    },
    comment: {
      one: "{{name}} commented on a post",
      oneOther: "{{name}} and 1 other commented",
      many: "{{name}} and {{count}} others commented",
    },
    message: "{{name}} sent you a message",
    invite: {
      received: "{{name}} invited you to play",
      accepted: "{{name}} accepted your invite",
      declined: "{{name}} declined your invite",
      cancelled: "{{name}} cancelled the invite",
      expired: "The invite expired",
    },
    warning: "A moderator sent you a warning: {{note}}",
    warningNoNote: "A moderator sent you a warning",
  },
};
