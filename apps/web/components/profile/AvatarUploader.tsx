"use client";

import { useState } from "react";
import { Avatar } from "@bsn/ui/web";
import { avatarUrl, uploadAvatar, validateAvatarFile } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { resizeAvatar } from "../../lib/resize-image";

export function AvatarUploader({
  userId,
  name,
  initialPath,
}: {
  userId: string;
  name: string;
  initialPath: string | null;
}) {
  const { t } = useTranslation("player");
  const [path, setPath] = useState(initialPath);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const client = getBrowserClient();
  const url = avatarUrl(client, path);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setError(null);
    const problem = validateAvatarFile(file);
    if (problem) return setError(problem === "size" ? "avatarErrorSize" : "avatarErrorType");
    setBusy(true);
    try {
      const resized = await resizeAvatar(file);
      const next = await uploadAvatar(client, userId, resized, "image/jpeg", path);
      if (next) setPath(next);
      else setError("avatarErrorUpload");
    } catch {
      setError("avatarErrorUpload");
    }
    setBusy(false);
  }

  return (
    <div className="flex items-center gap-4" data-testid="avatar-uploader">
      {url ? (
        <img
          src={url}
          alt={name}
          width={64}
          height={64}
          className="h-16 w-16 rounded-full object-cover"
          data-testid="avatar-image"
        />
      ) : (
        <Avatar name={name} size="lg" />
      )}
      <div className="flex flex-col gap-1">
        <label className="text-body font-medium">
          <span className="sr-only">{t("avatar")}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={(e) => void onPick(e.target.files?.[0])}
            data-testid="avatar-input"
            className="block w-full min-w-0 max-w-full text-body"
          />
        </label>
        <span className="text-caption text-muted">{t("avatarHint")}</span>
        {error ? (
          <span role="alert" className="text-caption text-danger" data-testid="avatar-error">
            {t(error as "avatarErrorSize")}
          </span>
        ) : null}
      </div>
    </div>
  );
}
