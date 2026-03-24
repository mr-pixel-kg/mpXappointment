import type {
  ChangelogCategory,
  ChangelogCategoryType,
  ChangelogEntry,
} from '@/types/changelog.types';

const HEADING_MAP: Record<string, ChangelogCategoryType> = {
  Neu: 'added',
  Added: 'added',
  Geändert: 'changed',
  Changed: 'changed',
  Behoben: 'fixed',
  Fixed: 'fixed',
  Entfernt: 'removed',
  Removed: 'removed',
};

export function parseChangelog(raw: string, filePath?: string): ChangelogEntry | null {
  const lines = raw.split('\n');

  const headerLine = lines.find((l) => l.startsWith('## '));
  if (!headerLine) return null;

  const isUnreleasedByName = filePath ? /unreleased\.md$/i.test(filePath) : false;
  const isUnreleasedByHeader = /##\s+\[?Unreleased\]?/i.test(headerLine);
  const isUnreleased = isUnreleasedByName || isUnreleasedByHeader;

  const versionMatch = headerLine.match(/##\s+\[(\d+\.\d+\.\d+)\](?:\s*-\s*(\d{4}-\d{2}-\d{2}))?/);

  const version = versionMatch?.[1] ?? (isUnreleased ? 'Unreleased' : 'Unknown');
  const date = versionMatch?.[2] ?? null;

  const categories: ChangelogCategory[] = [];
  let currentType: ChangelogCategoryType | null = null;
  let currentItems: string[] = [];

  for (const line of lines) {
    const categoryMatch = line.match(/^###\s+(.+)/);
    if (categoryMatch) {
      if (currentType && currentItems.length > 0) {
        categories.push({ type: currentType, items: currentItems });
      }
      currentType = HEADING_MAP[categoryMatch[1].trim()] ?? null;
      currentItems = [];
      continue;
    }

    if (currentType && line.startsWith('- ')) {
      currentItems.push(line.slice(2).trim());
    }
  }

  if (currentType && currentItems.length > 0) {
    categories.push({ type: currentType, items: currentItems });
  }

  return { version, date, categories, isUnreleased };
}

function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const diff = (pb[i] ?? 0) - (pa[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function parseAllChangelogs(rawFiles: Record<string, string>): ChangelogEntry[] {
  const entries = Object.entries(rawFiles)
    .map(([path, content]) => parseChangelog(content, path))
    .filter((e): e is ChangelogEntry => {
      if (e === null) return false;
      if (
        e.isUnreleased &&
        e.categories.length === 0 &&
        e.date === null &&
        e.version === 'Unreleased'
      )
        return false;
      return true;
    });

  return entries.sort((a, b) => {
    if (a.isUnreleased && !b.isUnreleased) return -1;
    if (!a.isUnreleased && b.isUnreleased) return 1;
    return compareSemver(a.version, b.version);
  });
}
