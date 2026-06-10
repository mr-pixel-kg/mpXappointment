#!/usr/bin/env bash
set -euo pipefail

VERSION="${1:?usage: promote.sh X.Y.Z}"
DATE="$(date -u +%Y-%m-%d)"

DE_HAS="$(grep -c '^- ' changelogs/de/unreleased.md 2>/dev/null || echo 0)"
EN_HAS="$(grep -c '^- ' changelogs/en/unreleased.md 2>/dev/null || echo 0)"

if [ "$DE_HAS" -gt 0 ] || [ "$EN_HAS" -gt 0 ]; then
  sed "s/\[Unreleased\]/[$VERSION] - $DATE/" changelogs/de/unreleased.md > "changelogs/de/v${VERSION}.md"
  sed "s/\[Unreleased\]/[$VERSION] - $DATE/" changelogs/en/unreleased.md > "changelogs/en/v${VERSION}.md"

  printf '%s\n' '## [Unreleased]' '' '### Neu' '' '### Geändert' '' '### Behoben' '' '### Entfernt' > changelogs/de/unreleased.md
  printf '%s\n' '## [Unreleased]' '' '### Added' '' '### Changed' '' '### Fixed' '' '### Removed' > changelogs/en/unreleased.md

  echo "promoted=true" >> "${GITHUB_OUTPUT:-/dev/null}"
  echo "Changelog promoted to v${VERSION} (de + en)"
else
  echo "promoted=false" >> "${GITHUB_OUTPUT:-/dev/null}"
  echo "No user-facing changelog entries — skipping promotion"
fi
