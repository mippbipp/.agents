#!/usr/bin/env bash
# Builds one arm of an eval: the skills repository at <ref>, plus an optional patch, as a plain directory with no git
# history. It drops every evals/ folder, the eval skill and the lint scripts, so no path a candidate can open is about
# measuring it.
#
# Usage: arm.sh <skills-repo> <ref> <out-dir> [patch-file]
set -euo pipefail

repo=$1
ref=$2
out=$3
patch=${4:-}

rm -rf "$out"
mkdir -p "$out"
git -C "$repo" archive "$ref" | tar -x -C "$out"
if [ -n "$patch" ]; then
	git -C "$out" apply --directory=. "$(realpath "$patch")" 2> /dev/null || (cd "$out" && patch -p1 --quiet < "$(realpath "$patch")")
fi
find "$out" -type d -name evals -prune -exec rm -rf {} +
rm -rf "$out/skills/mippmap/eval" "$out/scripts" "$out/.githooks"
