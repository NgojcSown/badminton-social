import assert from "node:assert/strict";
import { test } from "node:test";
import { activeMembersByRole, clubViewerAction, regionLabel } from "./club-format.ts";

const m = (user_id: string, role: "owner" | "admin" | "member", status: "active" | "pending") => ({
  user_id,
  role,
  status,
  display_name: user_id,
});

test("activeMembersByRole drops pending and orders owner, admin, member stably", () => {
  const out = activeMembersByRole([
    m("a", "member", "active"),
    m("b", "member", "pending"),
    m("c", "admin", "active"),
    m("d", "owner", "active"),
    m("e", "member", "active"),
  ]);
  assert.deepEqual(
    out.map((x) => x.user_id),
    ["d", "c", "a", "e"],
  );
});

test("clubViewerAction", () => {
  assert.equal(clubViewerAction(null, null), "join");
  assert.equal(clubViewerAction("pending", "member"), "pending");
  assert.equal(clubViewerAction("active", "member"), "leave");
  assert.equal(clubViewerAction("active", "admin"), "leave");
  assert.equal(clubViewerAction("active", "owner"), "none");
});

test("regionLabel picks language and tolerates unknown regions", () => {
  const regions = [
    {
      province_code: "79",
      province_name_vi: "TP. Hồ Chí Minh",
      province_name_en: "Ho Chi Minh City",
      district_code: "760",
      district_name_vi: "Quận 1",
      district_name_en: "District 1",
    },
  ];
  assert.equal(regionLabel(regions, "79", "760", "en"), "District 1, Ho Chi Minh City");
  assert.equal(regionLabel(regions, "79", "760", "vi"), "Quận 1, TP. Hồ Chí Minh");
  assert.equal(regionLabel(regions, "1", "2", "en"), "");
});
