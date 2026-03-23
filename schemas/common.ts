import { z } from "zod";

export const ConfidentString = z.object({
  value: z.string().nullable(),
  confidence: z.number().min(0).max(1),
});

export const ConfidentNumber = z.object({
  value: z.number().nullable(),
  confidence: z.number().min(0).max(1),
});
