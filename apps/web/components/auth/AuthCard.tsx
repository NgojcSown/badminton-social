import type { ReactNode } from "react";
import { Heading } from "@bsn/ui/web";

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-8">
      <Heading level={1}>{title}</Heading>
      {children}
    </div>
  );
}

export function FormMessage({
  kind,
  children,
  testID,
}: {
  kind: "error" | "success";
  children: ReactNode;
  testID?: string;
}) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      data-testid={testID}
      data-form-alert={kind === "error" ? "" : undefined}
      tabIndex={kind === "error" ? -1 : undefined}
      className={`rounded-md border px-3 py-2 text-body ${kind === "error" ? "border-danger text-danger" : "border-border text-foreground"}`}
    >
      {children}
    </p>
  );
}

export const linkClass = "text-body font-medium text-primary underline";
