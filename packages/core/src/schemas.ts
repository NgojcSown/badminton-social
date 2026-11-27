import { z } from "zod";

export const playerLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);

export const appInfoSchema = z.object({
  name: z.string().min(1),
  tagline: z.string().min(1),
  defaultLevel: playerLevelSchema,
});

export type PlayerLevel = z.infer<typeof playerLevelSchema>;
export type AppInfo = z.infer<typeof appInfoSchema>;

export const appInfo: AppInfo = appInfoSchema.parse({
  name: "Badminton Social Network",
  tagline: "A social network only for badminton players.",
  defaultLevel: "beginner",
});
