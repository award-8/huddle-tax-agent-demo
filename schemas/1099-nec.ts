import { z } from "zod";
import { ConfidentString, ConfidentNumber } from "./common";

export const NEC1099Schema = z.object({
  payer_name: ConfidentString,
  payer_tin: ConfidentString,
  nonemployee_compensation: ConfidentNumber,
  federal_tax_withheld: ConfidentNumber,
  state: ConfidentString,
  state_income: ConfidentNumber,
  state_tax_withheld: ConfidentNumber,
});

export type NEC1099Extracted = z.infer<typeof NEC1099Schema>;
