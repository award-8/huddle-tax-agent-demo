import { getClaudeClient } from "./claude";
import { CLASSIFY_PROMPT } from "@/prompts/classify";
import { EXTRACT_W2_PROMPT } from "@/prompts/extract-w2";
import { EXTRACT_1099_NEC_PROMPT } from "@/prompts/extract-1099-nec";
import { EXTRACT_1099_K_PROMPT } from "@/prompts/extract-1099-k";
import { EXTRACT_1098_T_PROMPT } from "@/prompts/extract-1098-t";
import { W2Schema } from "@/schemas/w2";
import { NEC1099Schema } from "@/schemas/1099-nec";
import { K1099Schema } from "@/schemas/1099-k";
import { T1098Schema } from "@/schemas/1098-t";
import type { FormType, ExtractedData } from "@/types";
import { z } from "zod";

const EXTRACTION_PROMPTS: Record<string, string> = {
  "W-2": EXTRACT_W2_PROMPT,
  "1099-NEC": EXTRACT_1099_NEC_PROMPT,
  "1099-K": EXTRACT_1099_K_PROMPT,
  "1098-T": EXTRACT_1098_T_PROMPT,
};

const EXTRACTION_SCHEMAS: Record<string, z.ZodType> = {
  "W-2": W2Schema,
  "1099-NEC": NEC1099Schema,
  "1099-K": K1099Schema,
  "1098-T": T1098Schema,
};

function parseJsonFromResponse(text: string): unknown {
  // Try to extract JSON from the response, handling possible markdown fences
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : text.trim();
  return JSON.parse(jsonStr);
}

export async function classifyDocument(
  imageBase64: string,
  mimeType: string
): Promise<{ formType: FormType; confidence: number; reasoning: string }> {
  const client = getClaudeClient();

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 500,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: mimeType as "image/png" | "image/jpeg" | "image/gif" | "image/webp",
              data: imageBase64,
            },
          },
          { type: "text", text: CLASSIFY_PROMPT },
        ],
      },
    ],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";
  const result = parseJsonFromResponse(text) as {
    form_type: FormType;
    confidence: number;
    reasoning: string;
  };

  return {
    formType: result.form_type,
    confidence: result.confidence,
    reasoning: result.reasoning,
  };
}

export async function extractDocument(
  imageBase64: string,
  mimeType: string,
  formType: FormType
): Promise<{ data: ExtractedData; flaggedFields: string[] }> {
  const prompt = EXTRACTION_PROMPTS[formType];
  const schema = EXTRACTION_SCHEMAS[formType];

  if (!prompt || !schema) {
    throw new Error(`Unsupported form type for extraction: ${formType}`);
  }

  const client = getClaudeClient();

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2000,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: mimeType as "image/png" | "image/jpeg" | "image/gif" | "image/webp",
              data: imageBase64,
            },
          },
          { type: "text", text: prompt },
        ],
      },
    ],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";
  const rawData = parseJsonFromResponse(text);

  // Validate against schema
  const parsed = schema.parse(rawData);

  // Identify flagged fields (low confidence or null values for important fields)
  const flaggedFields: string[] = [];
  for (const [key, field] of Object.entries(parsed as Record<string, { value: unknown; confidence: number }>)) {
    if (field.confidence < 0.7 || field.value === null) {
      flaggedFields.push(key);
    }
  }

  return { data: parsed as ExtractedData, flaggedFields };
}
