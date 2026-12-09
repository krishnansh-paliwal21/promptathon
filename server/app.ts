import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import {
  isValidDocumentId,
  validateDraftWriteInput,
  validateGenerateEmailInput,
} from './config/validation.ts';
import {
  createAuthMiddleware,
  requireVerifiedEmail,
  type TokenVerifierFn,
  verifyFirebaseIdToken,
} from './middleware/authMiddleware.ts';
import {
  DraftStoreError,
  type DraftsStore,
  FirestoreRestDraftsStore,
} from './services/firestoreDraftsStore.ts';
import {
  type EmailGeneratorFn,
  GeminiServiceError,
  generateEmailWithGemini,
} from './services/geminiService.ts';

export interface CreateAppOptions {
  emailGenerator?: EmailGeneratorFn;
  tokenVerifier?: TokenVerifierFn;
  draftsStore?: DraftsStore;
  disableRateLimit?: boolean;
  allowedOrigins?: string[];
}

function resolveAllowedOrigins(explicitOrigins?: string[]): Set<string> {
  const origins = new Set<string>();

  if (explicitOrigins) {
    for (const origin of explicitOrigins) {
      if (origin.trim()) origins.add(origin.trim().replace(/\/+$/, ''));
    }
  }

  const envList = process.env.ALLOWED_ORIGINS ?? '';
  for (const item of envList.split(',')) {
    const trimmed = item.trim().replace(/\/+$/, '');
    if (trimmed) origins.add(trimmed);
  }

  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (appUrl && appUrl !== 'MY_APP_URL') {
    origins.add(appUrl);
  }

  if (process.env.NODE_ENV !== 'production') {
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:3000');
    origins.add('http://localhost:5173');
  }

  return origins;
}

export function createApiApp(options: CreateAppOptions = {}) {
  const app = express();
  app.set('trust proxy', 1);

  const emailGenerator = options.emailGenerator ?? generateEmailWithGemini;
  const tokenVerifier = options.tokenVerifier ?? verifyFirebaseIdToken;
  const draftsStore = options.draftsStore ?? new FirestoreRestDraftsStore();
  const allowedOrigins = resolveAllowedOrigins(options.allowedOrigins);
  const requireAuth = createAuthMiddleware(tokenVerifier);

  // Environment-based CORS (never unrestricted wildcard '*' on authenticated endpoints)
  const corsMiddleware = cors((req, callback) => {
    const originHeader = req.headers.origin;
    if (!originHeader) {
      callback(null, { origin: false });
      return;
    }

    const normalizedOrigin = originHeader.replace(/\/+$/, '');
    const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined) ?? req.headers.host;
    let isSameHost = false;
    if (forwardedHost) {
      try {
        const parsedOrigin = new URL(normalizedOrigin);
        isSameHost = parsedOrigin.host === forwardedHost;
      } catch {
        isSameHost = false;
      }
    }

    if (isSameHost || allowedOrigins.has(normalizedOrigin)) {
      callback(null, {
        origin: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: false,
      });
    } else {
      callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
    }
  });

  app.use('/api', (req, res, next) => {
    corsMiddleware(req, res, (err?: Error) => {
      if (err && err.message === 'CORS_ORIGIN_NOT_ALLOWED') {
        res.status(403).json({
          success: false,
          error: 'Origin is not permitted by server CORS policy.',
        });
        return;
      }
      if (err) {
        next(err);
        return;
      }
      next();
    });
  });

  app.use('/api', express.json({ limit: '32kb' }));

  // Malformed JSON payload guard
  app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        success: false,
        error: 'Malformed JSON request body.',
      });
      return;
    }
    next(err);
  });

  // Rate limiting
  if (!options.disableRateLimit) {
    const generalApiLimiter = rateLimit({
      windowMs: 60 * 1000,
      max: 60,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        error: 'Too many requests. Please wait a minute and try again.',
      },
    });

    const generateEmailLimiter = rateLimit({
      windowMs: 60 * 1000,
      max: 20,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        error: 'Too many email generation requests. Please wait a moment and try again.',
      },
    });

    app.use('/api', generalApiLimiter);
    app.use('/api/generate-email', generateEmailLimiter);
  }

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      status: 'ok',
      service: 'smart-email-writing-assistant-api',
    });
  });

  // POST /api/generate-email — Protected Gemini email generation endpoint
  app.post('/api/generate-email', requireAuth, async (req, res) => {
    const validation = validateGenerateEmailInput(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({
        success: false,
        error: validation.error ?? 'Invalid email generation request.',
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    try {
      const draft = await emailGenerator(validation.data, req.authUser?.name ?? undefined);
      res.status(200).json({
        success: true,
        draft: {
          subject: draft.subject,
          body: draft.body,
        },
      });
    } catch (err) {
      if (err instanceof GeminiServiceError) {
        res.status(err.statusCode).json({
          success: false,
          error: err.message,
          code: err.code,
        });
        return;
      }

      res.status(502).json({
        success: false,
        error: 'Failed to generate email draft. Please try again shortly.',
      });
    }
  });

  // GET /api/drafts — List all drafts belonging to the authenticated user
  app.get('/api/drafts', requireAuth, async (req, res) => {
    try {
      const drafts = await draftsStore.listByOwner(req.authUser!);
      res.status(200).json({
        success: true,
        drafts,
      });
    } catch (err) {
      handleDraftStoreError(err, res);
    }
  });

  // POST /api/drafts — Create a new draft owned by the authenticated user
  app.post('/api/drafts', requireAuth, requireVerifiedEmail, async (req, res) => {
    const validation = validateDraftWriteInput(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({
        success: false,
        error: validation.error ?? 'Invalid draft payload.',
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    try {
      const draft = await draftsStore.create(validation.data, req.authUser!);
      res.status(201).json({
        success: true,
        draft,
      });
    } catch (err) {
      handleDraftStoreError(err, res);
    }
  });

  // GET /api/drafts/:id — Retrieve a specific draft owned by the authenticated user
  app.get('/api/drafts/:id', requireAuth, async (req, res) => {
    const draftId = req.params.id;
    if (!isValidDocumentId(draftId)) {
      res.status(400).json({
        success: false,
        error: 'Invalid draft ID format.',
      });
      return;
    }

    try {
      const draft = await draftsStore.getById(draftId, req.authUser!);
      if (!draft) {
        res.status(404).json({
          success: false,
          error: 'Draft not found.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        draft,
      });
    } catch (err) {
      handleDraftStoreError(err, res);
    }
  });

  // PUT /api/drafts/:id — Update an existing draft owned by the authenticated user
  app.put('/api/drafts/:id', requireAuth, requireVerifiedEmail, async (req, res) => {
    const draftId = req.params.id;
    if (!isValidDocumentId(draftId)) {
      res.status(400).json({
        success: false,
        error: 'Invalid draft ID format.',
      });
      return;
    }

    const validation = validateDraftWriteInput(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({
        success: false,
        error: validation.error ?? 'Invalid draft update payload.',
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    try {
      const draft = await draftsStore.update(draftId, validation.data, req.authUser!);
      res.status(200).json({
        success: true,
        draft,
      });
    } catch (err) {
      handleDraftStoreError(err, res);
    }
  });

  // DELETE /api/drafts/:id — Delete a draft owned by the authenticated user
  app.delete('/api/drafts/:id', requireAuth, requireVerifiedEmail, async (req, res) => {
    const draftId = req.params.id;
    if (!isValidDocumentId(draftId)) {
      res.status(400).json({
        success: false,
        error: 'Invalid draft ID format.',
      });
      return;
    }

    try {
      await draftsStore.delete(draftId, req.authUser!);
      res.status(200).json({
        success: true,
        deletedId: draftId,
      });
    } catch (err) {
      handleDraftStoreError(err, res);
    }
  });

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({
      success: false,
      error: 'API endpoint not found.',
    });
  });

  // Final safe error handler (never exposes stack traces or internal secrets)
  app.use('/api', (_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({
      success: false,
      error: 'An unexpected server error occurred. Please try again.',
    });
  });

  return app;
}

function handleDraftStoreError(err: unknown, res: Response): void {
  if (err instanceof DraftStoreError) {
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
      code: err.code,
    });
    return;
  }

  res.status(500).json({
    success: false,
    error: 'Unable to process draft request. Please try again.',
  });
}
