import { z } from "zod";
import { ConfidentString, ConfidentNumber } from "./common";

export const W2Schema = z.object({
  employer_name: ConfidentString,
  employer_ein: ConfidentString,
  employee_name: ConfidentString,
  employee_ssn_last4: ConfidentString,
  wages_tips_compensation: ConfidentNumber,
  federal_tax_withheld: ConfidentNumber,
  social_security_wages: ConfidentNumber,
  social_security_tax_withheld: ConfidentNumber,
  medicare_wages: ConfidentNumber,
  medicare_tax_withheld: ConfidentNumber,
  state: ConfidentString,
  state_wages: ConfidentNumber,
  state_tax_withheld: ConfidentNumber,
});

export type W2Extracted = z.infer<typeof W2Schema>;
