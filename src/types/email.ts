export type RecipientRole =
  | 'Professor'
  | 'HOD'
  | 'College Administration'
  | 'Club Coordinator'
  | 'Classmate'
  | 'Other';

export type EmailTone =
  | 'Formal'
  | 'Polite'
  | 'Professional'
  | 'Friendly'
  | 'Persuasive';

export type AppPage = 'compose' | 'editor' | 'drafts' | 'tips';

export interface ComposeInput {
  recipientRole: RecipientRole;
  purpose: string;
  tone: EmailTone;
  keyPoints: string;
}

export interface EmailDraft {
  id: string;
  ownerId?: string;
  subject: string;
  body: string;
  recipientRole: RecipientRole;
  tone: EmailTone;
  purpose: string;
  keyPoints: string;
  updatedAt: string;
  isSaved?: boolean;
}

export interface UserSession {
  uid: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

export interface ComposePreset {
  id: string;
  title: string;
  recipientRole: RecipientRole;
  tone: EmailTone;
  purpose: string;
  keyPoints: string;
}

export interface WritingTip {
  id: string;
  number: string;
  title: string;
  summary: string;
  guidance: string[];
  avoidExample: string;
  betterExample: string;
  contextLabel: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export const RECIPIENT_ROLES: RecipientRole[] = [
  'Professor',
  'HOD',
  'College Administration',
  'Club Coordinator',
  'Classmate',
  'Other',
];

export const EMAIL_TONES: EmailTone[] = [
  'Formal',
  'Polite',
  'Professional',
  'Friendly',
  'Persuasive',
];

export const CLIENT_FIELD_LIMITS = {
  purposeMax: 1500,
  keyPointsMax: 2000,
  subjectMax: 200,
  bodyMax: 10000,
} as const;
