import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApiApp } from '../server/app';
import type { AuthenticatedUser } from '../server/middleware/authMiddleware';
import {
  DraftStoreError,
  type DraftRecord,
  type DraftsStore,
} from '../server/services/firestoreDraftsStore';
import { GeminiServiceError } from '../server/services/geminiService';
import type { ValidatedDraftWriteInput } from '../server/config/validation';

class InMemoryDraftsStore implements DraftsStore {
  private items = new Map<string, DraftRecord>();
  private seq = 1;

  async listByOwner(user: AuthenticatedUser): Promise<DraftRecord[]> {
    return Array.from(this.items.values()).filter((d) => d.owner_id === user.uid);
  }

  async getById(id: string, user: AuthenticatedUser): Promise<DraftRecord | null> {
    const found = this.items.get(id);
    if (!found) return null;
    if (found.owner_id !== user.uid) {
      throw new DraftStoreError('You do not have permission to access this draft.', 403, 'FORBIDDEN');
    }
    return found;
  }

  async create(input: ValidatedDraftWriteInput, user: AuthenticatedUser): Promise<DraftRecord> {
    const id = `draft_test_${this.seq++}`;
    const record: DraftRecord = {
      id,
      owner_id: user.uid,
      ...input,
      updated_at: new Date().toISOString(),
    };
    this.items.set(id, record);
    return record;
  }

  async update(
    id: string,
    input: ValidatedDraftWriteInput,
    user: AuthenticatedUser
  ): Promise<DraftRecord> {
    const existing = this.items.get(id);
    if (!existing) {
      throw new DraftStoreError('Draft not found.', 404, 'DRAFT_NOT_FOUND');
    }
    if (existing.owner_id !== user.uid) {
      throw new DraftStoreError('You do not have permission to edit this draft.', 403, 'FORBIDDEN');
    }
    const updated: DraftRecord = {
      ...existing,
      ...input,
      updated_at: new Date().toISOString(),
    };
    this.items.set(id, updated);
    return updated;
  }

  async delete(id: string, user: AuthenticatedUser): Promise<void> {
    const existing = this.items.get(id);
    if (!existing) {
      throw new DraftStoreError('Draft not found.', 404, 'DRAFT_NOT_FOUND');
    }
    if (existing.owner_id !== user.uid) {
      throw new DraftStoreError('You do not have permission to delete this draft.', 403, 'FORBIDDEN');
    }
    this.items.delete(id);
  }
}

const TEST_USERS: Record<string, AuthenticatedUser> = {
  'token-alice': {
    uid: 'user_alice',
    email: 'alice@university.edu',
    emailVerified: true,
    name: 'Alice Chen',
    token: 'token-alice',
  },
  'token-bob': {
    uid: 'user_bob',
    email: 'bob@university.edu',
    emailVerified: true,
    name: 'Bob Kumar',
    token: 'token-bob',
  },
  'token-unverified': {
    uid: 'user_unverified',
    email: 'unverified@university.edu',
    emailVerified: false,
    name: 'New Student',
    token: 'token-unverified',
  },
};

async function testTokenVerifier(token: string): Promise<AuthenticatedUser> {
  const user = TEST_USERS[token];
  if (!user) {
    throw new Error('Invalid token');
  }
  return user;
}

describe('Smart Email Writing Assistant Backend API', () => {
  describe('POST /api/generate-email', () => {
    it('generates a valid JSON email draft for valid inputs', async () => {
      const mockGenerator = vi.fn().mockResolvedValue({
        subject: 'Request for Assignment Extension',
        body: 'Dear Professor,\n\nI am writing to politely request an extension for the upcoming assignment.\n\nWarm regards,\nAlice Chen',
      });

      const app = createApiApp({
        emailGenerator: mockGenerator,
        tokenVerifier: testTokenVerifier,
        draftsStore: new InMemoryDraftsStore(),
        disableRateLimit: true,
      });

      const res = await request(app)
        .post('/api/generate-email')
        .set('Authorization', 'Bearer token-alice')
        .send({
          recipientRole: 'Professor',
          purpose: 'Request an extension for an assignment',
          tone: 'Polite',
          keyPoints: 'I need additional time to complete the assignment.',
        });

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/application\/json/);
      expect(res.body).toEqual({
        success: true,
        draft: {
          subject: 'Request for Assignment Extension',
          body: expect.stringContaining('Dear Professor'),
        },
      });
      expect(mockGenerator).toHaveBeenCalledTimes(1);
    });

    it('rejects an empty purpose without calling Gemini', async () => {
      const mockGenerator = vi.fn();
      const app = createApiApp({
        emailGenerator: mockGenerator,
        tokenVerifier: testTokenVerifier,
        draftsStore: new InMemoryDraftsStore(),
        disableRateLimit: true,
      });

      const res = await request(app)
        .post('/api/generate-email')
        .set('Authorization', 'Bearer token-alice')
        .send({
          recipientRole: 'Professor',
          purpose: '   ',
          tone: 'Polite',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toMatch(/purpose/i);
      expect(mockGenerator).not.toHaveBeenCalled();
    });

    it('rejects missing recipientRole without calling Gemini', async () => {
      const mockGenerator = vi.fn();
      const app = createApiApp({
        emailGenerator: mockGenerator,
        tokenVerifier: testTokenVerifier,
        draftsStore: new InMemoryDraftsStore(),
        disableRateLimit: true,
      });

      const res = await request(app)
        .post('/api/generate-email')
        .set('Authorization', 'Bearer token-alice')
        .send({
          purpose: 'Request an extension for an assignment',
          tone: 'Polite',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toMatch(/recipientRole/i);
      expect(mockGenerator).not.toHaveBeenCalled();
    });

    it('rejects missing tone without calling Gemini', async () => {
      const mockGenerator = vi.fn();
      const app = createApiApp({
        emailGenerator: mockGenerator,
        tokenVerifier: testTokenVerifier,
        draftsStore: new InMemoryDraftsStore(),
        disableRateLimit: true,
      });

      const res = await request(app)
        .post('/api/generate-email')
        .set('Authorization', 'Bearer token-alice')
        .send({
          recipientRole: 'Professor',
          purpose: 'Request an extension for an assignment',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toMatch(/tone/i);
      expect(mockGenerator).not.toHaveBeenCalled();
    });

    it('handles Gemini API failures gracefully without leaking stack traces', async () => {
      const mockGenerator = vi
        .fn()
        .mockRejectedValue(
          new GeminiServiceError(
            'Failed to generate an email draft from the AI service. Please try again shortly.',
            502,
            'GEMINI_UPSTREAM_ERROR'
          )
        );

      const app = createApiApp({
        emailGenerator: mockGenerator,
        tokenVerifier: testTokenVerifier,
        draftsStore: new InMemoryDraftsStore(),
        disableRateLimit: true,
      });

      const res = await request(app)
        .post('/api/generate-email')
        .set('Authorization', 'Bearer token-alice')
        .send({
          recipientRole: 'Professor',
          purpose: 'Request an extension for an assignment',
          tone: 'Polite',
        });

      expect(res.status).toBe(502);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('GEMINI_UPSTREAM_ERROR');
      expect(res.body.stack).toBeUndefined();
    });

    it('rejects unauthenticated generation requests with 401', async () => {
      const app = createApiApp({
        tokenVerifier: testTokenVerifier,
        draftsStore: new InMemoryDraftsStore(),
        disableRateLimit: true,
      });

      const res = await request(app).post('/api/generate-email').send({
        recipientRole: 'Professor',
        purpose: 'Request office hours',
        tone: 'Polite',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Protected Drafts CRUD & Ownership Enforcement', () => {
    it('supports creating, listing, retrieving, editing, and deleting drafts for the owner', async () => {
      const store = new InMemoryDraftsStore();
      const app = createApiApp({
        tokenVerifier: testTokenVerifier,
        draftsStore: store,
        disableRateLimit: true,
      });

      // Create
      const createRes = await request(app)
        .post('/api/drafts')
        .set('Authorization', 'Bearer token-alice')
        .send({
          recipient_role: 'Professor',
          purpose: 'Request a 48-hour extension on CS 304 Lab Report',
          tone: 'Polite',
          key_points: 'Attending inter-collegiate hackathon',
          subject: '[CS 304] Extension Request for Lab Report',
          body: 'Dear Professor, I kindly request a 48-hour extension.',
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.success).toBe(true);
      expect(createRes.body.draft.owner_id).toBe('user_alice');
      const draftId = createRes.body.draft.id as string;

      // List
      const listRes = await request(app)
        .get('/api/drafts')
        .set('Authorization', 'Bearer token-alice');
      expect(listRes.status).toBe(200);
      expect(listRes.body.drafts).toHaveLength(1);
      expect(listRes.body.drafts[0].id).toBe(draftId);

      // Get single
      const getRes = await request(app)
        .get(`/api/drafts/${draftId}`)
        .set('Authorization', 'Bearer token-alice');
      expect(getRes.status).toBe(200);
      expect(getRes.body.draft.subject).toBe('[CS 304] Extension Request for Lab Report');

      // Update
      const updateRes = await request(app)
        .put(`/api/drafts/${draftId}`)
        .set('Authorization', 'Bearer token-alice')
        .send({
          recipient_role: 'Professor',
          purpose: 'Request a 48-hour extension on CS 304 Lab Report',
          tone: 'Formal',
          key_points: 'Code already submitted on Git',
          subject: '[CS 304] Formal Request for Lab Report Extension',
          body: 'Respected Professor, I formally request an extension until Sunday.',
        });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.draft.tone).toBe('Formal');
      expect(updateRes.body.draft.subject).toBe('[CS 304] Formal Request for Lab Report Extension');

      // Delete
      const deleteRes = await request(app)
        .delete(`/api/drafts/${draftId}`)
        .set('Authorization', 'Bearer token-alice');
      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.deletedId).toBe(draftId);

      // Confirm deleted
      const afterDeleteRes = await request(app)
        .get(`/api/drafts/${draftId}`)
        .set('Authorization', 'Bearer token-alice');
      expect(afterDeleteRes.status).toBe(404);
    });

    it('prevents another authenticated user from reading, editing, or deleting someone else’s draft', async () => {
      const store = new InMemoryDraftsStore();
      const app = createApiApp({
        tokenVerifier: testTokenVerifier,
        draftsStore: store,
        disableRateLimit: true,
      });

      const createRes = await request(app)
        .post('/api/drafts')
        .set('Authorization', 'Bearer token-alice')
        .send({
          recipient_role: 'HOD',
          purpose: 'Request lab budget endorsement',
          tone: 'Formal',
          key_points: 'Robotics club parts list',
          subject: 'Department Request: Robotics Lab Equipment',
          body: 'Dear Dr. Nair, I am writing regarding the robotics workshop equipment.',
        });

      const aliceDraftId = createRes.body.draft.id as string;

      // Bob's list must not include Alice's draft
      const bobList = await request(app)
        .get('/api/drafts')
        .set('Authorization', 'Bearer token-bob');
      expect(bobList.status).toBe(200);
      expect(bobList.body.drafts).toHaveLength(0);

      // Bob cannot read Alice's draft directly
      const bobGet = await request(app)
        .get(`/api/drafts/${aliceDraftId}`)
        .set('Authorization', 'Bearer token-bob');
      expect(bobGet.status).toBe(403);

      // Bob cannot edit Alice's draft
      const bobUpdate = await request(app)
        .put(`/api/drafts/${aliceDraftId}`)
        .set('Authorization', 'Bearer token-bob')
        .send({
          recipient_role: 'HOD',
          purpose: 'Tampered purpose',
          tone: 'Formal',
          key_points: '',
          subject: 'Tampered Subject',
          body: 'Tampered body',
        });
      expect(bobUpdate.status).toBe(403);

      // Bob cannot delete Alice's draft
      const bobDelete = await request(app)
        .delete(`/api/drafts/${aliceDraftId}`)
        .set('Authorization', 'Bearer token-bob');
      expect(bobDelete.status).toBe(403);

      // Verify Alice's draft is still intact
      const aliceStillHasIt = await request(app)
        .get(`/api/drafts/${aliceDraftId}`)
        .set('Authorization', 'Bearer token-alice');
      expect(aliceStillHasIt.status).toBe(200);
      expect(aliceStillHasIt.body.draft.subject).toBe('Department Request: Robotics Lab Equipment');
    });

    it('rejects unauthenticated access and unverified email writes', async () => {
      const app = createApiApp({
        tokenVerifier: testTokenVerifier,
        draftsStore: new InMemoryDraftsStore(),
        disableRateLimit: true,
      });

      const unauthList = await request(app).get('/api/drafts');
      expect(unauthList.status).toBe(401);

      const unverifiedCreate = await request(app)
        .post('/api/drafts')
        .set('Authorization', 'Bearer token-unverified')
        .send({
          recipient_role: 'Classmate',
          purpose: 'Sync on slides',
          tone: 'Friendly',
          key_points: '',
          subject: 'Quick sync',
          body: 'Hey, let us review the slides.',
        });
      expect(unverifiedCreate.status).toBe(403);
      expect(unverifiedCreate.body.code).toBe('EMAIL_NOT_VERIFIED');
    });
  });

  describe('CORS Security Policy', () => {
    it('blocks disallowed origins and permits configured origins', async () => {
      const app = createApiApp({
        tokenVerifier: testTokenVerifier,
        draftsStore: new InMemoryDraftsStore(),
        disableRateLimit: true,
        allowedOrigins: ['https://trusted-campus-app.example.com'],
      });

      const allowedRes = await request(app)
        .get('/api/health')
        .set('Origin', 'https://trusted-campus-app.example.com');
      expect(allowedRes.status).toBe(200);
      expect(allowedRes.headers['access-control-allow-origin']).toBe(
        'https://trusted-campus-app.example.com'
      );

      const blockedRes = await request(app)
        .get('/api/health')
        .set('Origin', 'https://evil-site.example.net');
      expect(blockedRes.status).toBe(403);
      expect(blockedRes.body.success).toBe(false);
    });
  });
});
