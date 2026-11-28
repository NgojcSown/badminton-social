import { notFound } from "next/navigation";
import { Avatar, Button, EmptyState, Heading, Screen, Text, TextInput } from "@bsn/ui/web";
import { GlassPrimitives } from "../../../components/GlassPrimitives";
import { GlassSwatches } from "../../../components/GlassSwatches";
import { colorNames, colors, rgb } from "@bsn/ui/tokens";

/** Dev-only component and token gallery. 404s in production builds. */
export default function DevUiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Screen>
      <Heading level={1}>UI kit</Heading>

      <Heading level={2}>Colors</Heading>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {colorNames.map((n) => (
          <div key={n} className="flex flex-col gap-1">
            <div className="flex h-12 overflow-hidden rounded-md border border-border">
              <div className="flex-1" style={{ background: rgb(colors.light[n]) }} title="light" />
              <div className="flex-1" style={{ background: rgb(colors.dark[n]) }} title="dark" />
            </div>
            <Text variant="caption">{n}</Text>
          </div>
        ))}
      </div>

      <Heading level={2}>Liquid Glass</Heading>
      <GlassSwatches />

      <Heading level={2}>Glass primitives</Heading>
      <GlassPrimitives />

      <Heading level={2}>Typography</Heading>
      <Heading level={1}>Heading 1</Heading>
      <Heading level={2}>Heading 2</Heading>
      <Heading level={3}>Heading 3</Heading>
      <Text variant="lead">Lead text</Text>
      <Text>Body text</Text>
      <Text variant="muted">Muted text</Text>
      <Text variant="caption">Caption text</Text>

      <Heading level={2}>Buttons</Heading>
      <div className="flex flex-wrap gap-3">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button loading loadingLabel="Loading">
          Loading
        </Button>
        <Button disabled>Disabled</Button>
      </div>

      <Heading level={2}>Inputs</Heading>
      <TextInput label="Label" placeholder="Placeholder" />
      <TextInput label="With error" error="Something went wrong" />
      <TextInput label="Disabled" disabled />

      <Heading level={2}>Avatar</Heading>
      <div className="flex items-center gap-3">
        <Avatar name="Nguyen Van An" size="sm" />
        <Avatar name="Nguyen Van An" />
        <Avatar size="lg" />
      </div>

      <Heading level={2}>Empty state</Heading>
      <EmptyState
        title="Nothing here"
        description="Description text"
        action={<Button>Action</Button>}
      />
    </Screen>
  );
}
