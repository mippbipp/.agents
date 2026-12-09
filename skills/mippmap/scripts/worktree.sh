#!/usr/bin/env bash
# Gives a subagent its own git worktree, collects what it changed, and removes the worktree.
# ../worktrees.md says when to use each command and option.
#
#   worktree.sh create <name> [--repo <dir>] [--base <ref>] [--branch <branch>] [--carry]
#   worktree.sh patch <path>
#   worktree.sh remove <path> [--force]
set -euo pipefail

die() {
	echo "worktree.sh: $*" >&2
	exit 1
}

main_of() {
	git -C "$1" worktree list --porcelain | sed -n '1s/^worktree //p'
}

# The tree a worktree's changes are measured from, stored in its own git dir by create.
base_file() {
	echo "$(git -C "$1" rev-parse --absolute-git-dir)/mippmap-base"
}

# Writes the worktree's current files, ignored files excluded, as a tree object, without touching its index.
snapshot() {
	local index
	index=$(mktemp)
	rm -f "$index"
	GIT_INDEX_FILE=$index git -C "$1" read-tree HEAD
	GIT_INDEX_FILE=$index git -C "$1" add -A
	GIT_INDEX_FILE=$index git -C "$1" write-tree
	rm -f "$index"
}

create() {
	local name=$1 repo=. base=HEAD branch= carry=
	shift
	while [ $# -gt 0 ]; do
		case $1 in
		--repo) repo=$2; shift 2 ;;
		--base) base=$2; shift 2 ;;
		--branch) branch=$2; shift 2 ;;
		--carry) carry=1; shift ;;
		*) die "unknown option $1" ;;
		esac
	done
	[[ $name =~ ^[A-Za-z0-9._-]+$ ]] || die "name must be letters, digits, dots, dashes or underscores: $name"
	local main path sha
	main=$(main_of "$repo")
	path=$main.worktrees/$name
	[ -e "$path" ] && die "$path already exists"
	sha=$(git -C "$repo" rev-parse --verify "$base^{commit}")
	if [ -n "$carry" ] && [ "$sha" != "$(git -C "$repo" rev-parse HEAD)" ]; then
		die "--carry needs --base to be the checkout's HEAD, because the uncommitted changes are relative to it"
	fi

	mkdir -p "$main.worktrees"
	if [ -n "$branch" ]; then
		git -C "$repo" worktree add --quiet -b "$branch" "$path" "$sha"
	else
		git -C "$repo" worktree add --quiet --detach "$path" "$sha"
	fi

	if [ -n "$carry" ]; then
		local top
		top=$(git -C "$repo" rev-parse --show-toplevel)
		git -C "$top" diff --binary HEAD | git -C "$path" apply --binary --allow-empty
		git -C "$top" ls-files -z --others --exclude-standard | tar -C "$top" --null -T - -cf - | tar -C "$path" -xf -
	fi

	local dir rel
	while IFS= read -r -d '' dir; do
		rel=${dir#"$main"/}
		[ -d "$path/$(dirname "$rel")" ] || continue
		if ! cp -a --reflink=always "$dir" "$path/$rel" 2> /dev/null; then
			rm -rf -- "${path:?}/$rel"
			cp -a --reflink=auto "$dir" "$path/$rel"
			echo "worktree.sh: $rel was copied in full, because this filesystem has no reflinks" >&2
		fi
	done < <(find "$main" -path "$main/.git" -prune -o -name node_modules -type d -prune -print0)

	snapshot "$path" > "$(base_file "$path")"
	local empty
	empty=$(git -C "$path" submodule status 2> /dev/null | awk '/^-/ {print $2}' | tr '\n' ' ')
	[ -n "$empty" ] && echo "worktree.sh: these submodules are empty in the worktree: $empty" >&2
	echo "$path"
}

patch() {
	local path=$1
	[ -f "$(base_file "$path")" ] || die "$path was not made by worktree.sh create"
	local tree index
	tree=$(snapshot "$path")
	git -C "$path" diff --binary "$(cat "$(base_file "$path")")" "$tree"
}

remove() {
	local path=$1 force=${2:-}
	path=$(realpath "$path")
	local main
	main=$(main_of "$path")
	[[ $path == "$main.worktrees/"* ]] || die "$path is not under $main.worktrees/, so it is not removed"
	if [ "$force" != --force ] && [ -n "$(patch "$path")" ]; then
		die "$path has changes. Collect them with \`worktree.sh patch $path\`, then rerun with --force"
	fi
	git -C "$main" worktree remove --force "$path"
	rmdir "$main.worktrees" 2> /dev/null || true
}

[ $# -ge 2 ] || die "usage: worktree.sh create <name> [options] | patch <path> | remove <path> [--force]"
command=$1
shift
case $command in
create) create "$@" ;;
patch) patch "$@" ;;
remove) remove "$@" ;;
*) die "unknown command $command" ;;
esac
