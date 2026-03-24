export type ChangelogCategoryType = 'added' | 'changed' | 'fixed' | 'removed';

export interface ChangelogCategory {
  type: ChangelogCategoryType;
  items: string[];
}

export interface ChangelogEntry {
  version: string;
  date: string | null;
  categories: ChangelogCategory[];
  isUnreleased: boolean;
}
