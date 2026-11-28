"use client";

import { useState } from "react";
import { Button } from "@bsn/ui/web";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { Chip, StatusChip } from "./ui/Chip";
import { GlassSurface } from "./ui/GlassSurface";
import { Menu } from "./ui/Menu";
import { SegmentedControl } from "./ui/SegmentedControl";

/** Primitives on a busy backdrop; the page-level Reduce transparency setting switches them to solid. */
export function GlassPrimitives() {
  const [chip, setChip] = useState(true);
  const [seg, setSeg] = useState("day");
  const [dialog, setDialog] = useState(false);
  const [on, setOn] = useState(false);
  return (
    <div
      className="bg-canvas-wash flex flex-col gap-4 rounded-card border border-border p-4"
      data-testid="glass-primitives"
    >
      <div className="flex flex-wrap items-center gap-3">
        <GlassSurface level="subtle" className="rounded-card p-3">
          subtle
        </GlassSurface>
        <GlassSurface level="regular" className="rounded-card p-3">
          regular
        </GlassSurface>
        <GlassSurface level="strong" className="rounded-card p-3">
          strong
        </GlassSurface>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button disabled>Disabled</Button>
        <Chip selected={chip} onPress={() => setChip(!chip)}>
          Chip
        </Chip>
        <SegmentedControl
          label="Range"
          value={seg}
          onChange={setSeg}
          options={[
            { value: "day", label: "Day" },
            { value: "week", label: "Week" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <StatusChip tone="success">Confirmed</StatusChip>
        <StatusChip tone="warning">Pending</StatusChip>
        <StatusChip tone="info">Info</StatusChip>
        <StatusChip tone="danger">Cancelled</StatusChip>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Menu
          label="Sample menu"
          align="left"
          items={[
            { key: "a", label: "Action", onSelect: () => {} },
            {
              key: "t",
              label: "Reduce transparency",
              checked: on,
              stateLabel: on ? "On" : "Off",
              onSelect: () => setOn(!on),
            },
          ]}
        />
        <Button variant="secondary" onPress={() => setDialog(true)}>
          Open dialog
        </Button>
        <ConfirmDialog
          open={dialog}
          title="Sample dialog"
          description="Glass strong, focus trapped."
          confirmLabel="OK"
          cancelLabel="Cancel"
          danger={false}
          onConfirm={() => setDialog(false)}
          onCancel={() => setDialog(false)}
        />
      </div>
    </div>
  );
}
