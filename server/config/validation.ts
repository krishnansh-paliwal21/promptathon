export const RECIPIENT_ROLES = [
  'Professor',
  'HOD',
  'College Administration',
  'Club Coordinator',
  'Classmate',
  'Other',
] as const;

export const EMAIL_TONES = [
  'Formal',
  'Polite',
  'Professional',
  'Friendly',
  'Persuasive',
] as const;

export type RecipientRole = (typeof RECIPIENT_ROLES)[number];
export type EmailTone = (typeof EMAIL_TONES)[number];

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const FIELD_LIMITS = {
  idMax: 128,
  ownerIdMax: 128,
  recipientRoleMax: 60,
  purposeMin: 1,
  purposeMax: 1500,
  toneMax: 30,
  keyPointsMax: 2000,
  subjectMin: 1,
  subjectMax: 200,
  bodyMin: 1,
  bodyMax: 10000,
} as const;

export const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export interface ValidatedGenerateEmailInput {
  recipientRole: RecipientRole;
  purpose: string;
  tone: EmailTone;
  keyPoints: string;
}

export interface ValidatedDraftWriteInput {
  recipient_role: RecipientRole;
  purpose: string;
  tone: EmailTone;
  key_points: string;
  subject: string;
  body: string;
}

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export function isValidDocumentId(id: unknown): id is string {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= FIELD_LIMITS.idMax &&
    VALID_ID_PATTERN.test(id)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateGenerateEmailInput(
  payload: unknown
): ValidationResult<ValidatedGenerateEmailInput> {
  if (!isRecord(payload)) {
    return {
      ok: false,
      error: 'Request body must be a valid JSON object.',
    };
  }

  const fieldErrors: Record<string, string> = {};

  const rawRole = payload.recipientRole;
  if (typeof rawRole !== 'string' || !rawRole.trim()) {
    fieldErrors.recipientRole = 'recipientRole is required and must be a non-empty string.';
  } else if (!RECIPIENT_ROLES.includes(rawRole.trim() as RecipientRole)) {
    fieldErrors.recipientRole = `recipientRole must be one of: ${RECIPIENT_ROLES.join(', ')}.`;
  }

  const rawPurpose = payload.purpose;
  if (typeof rawPurpose !== 'string' || !rawPurpose.trim()) {
    fieldErrors.purpose = 'purpose is required and must not be blank.';
  } else if (rawPurpose.trim().length > FIELD_LIMITS.purposeMax) {
    fieldErrors.purpose = `purpose must be at most ${FIELD_LIMITS.purposeMax} characters.`;
  }

  const rawTone = payload.tone;
  if (typeof rawTone !== 'string' || !rawTone.trim()) {
    fieldErrors.tone = 'tone is required and must be a non-empty string.';
  } else if (!EMAIL_TONES.includes(rawTone.trim() as EmailTone)) {
    fieldErrors.tone = `tone must be one of: ${EMAIL_TONES.join(', ')}.`;
  }

  const rawKeyPoints = payload.keyPoints;
  let normalizedKeyPoints = '';
  if (rawKeyPoints !== undefined && rawKeyPoints !== null) {
    if (typeof rawKeyPoints !== 'string') {
      fieldErrors.keyPoints = 'keyPoints must be a string when provided.';
    } else if (rawKeyPoints.trim().length > FIELD_LIMITS.keyPointsMax) {
      fieldErrors.keyPoints = `keyPoints must be at most ${FIELD_LIMITS.keyPointsMax} characters.`;
    } else {
      normalizedKeyPoints = rawKeyPoints.trim();
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMessage = Object.values(fieldErrors)[0];
    return {
      ok: false,
      error: firstMessage,
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      recipientRole: (rawRole as string).trim() as RecipientRole,
      purpose: (rawPurpose as string).trim(),
      tone: (rawTone as string).trim() as EmailTone,
      keyPoints: normalizedKeyPoints,
    },
  };
}

export function validateDraftWriteInput(
  payload: unknown
): ValidationResult<ValidatedDraftWriteInput> {
  if (!isRecord(payload)) {
    return {
      ok: false,
      error: 'Request body must be a valid JSON object.',
    };
  }

  const fieldErrors: Record<string, string> = {};

  // Accept canonical snake_case (per Firestore schema) and camelCase aliases cleanly
  const rawRole = payload.recipient_role ?? payload.recipientRole;
  const rawPurpose = payload.purpose;
  const rawTone = payload.tone;
  const rawKeyPoints = payload.key_points ?? payload.keyPoints ?? '';
  const rawSubject = payload.subject;
  const rawBody = payload.body;

  if (typeof rawRole !== 'string' || !RECIPIENT_ROLES.includes(rawRole.trim() as RecipientRole)) {
    fieldErrors.recipient_role = `recipient_role must be one of: ${RECIPIENT_ROLES.join(', ')}.`;
  }

  if (typeof rawPurpose !== 'string' || !rawPurpose.trim()) {
    fieldErrors.purpose = 'purpose is required and must not be blank.';
  } else if (rawPurpose.trim().length > FIELD_LIMITS.purposeMax) {
    fieldErrors.purpose = `purpose must be at most ${FIELD_LIMITS.purposeMax} characters.`;
  }

  if (typeof rawTone !== 'string' || !EMAIL_TONES.includes(rawTone.trim() as EmailTone)) {
    fieldErrors.tone = `tone must be one of: ${EMAIL_TONES.join(', ')}.`;
  }

  if (typeof rawKeyPoints !== 'string') {
    fieldErrors.key_points = 'key_points must be a string.';
  } else if (rawKeyPoints.trim().length > FIELD_LIMITS.keyPointsMax) {
    fieldErrors.key_points = `key_points must be at most ${FIELD_LIMITS.keyPointsMax} characters.`;
  }

  if (typeof rawSubject !== 'string' || !rawSubject.trim()) {
    fieldErrors.subject = 'subject is required and must not be blank.';
  } else if (rawSubject.trim().length > FIELD_LIMITS.subjectMax) {
    fieldErrors.subject = `subject must be at most ${FIELD_LIMITS.subjectMax} characters.`;
  }

  if (typeof rawBody !== 'string' || !rawBody.trim()) {
    fieldErrors.body = 'body is required and must not be blank.';
  } else if (rawBody.trim().length > FIELD_LIMITS.bodyMax) {
    fieldErrors.body = `body must be at most ${FIELD_LIMITS.bodyMax} characters.`;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      recipient_role: (rawRole as string).trim() as RecipientRole,
      purpose: (rawPurpose as string).trim(),
      tone: (rawTone as string).trim() as EmailTone,
      key_points: (rawKeyPoints as string).trim(),
      subject: (rawSubject as string).trim(),
      body: (rawBody as string).trim(),
    },
  };
}
