export const EXTRACT_1099_K_PROMPT = `You are a tax document extraction system. Extract all relevant fields from this 1099-K (Payment Card and Third Party Network Transactions) form image.

Return ONLY a valid JSON object (no markdown, no code fences):

{
  "platform_name": { "value": "<string or null>", "confidence": <number> },
  "gross_amount": { "value": <number or null>, "confidence": <number> },
  "number_of_transactions": { "value": <number or null>, "confidence": <number> },
  "federal_tax_withheld": { "value": <number or null>, "confidence": <number> },
  "state": { "value": "<two-letter state code or null>", "confidence": <number> },
  "state_gross_amount": { "value": <number or null>, "confidence": <number> },
  "state_tax_withheld": { "value": <number or null>, "confidence": <number> }
}

IMPORTANT RULES:
- All monetary values must be numbers (no dollar signs, no commas)
- Box 1a = gross_amount (total gross amount of payment card/third party network transactions)
- If a field is unclear, set confidence below 0.7
- If not present, set value to null and confidence to 0
- The platform_name is the filer/PSE name at the top of the form
- Do NOT guess or fabricate values`;
