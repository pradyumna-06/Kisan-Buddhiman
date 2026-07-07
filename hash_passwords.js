/**
 * One-time script: hash all plain-text passwords in cropPrices.json
 * Run: node hash_passwords.js
 */
const fs     = require('fs');
const path   = require('path');
const bcrypt = require('bcryptjs');

const dataPath = path.join(__dirname, 'data', 'cropPrices.json');
const db = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

(async () => {
  let changed = 0;
  for (const user of (db.users || [])) {
    if (!user.password.startsWith('$2')) {
      console.log(`Hashing password for: ${user.email}`);
      user.password = await bcrypt.hash(user.password, 10);
      changed++;
    } else {
      console.log(`Already hashed: ${user.email}`);
    }
  }
  if (changed > 0) {
    fs.writeFileSync(dataPath, JSON.stringify(db, null, 2));
    console.log(`\nDone — hashed ${changed} password(s) and saved.`);
  } else {
    console.log('\nAll passwords already hashed — no changes needed.');
  }
})();
