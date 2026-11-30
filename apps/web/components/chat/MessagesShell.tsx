"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";
import { ChatInbox } from "./ChatInbox";

/**
 * /messages layout. From `lg` the inbox and the open thread sit side by side; below `lg` it is one
 * pane: the inbox on /messages, the thread on /messages/[id]. Routes stay separate pages.
 */
export function MessagesShell({ userId, children }: { userId: string; children: ReactNode }) {
  const activeId = useSelectedLayoutSegment();
  return (
    <div
      className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-4 px-4 py-6 lg:grid-cols-[22rem_minmax(0,1fr)]"
      data-testid="messages-shell"
    >
      <aside className={activeId ? "hidden lg:block" : "block"} data-testid="messages-list-pane">
        <ChatInbox userId={userId} activeId={activeId} />
      </aside>
      <section
        className={activeId ? "block min-w-0" : "hidden min-w-0 lg:block"}
        data-testid="messages-thread-pane"
      >
        {children}
      </section>
    </div>
  );
}
