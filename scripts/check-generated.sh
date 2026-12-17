#!/usr/bin/env bash
# Перегенерирует артефакты контракта и падает, если результат отличается от того, что лежит в git.
set -euo pipefail

paths=(api/openapi frontend/src/api/generated)

npm run generate

changed="$(git diff --name-only -- "${paths[@]}")"
untracked="$(git ls-files --others --exclude-standard -- "${paths[@]}")"

if [ -n "$changed$untracked" ]; then
  echo "Сгенерированные файлы разошлись с контрактом. Запустите 'mise run generate' и добавьте результат в коммит:" >&2
  printf '%s\n' $changed $untracked >&2
  exit 1
fi
