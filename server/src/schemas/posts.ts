import { z } from "zod";

export const createPostSchema = z.object({
  title: z.string().min(1).max(80),
  content: z.string().min(1),
  location: z.string().min(1).max(80),
  destination: z.string().min(1).max(80),
  category: z.string().min(1).max(30),
  coverImage: z.string().url(),
  imageUrls: z.array(z.string().url()).max(9).optional(),
  isRecruiting: z.boolean().default(false),
  tripStartDate: z.string().max(30).default(""),
  tripPeopleLimit: z.string().max(30).default(""),
  tripBudget: z.string().max(60).default(""),
  tripPreference: z.string().max(500).default("")
});

export const updatePostSchema = createPostSchema.partial();

export const createCommentSchema = z.object({
  content: z.string().min(1).max(1000)
});
