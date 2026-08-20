import { z } from "zod";

export const upsertDraftSchema = z.object({
  id: z.string().optional(),
  title: z.string().max(80).default(""),
  content: z.string().default(""),
  location: z.string().max(80).default(""),
  destination: z.string().max(80).default(""),
  category: z.string().max(30).default("城市漫步"),
  coverImage: z.string().url().or(z.literal("")).default(""),
  isRecruiting: z.boolean().default(false),
  tripStartDate: z.string().max(30).default(""),
  tripPeopleLimit: z.string().max(30).default(""),
  tripBudget: z.string().max(60).default(""),
  tripPreference: z.string().max(500).default("")
});
