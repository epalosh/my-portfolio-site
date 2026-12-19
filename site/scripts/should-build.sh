#!/usr/bin/env bash
# Vercel "Ignored Build Step" for the site project (vercel.json ignoreCommand).
# Vercel runs it in the project's Root Directory (site/).
# Exit 0 skips the deployment; exit 1 builds it.
#
# Builds only when something under site/ changed since this branch's last
# successful deployment (VERCEL_GIT_PREVIOUS_SHA). Comparing with HEAD^ alone
# would miss site changes made earlier in a multi-commit push. When the
# previous deployment is unknown, or its commit is outside Vercel's shallow
# clone (depth 10), or git fails, it builds: a spare build costs a minute,
# a skipped one would leave the live site stale.
set -u

base="${VERCEL_GIT_PREVIOUS_SHA:-}"
if [ -z "$base" ]; then
  echo "should-build: no previous deployment on this branch, building."
  exit 1
fi
if ! git cat-file -e "${base}^{commit}" 2>/dev/null; then
  echo "should-build: previous deployment ${base} is not in the clone, building."
  exit 1
fi
git diff --quiet "$base" HEAD -- .
status=$?
case "$status" in
  0) echo "should-build: nothing under site/ changed since ${base}, skipping."; exit 0 ;;
  1) echo "should-build: site/ changed since ${base}, building."; exit 1 ;;
  *) echo "should-build: git diff failed (exit ${status}), building."; exit 1 ;;
esac
