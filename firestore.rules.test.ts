import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

/**
 * Static & invariant verification suite for RotaKarton's Firestore & Firebase Storage
 * security rules declared in docs/SECURITY.md.
 */
const firestoreRulesPath = path.resolve(process.cwd(), 'firestore.rules');
const storageRulesPath = path.resolve(process.cwd(), 'storage.rules');

test('firestore.rules enforces default-deny, PII isolation, verified users, and Master Gate', () => {
  const rules = fs.readFileSync(firestoreRulesPath, 'utf8');

  // 1. Global default-deny safety net
  assert.match(
    rules,
    /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/,
  );

  // 2. Verified email requirement on identity checks
  assert.match(rules, /request\.auth\.token\.email_verified == true/);

  // 3. Strict PII isolation: users collection never allows listing
  assert.match(rules, /match \/users\/\{userId\}[\s\S]*allow list: if false;/);

  // 4. Master Gate parent existence check on trips subcollection
  assert.match(
    rules,
    /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/,
  );

  // 5. Secure list query on trips checking resource.data.ownerId without get()/exists()
  const listMatch = rules.match(
    /match \/trips\/\{tripId\}[\s\S]*?(allow list:[^;]+;)/,
  );
  assert.ok(listMatch, 'Expected allow list rule on trips subcollection');
  assert.match(listMatch[1], /resource\.data\.ownerId == request\.auth\.uid/);
  assert.doesNotMatch(listMatch[1], /get\(|exists\(/);

  // 6. Shadow field prevention (hasOnly) and immutable server timestamps
  assert.match(rules, /data\.keys\(\)\.hasOnly\(/);
  assert.match(
    rules,
    /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/,
  );
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rules, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);

  // 7. Validation helper guards both create and update
  assert.match(
    rules,
    /allow update: if isVerifiedOwner\(userId\)[\s\S]*isValidSavedTrip\(incoming\(\), userId, tripId\)/,
  );

  // 8. Volumetric caps enforced
  assert.match(rules, /data\.title\.size\(\) <= 160/);
  assert.match(rules, /data\.city\.size\(\) <= 80/);
  assert.match(rules, /data\.themes\.size\(\) <= 12/);
  assert.match(rules, /data\.days\.size\(\) <= 14/);
  assert.match(rules, /data\.packingItems\.size\(\) <= 120/);
});

test('storage.rules enforces default-deny, verified owner isolation, size and MIME limits', () => {
  const rules = fs.readFileSync(storageRulesPath, 'utf8');

  assert.match(
    rules,
    /match \/\{allPaths=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/,
  );
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /request\.auth\.uid == userId/);
  assert.match(rules, /request\.resource\.size <= 512 \* 1024/);
  assert.match(rules, /request\.resource\.contentType == 'application\/json'/);
  assert.match(rules, /request\.resource\.metadata\.ownerId == request\.auth\.uid/);
});
