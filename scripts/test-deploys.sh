#!/bin/sh
# Exercise the same Git path filters used by Vercel and Actions.
set -eu
filter="$(pwd)/scripts/unchanged.sh"
cd "$(mktemp -d)"
git init -q
git config user.email ci@example.invalid
git config user.name CI
git commit -qm base --allow-empty
check() {
  path=$1
  expected=$2
  mkdir -p "$(dirname "$path")"
  echo change >> "$path"
  git add -f "$path"
  git commit -qm "$path"
  for service in web proxy cleanup; do
    rc=0
    sh "$filter" "$service" HEAD^ || rc=$?
    want=0
    if [ "$service" = "$expected" ]; then want=1; fi
    if [ "$rc" != "$want" ]; then echo "$path: $service returned $rc, expected $want"; exit 1; fi
  done
}
check apps/web/src/App.jsx web
check apps/proxy/src/app.ts proxy
check jobs/cleanup/Dockerfile cleanup
check jobs/cleanup/package-lock.json cleanup
check vercel.json web
check Procfile proxy
check package.json proxy
check apps/proxy/README.md none
check apps/web/.env.example none
check jobs/cleanup/cleanup.test.cjs none
check README.md none
check .github/workflows/dexscape.yml none
# Include changes from earlier commits in a multi-commit push.
for service in web proxy cleanup; do
  rc=0
  sh "$filter" "$service" HEAD~12 || rc=$?
  test "$rc" = 1
done
echo "Deployment filters passed"
