import { readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE_LOCALE = 'en';
const LOCALES = ['de'];
const DOCS_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function collectFiles(dir: string, base: string = dir): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectFiles(fullPath, base));
    } else if (entry.endsWith('.md')) {
      files.push(relative(base, fullPath));
    }
  }

  return files.sort();
}

let hasErrors = false;

const sourceDir = join(DOCS_ROOT, SOURCE_LOCALE);
const sourceFiles = collectFiles(sourceDir);

for (const locale of LOCALES) {
  const localeDir = join(DOCS_ROOT, locale);

  let localeFiles: string[];
  try {
    localeFiles = collectFiles(localeDir);
  } catch {
    console.error(`\x1b[31m[i18n] Missing locale directory: ${locale}/\x1b[0m`);
    hasErrors = true;
    continue;
  }

  const sourceSet = new Set(sourceFiles);
  const localeSet = new Set(localeFiles);

  for (const file of sourceFiles) {
    if (!localeSet.has(file)) {
      console.error(`\x1b[31m[i18n] Missing in "${locale}": ${locale}/${file}\x1b[0m`);
      hasErrors = true;
    }
  }

  for (const file of localeFiles) {
    if (!sourceSet.has(file)) {
      console.error(
        `\x1b[33m[i18n] Extra file in "${locale}" (not in "${SOURCE_LOCALE}"): ${locale}/${file}\x1b[0m`,
      );
      hasErrors = true;
    }
  }
}

if (hasErrors) {
  console.error(
    `\n\x1b[31m[i18n] Structure validation failed. All locale directories must mirror "${SOURCE_LOCALE}/".\x1b[0m`,
  );
  process.exit(1);
} else {
  console.log(`\x1b[32m[i18n] All locale directories match "${SOURCE_LOCALE}/" structure.\x1b[0m`);
}
