import type { Widen } from "../../types";
import type { safety as vi } from "../vi/safety";

export const safety: Widen<typeof vi> = {
  notifications: "Notifications",
  notificationsEmpty: "No notifications yet.",
  markAllRead: "Mark all as read",
  unread: "unread",
  type: {
    invite: "Play invite",
    session_reminder: "Session reminder",
    comment: "New comment",
    like: "New like",
    message: "New message",
    booking: "Court booking",
    warning: "Warning from a moderator",
  },
  adminReports: "Reports",
  adminEmpty: "No open reports.",
  forbidden: "You do not have access to this page.",
  reason: {
    spam: "Spam",
    harassment: "Harassment",
    inappropriate: "Inappropriate content",
    other: "Other",
  },
  target: {
    user: "User",
    post: "Post",
    comment: "Comment",
    message: "Message",
    conversation: "Conversation",
    review: "Court review",
  },
  action: {
    dismiss: "Dismiss",
    hide_content: "Hide content",
    remove_content: "Remove content",
    warn_user: "Warn user",
    ban_user: "Ban user",
  },
  blockUser: "Block user",
  unblockUser: "Unblock",
  reportUser: "Report",
  deleteAccount: "Delete account",
  deleteAccountWarning:
    "This permanently deletes your profile, content and photos. This cannot be undone.",
  deleteAccountPrompt: "Type {{word}} to confirm",
  deleteAccountWord: "DELETE",
  deleteAccountConfirm: "Permanently delete account",
  deleteAccountFailed: "Could not delete your account. Please try again.",
};
