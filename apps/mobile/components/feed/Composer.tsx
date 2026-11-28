import { useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";
import {
  MAX_POST_BODY,
  MAX_POST_IMAGES,
  createPost,
  isFlagged,
  postImageUrl,
  validatePost,
} from "@bsn/core";
import { Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { pickAndUploadPostImages } from "../../lib/post-images";
import { supabase } from "../../lib/supabase";

export function Composer({ userId, onPosted }: { userId: string; onPosted: () => void }) {
  const { t } = useTranslation("feed");
  const [body, setBody] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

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
    onPosted();
  }

  return (
    <View className="gap-2 rounded-md border border-border bg-surface p-3" testID="composer">
      <TextInput
        value={body}
        onChangeText={setBody}
        multiline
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
