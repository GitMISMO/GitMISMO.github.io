#!/usr/bin/env bash
# Save to Main: the one queue for every job that saves to GitMISMO/GitMISMO.github.io main (CN-296, approved by Jonna
# Dec 6, 2026). Two saves never collide and no waiting save is ever dropped: each job keeps trying until its save is in.
#
#   bash _internal/save-to-main.sh "Commit message" <path> [<path> ...]
#
# Run it from a checkout of GitMISMO.github.io (actions/checkout, any depth) after the job has written its files.
#   1. Commits only the paths named (new, changed and removed files under them). Nothing changed: says so, exits 0.
#   2. Pushes to main. If someone else saved first, it takes the newest main, puts this job's own changed files back on
#      top (one writer per file, so this job's version of its own files is the right one; files it didn't change are
#      never touched), commits again and retries, with a random wait so two jobs don't retry in step. If the newest
#      main already has exactly these files, there is nothing left to save and it exits 0.
#   3. Gives up only after SAVE_TRIES tries (default 25, about 8 minutes): the run then fails with a plain message, so
#      the Failure Watcher picks it up. A save is never silently dropped.
# Why not a concurrency group: GitHub keeps only one waiting run per group and cancels the rest, so saves would be lost.
#
# Optional: SAVE_NAME and SAVE_EMAIL (who the commit is from; defaults to github-actions[bot] unless git already has a
# name), SAVE_TRIES. The push uses whatever key the checkout has: GitHub's own key (GITHUB_TOKEN) for jobs here, or the
# job's own key when it checks this repository out from another one.
set -u
msg="${1:?Usage: save-to-main.sh \"Commit message\" path [path ...]}"; shift
[ "$#" -gt 0 ] || { echo "save-to-main: name at least one path to save."; exit 2; }
tries="${SAVE_TRIES:-25}"
git config user.name  >/dev/null 2>&1 || git config user.name  "${SAVE_NAME:-github-actions[bot]}"
git config user.email >/dev/null 2>&1 || git config user.email "${SAVE_EMAIL:-41898282+github-actions[bot]@users.noreply.github.com}"
[ -n "${SAVE_NAME:-}" ] && git config user.name "$SAVE_NAME"
[ -n "${SAVE_EMAIL:-}" ] && git config user.email "$SAVE_EMAIL"

paths=()
for p in "$@"; do
  if [ -e "$p" ] || git ls-files --error-unmatch -- "$p" >/dev/null 2>&1; then paths+=("$p"); fi
done
[ "${#paths[@]}" -gt 0 ] || { echo "save-to-main: none of the paths exist; nothing to save."; exit 0; }
git add -A -- "${paths[@]}"
if git diff --cached --quiet; then echo "save-to-main: no change to save."; exit 0; fi
git commit -q -m "$msg"
mine=$(git rev-parse HEAD)
tmp=$(mktemp -d)
git diff --name-only --no-renames HEAD~1 HEAD > "$tmp/files"
while read -r f; do
  if git cat-file -e "HEAD:$f" 2>/dev/null; then mkdir -p "$tmp/keep/$(dirname "$f")"; git show "HEAD:$f" > "$tmp/keep/$f"; fi
done < "$tmp/files"

for i in $(seq 1 "$tries"); do
  if git push -q origin HEAD:main 2>"$tmp/err"; then
    echo "save-to-main: saved \"$msg\" ($(wc -l < "$tmp/files") file(s), try $i)."; rm -rf "$tmp"; exit 0
  fi
  echo "save-to-main: main moved on (try $i of $tries): $(tr '\n' ' ' < "$tmp/err" | cut -c1-200)"
  sleep $(( (RANDOM % 15) + 3 + (i > 5 ? 10 : 0) ))
  git fetch -q origin main || continue
  git reset -q --hard FETCH_HEAD
  while read -r f; do
    if [ -f "$tmp/keep/$f" ]; then mkdir -p "$(dirname "$f")"; cp "$tmp/keep/$f" "$f"; else rm -f -- "$f"; fi
    git add -A -- "$f"
  done < "$tmp/files"
  if git diff --cached --quiet; then echo "save-to-main: main already has these files; nothing left to save."; rm -rf "$tmp"; exit 0; fi
  git commit -q -C "$mine"
done
echo "::error::save-to-main: could not save \"$msg\" to main after $tries tries (GitHub kept refusing the push: $(tr '\n' ' ' < "$tmp/err" | cut -c1-200)). Run the job again."
rm -rf "$tmp"; exit 1
