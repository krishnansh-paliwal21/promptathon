import crypto from 'crypto';
import type {
  EmailTone,
  RecipientRole,
  ValidatedDraftWriteInput,
} from '../config/validation.ts';
import { type AuthenticatedUser, loadFirebaseAppletConfig } from '../middleware/authMiddleware.ts';

export interface DraftRecord {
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

export class DraftStoreError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'DraftStoreError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface DraftsStore {
  listByOwner(user: AuthenticatedUser): Promise<DraftRecord[]>;
  getById(id: string, user: AuthenticatedUser): Promise<DraftRecord | null>;
  create(input: ValidatedDraftWriteInput, user: AuthenticatedUser): Promise<DraftRecord>;
  update(
    id: string,
    input: ValidatedDraftWriteInput,
    user: AuthenticatedUser
  ): Promise<DraftRecord>;
  delete(id: string, user: AuthenticatedUser): Promise<void>;
}

interface FirestoreValue {
  stringValue?: string;
  timestampValue?: string;
}

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}

function fromFirestoreDocument(doc: FirestoreDocument): DraftRecord | null {
  const fields = doc.fields;
  if (!fields) return null;

  const id = fields.id?.stringValue ?? doc.name?.split('/').pop() ?? '';
  const owner_id = fields.owner_id?.stringValue ?? '';
  const recipient_role = (fields.recipient_role?.stringValue ?? 'Professor') as RecipientRole;
  const purpose = fields.purpose?.stringValue ?? '';
  const tone = (fields.tone?.stringValue ?? 'Polite') as EmailTone;
  const key_points = fields.key_points?.stringValue ?? '';
  const subject = fields.subject?.stringValue ?? '';
  const body = fields.body?.stringValue ?? '';
  const updated_at = fields.updated_at?.timestampValue ?? new Date().toISOString();

  if (!id || !owner_id) return null;

  return {
    id,
    owner_id,
    recipient_role,
    purpose,
    tone,
    key_points,
    subject,
    body,
    updated_at,
  };
}

function toFirestoreFields(record: Omit<DraftRecord, 'updated_at'>): Record<string, FirestoreValue> {
  return {
    id: { stringValue: record.id },
    owner_id: { stringValue: record.owner_id },
    recipient_role: { stringValue: record.recipient_role },
    purpose: { stringValue: record.purpose },
    tone: { stringValue: record.tone },
    key_points: { stringValue: record.key_points },
    subject: { stringValue: record.subject },
    body: { stringValue: record.body },
  };
}

/**
 * Firestore REST repository that authenticates every call with the verified user's
 * own Firebase ID token, enforcing BOTH server-side ownership checks AND hardened
 * firestore.rules without requiring Admin IAM roles or service account keys.
 */
export class FirestoreRestDraftsStore implements DraftsStore {
  private getBaseUrl(): { documentsUrl: string; databasePath: string } {
    const config = loadFirebaseAppletConfig();
    const databaseId = config.firestoreDatabaseId || '(default)';
    const databasePath = `projects/${config.projectId}/databases/${databaseId}/documents`;
    const documentsUrl = `https://firestore.googleapis.com/v1/${databasePath}`;
    return { documentsUrl, databasePath };
  }

  private async request(
    url: string,
    token: string,
    init: RequestInit = {}
  ): Promise<Response> {
    return fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(init.headers ?? {}),
      },
    });
  }

  private async handleFailure(response: Response, context: string): Promise<never> {
    const status = response.status;
    let upstreamMessage = '';
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      upstreamMessage = errJson?.error?.message ?? '';
    } catch {
      // Ignore non-JSON body
    }

    if (status === 404) {
      throw new DraftStoreError('Draft not found.', 404, 'DRAFT_NOT_FOUND');
    }
    if (status === 403) {
      throw new DraftStoreError(
        'You do not have permission to access or modify this draft.',
        403,
        'FORBIDDEN'
      );
    }
    if (status === 401) {
      throw new DraftStoreError(
        'Your session expired. Please sign in again.',
        401,
        'UNAUTHORIZED'
      );
    }
    if (status === 429 || upstreamMessage.toLowerCase().includes('quota')) {
      throw new DraftStoreError(
        'Firestore quota exceeded. Please try again later.',
        429,
        'QUOTA_EXCEEDED'
      );
    }

    throw new DraftStoreError(
      `Failed to ${context}. Please try again.`,
      502,
      'FIRESTORE_ERROR'
    );
  }

  async listByOwner(user: AuthenticatedUser): Promise<DraftRecord[]> {
    const { documentsUrl } = this.getBaseUrl();
    const response = await this.request(`${documentsUrl}:runQuery`, user.token, {
      method: 'POST',
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'drafts' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'owner_id' },
              op: 'EQUAL',
              value: { stringValue: user.uid },
            },
          },
          limit: 100,
        },
      }),
    });

    if (!response.ok) {
      await this.handleFailure(response, 'load saved drafts');
    }

    const rows = (await response.json()) as Array<{ document?: FirestoreDocument }>;
    const drafts: DraftRecord[] = [];
    for (const row of rows) {
      if (!row.document) continue;
      const parsed = fromFirestoreDocument(row.document);
      if (parsed && parsed.owner_id === user.uid) {
        drafts.push(parsed);
      }
    }

    drafts.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    return drafts;
  }

  async getById(id: string, user: AuthenticatedUser): Promise<DraftRecord | null> {
    const { documentsUrl } = this.getBaseUrl();
    const response = await this.request(
      `${documentsUrl}/drafts/${encodeURIComponent(id)}`,
      user.token,
      { method: 'GET' }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      await this.handleFailure(response, 'retrieve draft');
    }

    const doc = (await response.json()) as FirestoreDocument;
    const parsed = fromFirestoreDocument(doc);
    if (!parsed) return null;

    if (parsed.owner_id !== user.uid) {
      throw new DraftStoreError(
        'You do not have permission to access this draft.',
        403,
        'FORBIDDEN'
      );
    }

    return parsed;
  }

  async create(input: ValidatedDraftWriteInput, user: AuthenticatedUser): Promise<DraftRecord> {
    const { documentsUrl, databasePath } = this.getBaseUrl();
    const id = `draft_${crypto.randomBytes(10).toString('hex')}`;
    const docName = `${databasePath}/drafts/${id}`;

    const recordWithoutTime = {
      id,
      owner_id: user.uid,
      recipient_role: input.recipient_role,
      purpose: input.purpose,
      tone: input.tone,
      key_points: input.key_points,
      subject: input.subject,
      body: input.body,
    };

    const response = await this.request(`${documentsUrl}:commit`, user.token, {
      method: 'POST',
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: docName,
              fields: toFirestoreFields(recordWithoutTime),
            },
            currentDocument: { exists: false },
            updateTransforms: [
              {
                fieldPath: 'updated_at',
                setToServerValue: 'REQUEST_TIME',
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      await this.handleFailure(response, 'save draft');
    }

    const commitResult = (await response.json()) as {
      commitTime?: string;
      writeResults?: Array<{ updateTime?: string }>;
    };

    const updated_at =
      commitResult.writeResults?.[0]?.updateTime ??
      commitResult.commitTime ??
      new Date().toISOString();

    return {
      ...recordWithoutTime,
      updated_at,
    };
  }

  async update(
    id: string,
    input: ValidatedDraftWriteInput,
    user: AuthenticatedUser
  ): Promise<DraftRecord> {
    const existing = await this.getById(id, user);
    if (!existing) {
      throw new DraftStoreError('Draft not found.', 404, 'DRAFT_NOT_FOUND');
    }
    if (existing.owner_id !== user.uid) {
      throw new DraftStoreError(
        'You do not have permission to edit this draft.',
        403,
        'FORBIDDEN'
      );
    }

    const { documentsUrl, databasePath } = this.getBaseUrl();
    const docName = `${databasePath}/drafts/${id}`;

    const updatedWithoutTime = {
      id: existing.id,
      owner_id: existing.owner_id,
      recipient_role: input.recipient_role,
      purpose: input.purpose,
      tone: input.tone,
      key_points: input.key_points,
      subject: input.subject,
      body: input.body,
    };

    const response = await this.request(`${documentsUrl}:commit`, user.token, {
      method: 'POST',
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: docName,
              fields: toFirestoreFields(updatedWithoutTime),
            },
            currentDocument: { exists: true },
            updateTransforms: [
              {
                fieldPath: 'updated_at',
                setToServerValue: 'REQUEST_TIME',
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      await this.handleFailure(response, 'update draft');
    }

    const commitResult = (await response.json()) as {
      commitTime?: string;
      writeResults?: Array<{ updateTime?: string }>;
    };

    const updated_at =
      commitResult.writeResults?.[0]?.updateTime ??
      commitResult.commitTime ??
      new Date().toISOString();

    return {
      ...updatedWithoutTime,
      updated_at,
    };
  }

  async delete(id: string, user: AuthenticatedUser): Promise<void> {
    const existing = await this.getById(id, user);
    if (!existing) {
      throw new DraftStoreError('Draft not found.', 404, 'DRAFT_NOT_FOUND');
    }
    if (existing.owner_id !== user.uid) {
      throw new DraftStoreError(
        'You do not have permission to delete this draft.',
        403,
        'FORBIDDEN'
      );
    }

    const { documentsUrl } = this.getBaseUrl();
    const response = await this.request(
      `${documentsUrl}/drafts/${encodeURIComponent(id)}`,
      user.token,
      { method: 'DELETE' }
    );

    if (!response.ok) {
      await this.handleFailure(response, 'delete draft');
    }
  }
}
