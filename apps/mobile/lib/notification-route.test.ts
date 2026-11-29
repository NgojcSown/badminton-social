import assert from "node:assert/strict";
import { test } from "node:test";
import { mobileNotificationRoute } from "./notification-route.ts";

test("maps web routes to mobile routes", () => {
  assert.equal(mobileNotificationRoute(null), null);
  assert.equal(mobileNotificationRoute("/feed"), "/feed");
  assert.equal(mobileNotificationRoute("/messages/c1"), "/chat/c1");
  assert.equal(mobileNotificationRoute("/messages"), "/messages");
  assert.equal(mobileNotificationRoute("/sessions/s1"), "/session/s1");
  assert.equal(mobileNotificationRoute("/tournaments/t1"), "/tournament/t1");
  assert.equal(mobileNotificationRoute("/clubs/x"), "/club/x");
  assert.equal(mobileNotificationRoute("/posts/p1"), "/post/p1");
  assert.equal(mobileNotificationRoute("/players/u1"), "/player/u1");
  assert.equal(mobileNotificationRoute("/partners"), "/find");
  assert.equal(mobileNotificationRoute("/bookings"), "/bookings");
});
