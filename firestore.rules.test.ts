import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesContent = fs.readFileSync(rulesPath, 'utf-8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf-8')) as {
  entities: {
    EmailDraft: {
      required: string[];
      properties: Record<string, { maxLength?: number; enum?: string[] }>;
    };
  };
};

describe('Firestore Security Rules & Blueprint Invariants', () => {
  it('enforces a global default-deny catch-all rule', () => {
    expect(rulesContent).toContain("rules_version = '2';");
    expect(rulesContent).toContain('match /{document=**}');
    expect(rulesContent).toContain('allow read, write: if false;');
  });

  it('requires verified email on all write operations and owner_id match on reads/lists/deletes', () => {
    expect(rulesContent).toContain('request.auth.token.email_verified == true');
    expect(rulesContent).toContain('existing().owner_id == request.auth.uid');
    expect(rulesContent).toContain('data.owner_id == request.auth.uid');
    expect(rulesContent).toContain('incoming().owner_id == existing().owner_id');
    expect(rulesContent).toContain('incoming().id == existing().id');
  });

  it('enforces strict key allowlists (no shadow fields) and server timestamps', () => {
    for (const key of blueprint.entities.EmailDraft.required) {
      expect(rulesContent).toContain(`'${key}'`);
    }
    expect(rulesContent).toContain('data.keys().hasAll([');
    expect(rulesContent).toContain('data.keys().hasOnly([');
    expect(rulesContent).toContain('incoming().diff(existing()).affectedKeys().hasOnly([');
    expect(rulesContent).toContain('data.updated_at == request.time');
  });

  it('synchronizes string length limits and role/tone allowlists with firebase-blueprint.json', () => {
    const props = blueprint.entities.EmailDraft.properties;
    expect(rulesContent).toContain(`data.purpose.size() <= ${props.purpose.maxLength}`);
    expect(rulesContent).toContain(`data.key_points.size() <= ${props.key_points.maxLength}`);
    expect(rulesContent).toContain(`data.subject.size() <= ${props.subject.maxLength}`);
    expect(rulesContent).toContain(`data.body.size() <= ${props.body.maxLength}`);

    for (const role of props.recipient_role.enum ?? []) {
      expect(rulesContent).toContain(`'${role}'`);
    }
    for (const tone of props.tone.enum ?? []) {
      expect(rulesContent).toContain(`'${tone}'`);
    }
  });
});
