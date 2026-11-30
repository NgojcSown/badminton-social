import { useState } from "react";
import { Image, Pressable, Text, TextInput, View, useWindowDimensions } from "react-native";
import {
  MAX_POST_BODY,
  MAX_POST_IMAGES,
  createPost,
  isFlagged,
  postImageUrl,
  validatePost,
} from "@bsn/core";
import { Avatar, Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { useSession } from "../../lib/auth";
import { collapsedComposerLayout } from "../../lib/large-text";
import { pickAndUploadPostImages } from "../../lib/post-images";
import { supabase } from "../../lib/supabase";

export function Composer({ userId, onPosted }: { userId: string; onPosted: () => void }) {
  const { t } = useTranslation("feed");
  const [body, setBody] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  // Collapsed: avatar + one-line prompt + Post. Tapping either opens the full editor.
  const [open, setOpen] = useState(false);
  const session = useSession();
  const collapsed = collapsedComposerLayout(useWindowDimensions().fontScale);
  const name =
    (session?.user.user_metadata?.display_name as string | undefined) ?? session?.user.email ?? "";

  async function addImages() {
    setError(null);
    setUploading(true);
    const res = await pickAndUploadPostImages(userId, MAX_POST_IMAGES - images.length);
    setUploading(false);
    if (res.ok) setImages((prev) => [...prev, ...res.paths]);
    else if (res.reason === "type") setError("imageErrorType");
    else if (res.reason === "size") setError("imageErrorSize");
    else if (res.reason === "upload") setError("imageErrorUpload");
  }

  async function submit() {
    const problem = validatePost({ body, images });
    if (problem) {
      return setError(
        problem === "empty"
          ? "postInvalidEmpty"
          : problem === "body"
            ? "postInvalidBody"
            : "imageLimit",
      );
    }
    setBusy(true);
    const id = await createPost(supabase, userId, { body, images });
    setBusy(false);
    if (!id) return setError("postFailed");
    setBody("");
    setImages([]);
    setError(null);
    setOpen(false);
    onPosted();
  }

  if (!open && !body && images.length === 0) {
    const prompt = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("composerLabel")}
        onPress={() => setOpen(true)}
        testID="composer-collapsed"
        // Wrapped, the prompt is tall: a full pill turns into an ellipse the text runs out of.
        className={`min-h-touch flex-1 justify-center border border-control bg-background px-4 ${
          collapsed.stacked ? "rounded-md py-2" : "rounded-full"
        }`}
      >
        <Text
          numberOfLines={collapsed.promptLines}
          maxFontSizeMultiplier={collapsed.promptMaxFontScale}
          className="text-body text-muted"
        >
          {t("composerPlaceholder")}
        </Text>
      </Pressable>
    );
    const post = (
      <Button onPress={() => setOpen(true)} testID="composer-submit">
        {t("post")}
      </Button>
    );
    // At accessibility text sizes the prompt gets the full card width (two lines at most) and the
    // avatar and Post go on the row below, so the card stays compact (LG-10, LG-12).
    if (collapsed.stacked) {
      return (
        <View className="gap-3 rounded-card border border-border bg-card p-3" testID="composer">
          <View className="flex-row">{prompt}</View>
          <View className="flex-row items-center justify-between gap-3">
            <View className="self-center">
              <Avatar name={name} size="sm" />
            </View>
            {post}
          </View>
        </View>
      );
    }
    return (
      <View
        className="flex-row items-center gap-3 rounded-card border border-border bg-card p-3"
        testID="composer"
      >
        <Avatar name={name} size="sm" />
        {prompt}
        {post}
      </View>
    );
  }

  return (
    <View className="gap-2 rounded-card border border-border bg-card p-4" testID="composer">
      <TextInput
        value={body}
        onChangeText={setBody}
        multiline
        autoFocus={open}
        maxLength={MAX_POST_BODY}
        placeholder={t("composerPlaceholder")}
        accessibilityLabel={t("composerLabel")}
        testID="composer-body"
        className="min-h-[72px] rounded-md border border-border bg-background p-2 text-body text-foreground"
      />
      {isFlagged(body) ? (
        <Text className="text-caption text-muted">{t("filterNotice")}</Text>
      ) : null}
      {images.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {images.map((p) => (
            <View key={p} className="items-center gap-1">
              <Image
                source={{ uri: postImageUrl(supabase, p) }}
                className="h-16 w-16 rounded-md"
                accessibilityLabel={t("imageAlt")}
              />
              <Pressable onPress={() => setImages((all) => all.filter((x) => x !== p))}>
                <Text className="text-caption text-primary">{t("removeImage")}</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      {error ? (
        <Text className="text-caption text-danger" accessibilityRole="alert">
          {t(error as "postFailed", { count: MAX_POST_IMAGES })}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          disabled={images.length >= MAX_POST_IMAGES}
          loading={uploading}
          loadingLabel={t("addImages")}
          onPress={() => void addImages()}
          testID="composer-add-images"
        >
          {t("addImages")}
        </Button>
        <Text className="text-caption text-muted">
          {t("charCount", { count: body.length, max: MAX_POST_BODY })}
        </Text>
        <View className="ml-auto">
          <Button
            loading={busy}
            disabled={uploading}
            loadingLabel={t("posting")}
            onPress={() => void submit()}
            testID="composer-submit"
          >
            {t("post")}
          </Button>
        </View>
      </View>
    </View>
  );
}
