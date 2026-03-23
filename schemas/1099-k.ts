import { z } from "zod";
import { ConfidentString, ConfidentNumber } from "./common";

export const K1099Schema = z.object({
  platform_name: ConfidentString,
  gross_amount: ConfidentNumber,
  number_of_transactions: ConfidentNumber,
  federal_tax_withheld: ConfidentNumber,
  state: ConfidentString,
  state_gross_amount: ConfidentNumber,
  state_tax_withheld: ConfidentNumber,
});

export type K1099Extracted = z.infer<typeof K1099Schema>;
