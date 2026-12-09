import { auth } from '../firebase';
import { ComposeInput, EmailDraft, EmailTone, RecipientRole } from '../types/email';

export interface ApiDraftRecord {
  id: string;
  owner_id: string;
  recipient_role: RecipientRole;
  purpose: string;
  tone: EmailTone;
  key_points: string;
  subject: string;
  body: string;
  updated_at: string;
}

export class ApiClientError extends Error {
  status: number;
  code?: string;
  fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code?: string,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

function mapApiRecordToDraft(record: ApiDraftRecord): EmailDraft {
  return {
    id: record.id,
    ownerId: record.owner_id,
    recipientRole: record.recipient_role,
    purpose: record.purpose,
    tone: record.tone,
    keyPoints: record.key_points,
    subject: record.subject,
    body: record.body,
    updatedAt: record.updated_at,
    isSaved: true,
  };
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new ApiClientError('Please sign in to continue.', 401, 'UNAUTHORIZED');
  }

  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  let payload: Record<string, unknown> = {};

  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    // Handle unexpected non-JSON error body gracefully
  }

  if (!response.ok || payload.success === false) {
    const message =
      typeof payload.error === 'string' && payload.error.trim()
        ? payload.error
        : 'Request failed. Please try again.';
    const code = typeof payload.code === 'string' ? payload.code : undefined;
    const fieldErrors =
      typeof payload.fieldErrors === 'object' && payload.fieldErrors !== null
        ? (payload.fieldErrors as Record<string, string>)
        : undefined;
    throw new ApiClientError(message, response.status, code, fieldErrors);
  }

  return payload as T;
}

export async function generateEmailApi(
  input: ComposeInput
): Promise<{ subject: string; body: string }> {
  const headers = await getAuthHeaders();
  const data = await requestJson<{
    success: true;
    draft: { subject: string; body: string };
  }>('/api/generate-email', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      recipientRole: input.recipientRole,
      purpose: input.purpose,
      tone: input.tone,
      keyPoints: input.keyPoints,
    }),
  });

  return data.draft;
}

export async function listDraftsApi(): Promise<EmailDraft[]> {
  const headers = await getAuthHeaders();
  const data = await requestJson<{
    success: true;
    drafts: ApiDraftRecord[];
  }>('/api/drafts', {
    method: 'GET',
    headers,
  });

  return data.drafts.map(mapApiRecordToDraft);
}

export async function getDraftApi(id: string): Promise<EmailDraft> {
  const headers = await getAuthHeaders();
  const data = await requestJson<{
    success: true;
    draft: ApiDraftRecord;
  }>(`/api/drafts/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers,
  });

  return mapApiRecordToDraft(data.draft);
}

export async function createDraftApi(draft: {
  recipientRole: RecipientRole;
  purpose: string;
  tone: EmailTone;
  keyPoints: string;
  subject: string;
  body: string;
}): Promise<EmailDraft> {
  const headers = await getAuthHeaders();
  const data = await requestJson<{
    success: true;
    draft: ApiDraftRecord;
  }>('/api/drafts', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      recipient_role: draft.recipientRole,
      purpose: draft.purpose,
      tone: draft.tone,
      key_points: draft.keyPoints,
      subject: draft.subject,
      body: draft.body,
    }),
  });

  return mapApiRecordToDraft(data.draft);
}

export async function updateDraftApi(
  id: string,
  draft: {
    recipientRole: RecipientRole;
    purpose: string;
    tone: EmailTone;
    keyPoints: string;
    subject: string;
    body: string;
  }
): Promise<EmailDraft> {
  const headers = await getAuthHeaders();
  const data = await requestJson<{
    success: true;
    draft: ApiDraftRecord;
  }>(`/api/drafts/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      recipient_role: draft.recipientRole,
      purpose: draft.purpose,
      tone: draft.tone,
      key_points: draft.keyPoints,
      subject: draft.subject,
      body: draft.body,
    }),
  });

  return mapApiRecordToDraft(data.draft);
}

export async function deleteDraftApi(id: string): Promise<void> {
  const headers = await getAuthHeaders();
  await requestJson<{ success: true; deletedId: string }>(
    `/api/drafts/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers,
    }
  );
}
