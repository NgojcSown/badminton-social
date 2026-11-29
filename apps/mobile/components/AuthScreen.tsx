import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { Heading } from "@bsn/ui/native";
import { authScreenScrollProps } from "../lib/auth-screen-scroll";

export function AuthScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-background"
    >
      <ScrollView contentContainerClassName="gap-4 p-4" {...authScreenScrollProps}>
        <Heading level={1}>{title}</Heading>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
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
    <View
      testID={testID}
      accessibilityRole={kind === "error" ? "alert" : undefined}
      className={`rounded-md border px-3 py-2 ${kind === "error" ? "border-danger" : "border-border"}`}
    >
      <Text className={`text-body ${kind === "error" ? "text-danger" : "text-foreground"}`}>
        {children}
      </Text>
    </View>
  );
}
