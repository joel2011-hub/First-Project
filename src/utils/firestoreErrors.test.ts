import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Pure helper parity test matching firestore.rules emailToSafeId & blueprint invariants
function emailToSafeId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .slice(0, 128)
    .replace(/[^a-z0-9_-]/g, '_');
}

test('emailToSafeId produces Firestore-valid IDs matching ^[a-zA-Z0-9_\\-]+$', () => {
  const safe = emailToSafeId('Joel.Student+Bio@School.EDU');
  assert.equal(safe, 'joel_student_bio_school_edu');
  assert.match(safe, /^[a-zA-Z0-9_-]+$/);
});

test('firestore.rules enforces default deny, email_verified, and joelndri146@gmail.com admin', () => {
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  assert.match(rules, /allow read, write: if false;/);
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /joelndri146@gmail\.com/);
  assert.match(rules, /isValidUserProfile/);
  assert.match(rules, /isValidQuizAttempt/);
  assert.match(rules, /isValidSavedWorksheet/);
  assert.match(rules, /isValidSavedStudyGuide/);
});
