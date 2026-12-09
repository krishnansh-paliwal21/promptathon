import { GoogleGenAI, Type } from '@google/genai';
import { type ValidatedGenerateEmailInput, FIELD_LIMITS } from '../config/validation.ts';

export interface GeneratedDraft {
  subject: string;
  body: string;
}

export class GeminiServiceError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 502, code = 'GEMINI_ERROR') {
    super(message);
    this.name = 'GeminiServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export type EmailGeneratorFn = (
  input: ValidatedGenerateEmailInput,
  senderName?: string
) => Promise<GeneratedDraft>;

const SYSTEM_INSTRUCTION = [
  'You are an academic and campus communication writing assistant for university students and club coordinators.',
  'Generate an editable email draft containing an appropriate subject line and a clear, well-structured email body.',
  'Rules you must strictly follow:',
  '1. Match the requested tone and address the specified recipient role with appropriate university etiquette.',
  '2. Incorporate any user-provided key points naturally and concisely.',
  '3. NEVER invent personal facts, dates, deadlines, course codes, student IDs, medical reasons, or commitments that the user did not provide. Use clear bracketed placeholders such as [Professor Last Name], [Course Code], or [Your Name] when details are missing.',
  '4. Keep the email concise, polite, and easy to scan.',
  '5. Return valid JSON matching the exact schema with string fields "subject" (under 150 characters) and "body" (complete editable email text with greeting and sign-off).',
  '6. Never claim that an email has been sent; you only produce an editable draft.',
].join('\n');

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiServiceError(
      'The AI email generation service is not configured yet. Please ensure GEMINI_API_KEY is set on the server.',
      503,
      'GEMINI_API_KEY_MISSING'
    );
  }

  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedKey = apiKey;
  }

  return cachedClient;
}

function buildUserPrompt(input: ValidatedGenerateEmailInput, senderName?: string): string {
  const lines = [
    `Recipient Role: ${input.recipientRole}`,
    `Preferred Tone: ${input.tone}`,
    `Purpose of Email: ${input.purpose}`,
  ];

  if (input.keyPoints) {
    lines.push(`Additional Key Points to Include:\n${input.keyPoints}`);
  } else {
    lines.push('Additional Key Points to Include: None provided.');
  }

  if (senderName && senderName.trim()) {
    lines.push(`Sender Name (for sign-off): ${senderName.trim()}`);
  }

  lines.push(
    'Produce a polished, editable email draft following all instructions without inventing facts.'
  );

  return lines.join('\n\n');
}

function isRetryableError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('unavailable') ||
    msg.includes('timeout') ||
    msg.includes('econnreset')
  );
}

function mapGeminiError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;

  const rawMsg = err instanceof Error ? err.message : '';
  const lower = rawMsg.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return new GeminiServiceError(
      'Unable to authenticate with the Gemini API. Please check the server GEMINI_API_KEY configuration in Settings > Secrets.',
      502,
      'GEMINI_AUTH_ERROR'
    );
  }

  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return new GeminiServiceError(
      'The AI generation service is temporarily rate-limited. Please wait a moment and try again.',
      429,
      'GEMINI_QUOTA_EXCEEDED'
    );
  }

  return new GeminiServiceError(
    'Failed to generate an email draft from the AI service. Please try again shortly.',
    502,
    'GEMINI_UPSTREAM_ERROR'
  );
}

export async function generateEmailWithGemini(
  input: ValidatedGenerateEmailInput,
  senderName?: string
): Promise<GeneratedDraft> {
  const ai = getGeminiClient();
  const prompt = buildUserPrompt(input, senderName);

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: {
                type: Type.STRING,
                description: 'Concise, clear email subject line.',
              },
              body: {
                type: Type.STRING,
                description: 'Complete editable email body including greeting and sign-off.',
              },
            },
            required: ['subject', 'body'],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new GeminiServiceError(
          'The AI service returned an empty response. Please try again.',
          502,
          'GEMINI_EMPTY_RESPONSE'
        );
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        throw new GeminiServiceError(
          'The AI service returned an unreadable draft format. Please try again.',
          502,
          'GEMINI_INVALID_JSON'
        );
      }

      const candidate = parsed as Record<string, unknown>;
      const subject = typeof candidate.subject === 'string' ? candidate.subject.trim() : '';
      const body = typeof candidate.body === 'string' ? candidate.body.trim() : '';

      if (!subject || !body) {
        throw new GeminiServiceError(
          'The AI service did not return both a subject and a body. Please try again.',
          502,
          'GEMINI_INCOMPLETE_DRAFT'
        );
      }

      return {
        subject: subject.slice(0, FIELD_LIMITS.subjectMax),
        body: body.slice(0, FIELD_LIMITS.bodyMax),
      };
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isRetryableError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 450 * attempt));
        continue;
      }
      throw mapGeminiError(err);
    }
  }

  throw mapGeminiError(lastError);
}
