const fs = require('fs');
const path = require('path');

const LOCALES_DIR = path.join(__dirname, '../i18n/locales');
const CANONICAL_FILE = 'en.json';

function getKeys(obj, prefix = '') {
  let keys = [];
  for (let key in obj) {
    if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
      keys = keys.concat(getKeys(obj[key], prefix + key + '.'));
    } else {
      keys.push(prefix + key);
    }
  }
  return keys;
}

const canonicalPath = path.join(LOCALES_DIR, CANONICAL_FILE);
const canonicalContent = JSON.parse(fs.readFileSync(canonicalPath, 'utf8'));
const canonicalKeys = getKeys(canonicalContent).sort();

const files = fs.readdirSync(LOCALES_DIR).filter(file => file.endsWith('.json') && file !== CANONICAL_FILE);

let hasError = false;

console.log(`Checking locales parity against canonical file: ${CANONICAL_FILE}\n`);

files.forEach(file => {
  const filePath = path.join(LOCALES_DIR, file);
  const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const currentKeys = getKeys(content).sort();

  const missingKeys = canonicalKeys.filter(k => !currentKeys.includes(k));
  const extraKeys = currentKeys.filter(k => !canonicalKeys.includes(k));

  console.log(`File: ${file}`);
  if (missingKeys.length > 0) {
    console.error(`  [-] Missing keys (${missingKeys.length}):`);
    missingKeys.forEach(k => console.error(`    - ${k}`));
    hasError = true;
  }
  if (extraKeys.length > 0) {
    console.error(`  [+] Extra keys (${extraKeys.length}):`);
    extraKeys.forEach(k => console.error(`    - ${k}`));
    hasError = true;
  }
  if (missingKeys.length === 0 && extraKeys.length === 0) {
    console.log('  [✓] 100% key parity matched!');
  }
  console.log('');
});

if (hasError) {
  console.error('Locale parity check failed!');
  process.exit(1);
} else {
  console.log('Locale parity check succeeded!');
  process.exit(0);
}
