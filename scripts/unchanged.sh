#!/bin/sh
# Exit 0 for identical inputs, 1 for changed inputs, >1 for a Git error.
set -eu
service=$1
base=$2
case "$service" in
  web)
    # An unknown base must allow the build, including the first preview.
    if [ -z "$base" ] || ! git cat-file -e "$base^{commit}" 2>/dev/null; then
      exit 1
    fi
    set -- apps/web vercel.json scripts/unchanged.sh
    ;;
  proxy) set -- apps/proxy Procfile package.json package-lock.json .slugignore .buildpacks ;;
  cleanup) set -- jobs/cleanup ;;
  *) exit 2 ;;
esac
git diff --quiet "$base" HEAD -- "$@" ':(exclude)**/*.md' ':(exclude)**/.env.example' ':(exclude)**/*.test.cjs'
