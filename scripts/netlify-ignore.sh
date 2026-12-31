#!/usr/bin/env bash
# Netlify runs this before every build. Exit 0 = skip the build, exit 1 = build.
# Skips builds when only notes changed (README, CLAUDE.md, *.md, Claude skills), so they don't use a deploy.
# Builds started on purpose (build hook, "Update from YouTube now", "Trigger deploy") have no new commit: always build those.
if [ -z "$CACHED_COMMIT_REF" ] || [ "$CACHED_COMMIT_REF" = "$COMMIT_REF" ]; then exit 1; fi
if git diff --quiet "$CACHED_COMMIT_REF" "$COMMIT_REF" -- . ':(exclude)*.md' ':(exclude).claude/**' ':(exclude)originals/**'; then
  echo "Only notes changed since the last deploy: skipping this build."
  exit 0
fi
exit 1
