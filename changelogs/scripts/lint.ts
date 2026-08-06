import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, basename, dirname, resolve } from 'node:path';
import { execSync } from 'node:child_process';

const CHANGELOGS_DIR = resolve(dirname(import.meta.filename), '..');

const SECTIONS: Record<string, string[]> = {
  de: ['Neu', 'Geändert', 'Behoben', 'Entfernt'],
  en: ['Added', 'Changed', 'Fixed', 'Removed'],
};

const HEADER_VERSIONED = /^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})$/;
const HEADER_UNRELEASED = /^## \[Unreleased\]$/;
const ENTRY_LINE = /^- .+$/;

interface LintError {
  file: string;
  line?: number;
  message: string;
}

interface ParsedChangelog {
  version: string | null;
  date: string | null;
  isUnreleased: boolean;
  sections: Record<string, string[]>;
}

function detectLang(filePath: string): string | null {
  const dir = basename(dirname(filePath));
  return dir === 'de' || dir === 'en' ? dir : null;
}

function getSectionHeaders(lang: string): string[] {
  return SECTIONS[lang];
}

function validateFile(filePath: string, content: string, lang: string): LintError[] {
  const errors: LintError[] = [];
  const lines = content.split('\n');
  const sections = getSectionHeaders(lang);
  const sectionSet = new Set(sections);

  if (lines.length === 0 || lines[0].trim() === '') {
    errors.push({ file: filePath, line: 1, message: 'File must not start with a blank line' });
  }

  const firstNonEmpty = lines.findIndex((l) => l.trim() !== '');
  if (firstNonEmpty < 0) {
    errors.push({ file: filePath, line: 1, message: 'File is empty' });
    return errors;
  }

  const headerLine = lines[firstNonEmpty];
  const isUnreleased = HEADER_UNRELEASED.test(headerLine);
  const isVersioned = HEADER_VERSIONED.test(headerLine);

  if (!isUnreleased && !isVersioned) {
    errors.push({
      file: filePath,
      line: firstNonEmpty + 1,
      message: `Invalid header: "${headerLine}". Expected "## [VERSION] - YYYY-MM-DD" or "## [Unreleased]"`,
    });
    return errors;
  }

  const foundSections: string[] = [];
  let prevWasBlank = false;
  let consecutiveBlankCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    if (line !== line.trimEnd()) {
      errors.push({ file: filePath, line: lineNum, message: 'Trailing whitespace' });
    }

    if (line.trim() === '') {
      consecutiveBlankCount++;
      if (consecutiveBlankCount > 1) {
        errors.push({ file: filePath, line: lineNum, message: 'Consecutive blank lines' });
      }
      prevWasBlank = true;
      continue;
    }

    prevWasBlank = false;
    consecutiveBlankCount = 0;

    if (i === firstNonEmpty) continue;

    const sectionMatch = line.match(/^### (.+)$/);
    if (sectionMatch) {
      const name = sectionMatch[1];
      if (!sectionSet.has(name)) {
        errors.push({
          file: filePath,
          line: lineNum,
          message: `Unknown section "${name}". Expected one of: ${sections.join(', ')}`,
        });
      }
      foundSections.push(name);
      continue;
    }

    if (ENTRY_LINE.test(line)) continue;

    if (line.startsWith('## ')) {
      errors.push({ file: filePath, line: lineNum, message: 'Multiple headers found' });
      continue;
    }

    errors.push({
      file: filePath,
      line: lineNum,
      message: `Invalid line: "${line}"`,
    });
  }

  if (foundSections.length !== sections.length || foundSections.some((s, i) => s !== sections[i])) {
    errors.push({
      file: filePath,
      message: `Sections must be exactly [${sections.join(', ')}] in order. Found: [${foundSections.join(', ')}]`,
    });
  }

  const lastLine = lines[lines.length - 1];
  if (lines.length < 2 || lastLine !== '') {
    errors.push({ file: filePath, message: 'File must end with exactly one trailing newline' });
  }
  if (lines.length >= 2 && lines[lines.length - 1] === '' && lines[lines.length - 2] === '') {
    errors.push({ file: filePath, message: 'Extra blank lines at end of file' });
  }

  return errors;
}

function parseChangelog(content: string, lang: string): ParsedChangelog {
  const lines = content.split('\n');
  const headerLine = lines.find((l) => l.startsWith('## '));
  const isUnreleased = headerLine ? HEADER_UNRELEASED.test(headerLine) : false;
  const versionMatch = headerLine?.match(HEADER_VERSIONED);

  const sections = getSectionHeaders(lang);
  const parsed: Record<string, string[]> = {};
  for (const s of sections) parsed[s] = [];

  let currentSection: string | null = null;
  for (const line of lines) {
    const sectionMatch = line.match(/^### (.+)$/);
    if (sectionMatch && sections.includes(sectionMatch[1])) {
      currentSection = sectionMatch[1];
      continue;
    }
    if (currentSection && ENTRY_LINE.test(line)) {
      parsed[currentSection].push(line);
    }
  }

  return {
    version: versionMatch?.[1] ?? null,
    date: versionMatch?.[2] ?? null,
    isUnreleased,
    sections: parsed,
  };
}

function validateCrossLanguageSync(
  deFiles: Map<string, string>,
  enFiles: Map<string, string>,
): LintError[] {
  const errors: LintError[] = [];

  const deNames = new Set(deFiles.keys());
  const enNames = new Set(enFiles.keys());

  for (const name of deNames) {
    if (!enNames.has(name)) {
      errors.push({
        file: `changelogs/de/${name}`,
        message: `Missing English counterpart: changelogs/en/${name}`,
      });
    }
  }
  for (const name of enNames) {
    if (!deNames.has(name)) {
      errors.push({
        file: `changelogs/en/${name}`,
        message: `Missing German counterpart: changelogs/de/${name}`,
      });
    }
  }

  for (const name of deNames) {
    if (!enNames.has(name)) continue;

    const deParsed = parseChangelog(deFiles.get(name)!, 'de');
    const enParsed = parseChangelog(enFiles.get(name)!, 'en');

    if (deParsed.version !== enParsed.version) {
      errors.push({
        file: name,
        message: `Version mismatch: de=${deParsed.version}, en=${enParsed.version}`,
      });
    }
    if (deParsed.date !== enParsed.date) {
      errors.push({
        file: name,
        message: `Date mismatch: de=${deParsed.date}, en=${enParsed.date}`,
      });
    }

    const deSections = SECTIONS['de'];
    const enSections = SECTIONS['en'];
    for (let i = 0; i < deSections.length; i++) {
      const deCount = deParsed.sections[deSections[i]].length;
      const enCount = enParsed.sections[enSections[i]].length;
      if (deCount !== enCount) {
        errors.push({
          file: name,
          message: `Entry count mismatch in "${deSections[i]}"/"${enSections[i]}": de=${deCount}, en=${enCount}`,
        });
      }
    }
  }

  return errors;
}

function fixFile(content: string, lang: string): string {
  const lines = content.split('\n');
  const sections = getSectionHeaders(lang);
  const sectionSet = new Set(sections);

  let headerLine: string | null = null;
  const sectionData: { name: string; entries: string[] }[] = [];
  let currentSection: { name: string; entries: string[] } | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (line.trim() === '') continue;

    if (line.startsWith('## ') && !headerLine) {
      headerLine = line;
      continue;
    }

    const sectionMatch = line.match(/^### (.+)$/);
    if (sectionMatch && sectionSet.has(sectionMatch[1])) {
      currentSection = { name: sectionMatch[1], entries: [] };
      sectionData.push(currentSection);
      continue;
    }

    if (currentSection && ENTRY_LINE.test(line)) {
      currentSection.entries.push(line);
    }
  }

  if (!headerLine) return content;

  const result: string[] = [headerLine, ''];

  const existingSections = new Map(sectionData.map((s) => [s.name, s.entries]));

  for (let i = 0; i < sections.length; i++) {
    const name = sections[i];
    const entries = existingSections.get(name) ?? [];

    result.push(`### ${name}`);
    result.push('');

    if (entries.length > 0) {
      result.push(...entries);
      result.push('');
    }
  }

  return result.join('\n');
}

const VERSION_TAG = /^v(\d+\.\d+\.\d+)$/;

function getGitTags(): string[] {
  try {
    const output = execSync('git tag -l', { encoding: 'utf-8' });
    return output
      .split('\n')
      .map((t) => t.trim())
      .filter((t) => VERSION_TAG.test(t));
  } catch {
    return [];
  }
}

function validateGitTagCoverage(
  deFiles: Map<string, string>,
  enFiles: Map<string, string>,
): LintError[] {
  const errors: LintError[] = [];
  const tags = getGitTags();

  if (tags.length === 0) return errors;

  for (const tag of tags) {
    const version = tag.replace(/^v/, '');
    const fileName = `v${version}.md`;

    if (!deFiles.has(fileName)) {
      errors.push({
        file: `changelogs/de/${fileName}`,
        message: `Missing changelog file for git tag ${tag}`,
      });
    }
    if (!enFiles.has(fileName)) {
      errors.push({
        file: `changelogs/en/${fileName}`,
        message: `Missing changelog file for git tag ${tag}`,
      });
    }
  }

  return errors;
}

function getChangelogFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort();
}

function main() {
  const args = process.argv.slice(2);
  const fix = args.includes('--fix');
  const versionFlag = args.indexOf('--version');
  const requiredVersion = versionFlag >= 0 ? args[versionFlag + 1]?.replace(/^v/, '') : null;

  const allErrors: LintError[] = [];
  const deDir = join(CHANGELOGS_DIR, 'de');
  const enDir = join(CHANGELOGS_DIR, 'en');

  const deFileContents = new Map<string, string>();
  const enFileContents = new Map<string, string>();

  for (const lang of ['de', 'en'] as const) {
    const dir = lang === 'de' ? deDir : enDir;
    const fileMap = lang === 'de' ? deFileContents : enFileContents;
    const files = getChangelogFiles(dir);

    for (const file of files) {
      const filePath = join(dir, file);
      let content = readFileSync(filePath, 'utf-8');

      if (fix) {
        const fixed = fixFile(content, lang);
        if (fixed !== content) {
          writeFileSync(filePath, fixed, 'utf-8');
          console.log(`\x1b[32m  fixed\x1b[0m ${filePath}`);
          content = fixed;
        }
      }

      fileMap.set(file, content);
      const fileErrors = validateFile(filePath, content, lang);
      allErrors.push(...fileErrors);
    }
  }

  const syncErrors = validateCrossLanguageSync(deFileContents, enFileContents);
  allErrors.push(...syncErrors);

  const tagErrors = validateGitTagCoverage(deFileContents, enFileContents);
  allErrors.push(...tagErrors);

  if (requiredVersion) {
    for (const lang of ['de', 'en']) {
      const fileName = `v${requiredVersion}.md`;
      const fileMap = lang === 'de' ? deFileContents : enFileContents;
      if (!fileMap.has(fileName)) {
        allErrors.push({
          file: `changelogs/${lang}/${fileName}`,
          message: `Required changelog file for version ${requiredVersion} not found`,
        });
      } else {
        const parsed = parseChangelog(fileMap.get(fileName)!, lang);
        if (parsed.version !== requiredVersion) {
          allErrors.push({
            file: `changelogs/${lang}/${fileName}`,
            message: `Header version "${parsed.version}" does not match required version "${requiredVersion}"`,
          });
        }
        const hasEntries = Object.values(parsed.sections).some((s) => s.length > 0);
        if (!hasEntries) {
          allErrors.push({
            file: `changelogs/${lang}/${fileName}`,
            message: 'Release changelog must have at least one entry',
          });
        }
      }

      const unreleased = `changelogs/${lang}/unreleased.md`;
      const unrealeasedContent = fileMap.get('unreleased.md');
      if (unrealeasedContent) {
        const parsed = parseChangelog(unrealeasedContent, lang);
        const hasEntries = Object.values(parsed.sections).some((s) => s.length > 0);
        if (hasEntries) {
          allErrors.push({
            file: unreleased,
            message: 'unreleased.md still has entries; promotion runs automatically on release',
          });
        }
      }
    }
  }

  if (allErrors.length === 0) {
    const totalFiles = deFileContents.size + enFileContents.size;
    console.log(`\x1b[32m✓\x1b[0m All ${totalFiles} changelog files are valid`);
    process.exit(0);
  }

  console.log(`\x1b[31m✗\x1b[0m Found ${allErrors.length} error(s):\n`);
  for (const err of allErrors) {
    const location = err.line ? `${err.file}:${err.line}` : err.file;
    console.log(`  \x1b[31m•\x1b[0m ${location}: ${err.message}`);
  }
  console.log('');
  if (!fix) {
    console.log('  Run with --fix to auto-fix formatting issues\n');
  }
  process.exit(1);
}

main();
