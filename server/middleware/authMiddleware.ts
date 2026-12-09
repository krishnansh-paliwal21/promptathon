import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  token: string;
}

export type TokenVerifierFn = (token: string) => Promise<AuthenticatedUser>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

let cachedConfig: FirebaseAppletConfig | null = null;

export function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  if (cachedConfig) return cachedConfig;

  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf-8');
  const parsed = JSON.parse(raw) as FirebaseAppletConfig;

  if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
    throw new Error('Firebase project configuration is missing or incomplete.');
  }

  cachedConfig = parsed;
  return parsed;
}

function getFirebaseAdminAuth() {
  const config = loadFirebaseAppletConfig();
  // Verifying ID tokens with verifyIdToken(token) requires only projectId and no IAM role.
  const app = getApps().length
    ? getApp()
    : initializeApp({
        projectId: config.projectId,
      });

  return getAuth(app);
}

export async function verifyFirebaseIdToken(token: string): Promise<AuthenticatedUser> {
  const adminAuth = getFirebaseAdminAuth();
  const decoded = await adminAuth.verifyIdToken(token);

  return {
    uid: decoded.uid,
    email: decoded.email ?? null,
    emailVerified: Boolean(decoded.email_verified),
    name: typeof decoded.name === 'string' ? decoded.name : null,
    token,
  };
}

export function createAuthMiddleware(verifier: TokenVerifierFn = verifyFirebaseIdToken) {
  return async function requireAuth(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: 'Authentication required. Provide a valid Firebase ID token in the Authorization header.',
      });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Authentication token is missing.',
      });
      return;
    }

    try {
      const user = await verifier(token);
      req.authUser = user;
      next();
    } catch {
      res.status(401).json({
        success: false,
        error: 'Invalid or expired authentication token. Please sign in again.',
      });
    }
  };
}

export function requireVerifiedEmail(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.authUser) {
    res.status(401).json({
      success: false,
      error: 'Authentication required.',
    });
    return;
  }

  if (!req.authUser.emailVerified) {
    res.status(403).json({
      success: false,
      error: 'Please verify your email address before saving or modifying drafts.',
      code: 'EMAIL_NOT_VERIFIED',
    });
    return;
  }

  next();
}
