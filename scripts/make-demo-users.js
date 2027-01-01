#!/usr/bin/env node

/**
 * Create/reset demo accounts for testing.
 * - Resets admin@tada to a fresh known password.
 * - Creates buddy1..buddyN@tada (role user), each with their own user database.
 * - Writes plaintext credentials to .env.local (gitignored).
 *
 * Usage: node scripts/make-demo-users.js [count=5]
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const COUNT = parseInt(process.argv[2] || '5', 10);

const wordLists = [
  ['forest', 'ocean', 'mountain', 'river', 'desert', 'valley', 'meadow', 'lake', 'stream', 'canyon'],
  ['eagle', 'tiger', 'wolf', 'bear', 'deer', 'hawk', 'fox', 'lion', 'shark', 'dragon'],
  ['palace', 'castle', 'tower', 'bridge', 'garden', 'village', 'temple', 'lighthouse', 'cottage', 'fortress'],
  ['apple', 'cherry', 'banana', 'grape', 'orange', 'peach', 'plum', 'berry', 'lemon', 'mango']
];

const generatePassword = () =>
  wordLists.map((words) => words[crypto.randomInt(words.length)]).join(' ');

const cwd = process.cwd();
const systemDbPath = path.join(cwd, 'databases', 'system.db');
const userSchemaPath = path.join(cwd, 'scripts', 'schemas', 'user-schema.sql');

if (!fs.existsSync(systemDbPath)) {
  console.error(`❌ System database not found at ${systemDbPath}`);
  process.exit(1);
}

const systemDb = new Database(systemDbPath);
systemDb.pragma('journal_mode = WAL');
systemDb.pragma('foreign_keys = ON');

const userSchema = fs.existsSync(userSchemaPath) ? fs.readFileSync(userSchemaPath, 'utf8') : '';

function ensureUserDatabase(userId) {
  const dbPath = path.join(cwd, `${userId}.db`);
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');
  if (userSchema) {
    try {
      db.exec(userSchema);
    } catch (error) {
      if (!error.message.includes('already exists')) {
        console.error(`Schema error for ${dbPath}:`, error.message);
        throw error;
      }
    }
  }
  db.close();
  return dbPath;
}

async function upsertAccount({ name, email, password, role }) {
  const now = new Date().toISOString();
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = systemDb.prepare('SELECT id FROM users WHERE email = ?').get(email);
  let id;

  if (existing) {
    id = existing.id;
    systemDb
      .prepare('UPDATE users SET password_hash = ?, role = ?, is_active = 1, updated_at = ? WHERE id = ?')
      .run(passwordHash, role, now, id);
    console.log(`♻️  Reset password: ${email}`);
  } else {
    const { uuidv7 } = require('uuidv7');
    id = uuidv7();
    systemDb
      .prepare(
        'INSERT INTO users (id, name, email, password_hash, role, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)'
      )
      .run(id, name, email, passwordHash, role, now, now);
    console.log(`✅ Created user: ${email}`);
  }

  const dbPath = ensureUserDatabase(id);
  console.log(`   DB: ${path.basename(dbPath)}`);
  return { id, email, password, role };
}

async function main() {
  const lines = [];
  const creds = [];

  // Admin account (reset password)
  const adminPassword = generatePassword();
  const admin = await upsertAccount({
    name: 'Admin User',
    email: 'admin@tada',
    password: adminPassword,
    role: 'admin'
  });
  creds.push({ key: 'ADMIN', ...admin });

  // Buddy demo accounts
  for (let i = 1; i <= COUNT; i++) {
    const password = generatePassword();
    const account = await upsertAccount({
      name: `Buddy ${i}`,
      email: `buddy${i}@tada`,
      password,
      role: 'user'
    });
    creds.push({ key: `BUDDY${i}`, ...account });
  }

  for (const c of creds) {
    lines.push(`${c.key}_EMAIL=${c.email}`);
    lines.push(`${c.key}_PASSWORD=${c.password}`);
  }

  const outPath = path.join(cwd, '.env.local');
  fs.writeFileSync(outPath, lines.join('\n') + '\n', { mode: 0o600 });
  console.log(`\n🔑 Credentials written to ${path.basename(outPath)}`);

  systemDb.close();
}

main().catch((error) => {
  console.error('❌ Failed:', error);
  process.exit(1);
});
