"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchClubMembers,
  getClub,
  joinClub,
  leaveClub,
  listSessions,
  memberActions,
  removeClubMember,
  reviewClubMember,
  setClubMemberRole,
  type ClubListItem,
  type ClubMember,
  type SessionListItem,
} from "@bsn/core";
import { Button, EmptyState, Heading, Screen, Text } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { Menu } from "../ui/Menu";
import { getBrowserClient } from "../../lib/supabase/browser";
import { CreateSessionForm } from "./ClubsView";
import { SessionCard, cardClass, type T } from "./shared";

export function ClubDetail({ clubId, userId }: { clubId: string; userId: string }) {
  const { t, i18n } = useTranslation("clubs");
  const { t: tm } = useTranslation("manage");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [club, setClub] = useState<ClubListItem | null | undefined>(undefined);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ m: ClubMember; kind: "remove" | "make_owner" } | null>(
    null,
  );

  const load = useCallback(async () => {
    const c = await getClub(client, clubId);
    setClub(c);
    if (!c) return;
    setMembers(await fetchClubMembers(client, clubId));
    setSessions((await listSessions(client, { clubId })).sessions);
  }, [client, clubId]);
  useEffect(() => {
    void load();
  }, [load]);

  if (club === undefined) return <Screen>…</Screen>;
  if (club === null) {
    return (
      <Screen>
        <EmptyState title={t("error.not_found")} />
      </Screen>
    );
  }

  const myRole = club.my_status === "active" ? club.my_role : null;
  const isAdmin = myRole === "owner" || myRole === "admin";
  async function run(p: Promise<{ ok: boolean; error?: string }>) {
    const r = await p;
    setError(r.ok ? null : (r.error ?? "unknown"));
    if (r.ok) void load();
  }

  return (
    <Screen>
      <Heading level={1}>{club.name}</Heading>
      {club.description ? <Text variant="muted">{club.description}</Text> : null}
      <Text variant="caption">
        {t("members", { count: club.member_count })} ·{" "}
        {club.join_policy === "public" ? t("policyPublic") : t("policyApproval")}
      </Text>
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {tt(`error.${error}`)}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {club.my_status === null ? (
          <Button onPress={() => void run(joinClub(client, clubId))} testID="join-club">
            {t("join")}
          </Button>
        ) : null}
        {club.my_status === "pending" ? <Text variant="caption">{t("requested")}</Text> : null}
        {club.my_status && myRole !== "owner" ? (
          <Button
            variant="secondary"
            onPress={() => void run(leaveClub(client, clubId))}
            testID="leave-club"
          >
            {t("leave")}
          </Button>
        ) : null}
        {isAdmin ? (
          <Button onPress={() => setCreating(true)} testID="open-create-session">
            {t("createSession")}
          </Button>
        ) : null}
      </div>
      {creating ? (
        <CreateSessionForm
          clubId={clubId}
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            void load();
          }}
        />
      ) : null}

      <Heading level={2}>{t("sessionsOfClub")}</Heading>
      {sessions.length === 0 ? <EmptyState title={t("emptySessions")} /> : null}
      <ul className="grid gap-3 md:grid-cols-2">
        {sessions.map((s) => (
          <SessionCard key={s.id} s={s} locale={i18n.language} t={tt} />
        ))}
      </ul>

      {members.some((m) => m.status === "pending") && isAdmin ? (
        <>
          <Heading level={2}>{t("pendingRequests")}</Heading>
          <ul className="flex flex-col gap-2" data-testid="pending-list">
            {members
              .filter((m) => m.status === "pending")
              .map((m) => (
                <li key={m.user_id} className={cardClass}>
                  <Text>{m.display_name ?? m.user_id.slice(0, 8)}</Text>
                  <div className="flex gap-2">
                    <Button
                      onPress={() => void run(reviewClubMember(client, clubId, m.user_id, true))}
                      testID="approve-member"
                    >
                      {t("approve")}
                    </Button>
                    <Button
                      variant="secondary"
                      onPress={() => void run(reviewClubMember(client, clubId, m.user_id, false))}
                    >
                      {t("reject")}
                    </Button>
                  </div>
                </li>
              ))}
          </ul>
        </>
      ) : null}

      <Heading level={2}>{t("roster")}</Heading>
      <ul className="flex flex-col gap-2" data-testid="roster">
        {members
          .filter((m) => m.status === "active")
          .map((m) => (
            <li
              key={m.user_id}
              className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card p-3"
            >
              <span className="text-body font-semibold">
                {m.display_name ?? m.user_id.slice(0, 8)}
              </span>
              <span className="text-caption text-muted">{tt(`role.${m.role}`)}</span>
              {m.user_id !== userId && rosterActions(myRole, m).length > 0 ? (
                <div className="ml-auto">
                  <Menu
                    label={tm("memberMenu", { name: memberName(m) })}
                    testID={`member-menu-${m.user_id}`}
                    items={rosterActions(myRole, m).map((a) => ({
                      key: a,
                      label: t(a === "make_owner" ? "makeOwner" : a),
                      danger: a === "remove",
                      testID: `member-${a}`,
                      onSelect: () => {
                        if (a === "remove" || a === "make_owner")
                          setPending({ m, kind: a === "remove" ? "remove" : "make_owner" });
                        else
                          void run(
                            setClubMemberRole(
                              client,
                              clubId,
                              m.user_id,
                              a === "promote" ? "admin" : "member",
                            ),
                          );
                      },
                    }))}
                  />
                </div>
              ) : null}
            </li>
          ))}
      </ul>
      {pending ? (
        <ConfirmDialog
          open
          title={tm(pending.kind === "remove" ? "removeMember.title" : "makeOwner.title", {
            name: memberName(pending.m),
          })}
          description={tm(
            pending.kind === "remove" ? "removeMember.description" : "makeOwner.description",
          )}
          confirmLabel={tm(
            pending.kind === "remove" ? "removeMember.confirm" : "makeOwner.confirm",
          )}
          cancelLabel={tm("cancel")}
          onConfirm={() => {
            const { m, kind } = pending;
            setPending(null);
            void run(
              kind === "remove"
                ? removeClubMember(client, clubId, m.user_id)
                : setClubMemberRole(client, clubId, m.user_id, "owner"),
            );
          }}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </Screen>
  );
}

type RosterAction = "promote" | "demote" | "remove" | "make_owner";
const rosterActions = (role: ClubMember["role"] | null, m: ClubMember): RosterAction[] =>
  memberActions({ role }, m).filter((a): a is RosterAction => a !== "approve" && a !== "reject");

const memberName = (m: ClubMember) => m.display_name ?? m.user_id.slice(0, 8);
