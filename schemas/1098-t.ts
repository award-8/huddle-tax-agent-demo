import { z } from "zod";
import { ConfidentString, ConfidentNumber } from "./common";

export const T1098Schema = z.object({
  institution_name: ConfidentString,
  amounts_billed: ConfidentNumber,
  scholarships_grants: ConfidentNumber,
  adjustments_prior_year: ConfidentNumber,
  student_name: ConfidentString,
});

export type T1098Extracted = z.infer<typeof T1098Schema>;
