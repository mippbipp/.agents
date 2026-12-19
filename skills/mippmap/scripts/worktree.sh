#!/usr/bin/env bash
# Gives a subagent its own git worktree, collects what it changed, and removes the worktree.
# ../worktrees.md says when to use each command and option.
#
#   worktree.sh create <name> [--repo <dir>] [--base <ref>] [--branch <branch>] [--carry]
#   worktree.sh patch <path>
#   worktree.sh remove <path> [--force] [--discard-scratch]
#   worktree.sh list [--repo <dir>]
#
# remove refuses, even with --force, while a process has its working directory in the worktree, and while
# .scratch/ or backups/ in it holds files. Copy those files out, or add --discard-scratch to delete them.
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
	local tree
	tree=$(snapshot "$path")
	git -C "$path" diff --binary "$(cat "$(base_file "$path")")" "$tree"
}

# Prints the number of changed files: since create for a worktree it made, otherwise uncommitted and untracked files.
changes() {
	if [ -f "$(base_file "$1")" ]; then
		patch "$1" | grep -c '^diff --git' || true
	else
		git -C "$1" status --porcelain | grep -c . || true
	fi
}

# Prints one tab-separated row per worktree under <main>.worktrees/, oldest first: the path, its age in days, the
# number of changed files, the branch or "detached", and whether that branch's tip is in the main checkout's HEAD.
list() {
	local repo=.
	[ "${1:-}" = --repo ] && repo=$2
	local main path age branch merged
	main=$(main_of "$repo")
	printf 'path\tdays\tchanged\tbranch\tmerged\n'
	git -C "$main" worktree list --porcelain | sed -n 's/^worktree //p' | while IFS= read -r path; do
		[[ $path == "$main.worktrees/"* ]] || continue
		if [ ! -d "$path" ]; then
			printf '%s\t-\t-\t-\tmissing, run git worktree prune\n' "$path"
			continue
		fi
		age=$((($(date +%s) - $(stat -c %Y "$(git -C "$path" rev-parse --absolute-git-dir)"/HEAD)) / 86400))
		branch=$(git -C "$path" branch --show-current)
		merged=-
		if [ -n "$branch" ]; then
			git -C "$main" merge-base --is-ancestor "$branch" HEAD && merged=yes || merged=no
		fi
		printf '%s\t%s\t%s\t%s\t%s\n' "$path" "$age" "$(changes "$path")" "${branch:-detached}" "$merged"
	done
}

# Prints "<pid> <command line>" for each process whose working directory is $1 or inside it, found through
# /proc/*/cwd. Skips this script and the commands it runs; the caller's shell is listed.
processes_in() {
	local proc pid cwd walk
	for proc in /proc/[0-9]*; do
		pid=${proc#/proc/}
		cwd=$(readlink "$proc/cwd" 2> /dev/null) || continue
		[[ $cwd == "$1" || $cwd == "$1/"* ]] || continue
		walk=$pid
		while [ "$walk" -gt 1 ] && [ "$walk" != "$$" ]; do
			walk=$(sed -n 's/^PPid:[[:space:]]*//p' "/proc/$walk/status" 2> /dev/null) || break
			[ -n "$walk" ] || break
		done
		if [ "$walk" != "$$" ]; then
			printf '%s %s\n' "$pid" "$(tr '\0' ' ' < "$proc/cmdline" 2> /dev/null)"
		fi
	done
}

remove() {
	local path= force= discard=
	while [ $# -gt 0 ]; do
		case $1 in
		--force) force=1 ;;
		--discard-scratch) discard=1 ;;
		-*) die "unknown option $1" ;;
		*) [ -z "$path" ] || die "remove takes one path"; path=$1 ;;
		esac
		shift
	done
	[ -n "$path" ] || die "usage: worktree.sh remove <path> [--force] [--discard-scratch]"
	path=$(realpath "$path")
	local main
	main=$(main_of "$path")
	[[ $path == "$main.worktrees/"* ]] || die "$path is not under $main.worktrees/, so it is not removed"

	local users
	users=$(processes_in "$path")
	[ -z "$users" ] || die "these processes are using $path, so it is not removed, even with --force. Wait for them or stop them, or run this command from outside the worktree:
$users"

	if [ -z "$discard" ]; then
		local kept
		kept=$(find "$path/.scratch" "$path/backups" -type f 2> /dev/null | head -n 11 || true)
		if [ -n "$kept" ]; then
			local shown
			shown=$(echo "$kept" | head -n 10)
			[ "$(echo "$kept" | wc -l)" -le 10 ] || shown="$shown
..."
			die "$path has files in .scratch/ or backups/, which are gitignored, so they were made in the worktree and would be deleted, even with --force:
$shown
Copy them to the main checkout, for example \`mkdir -p $main/.scratch && cp -r $path/.scratch/. $main/.scratch/\` (and the same for backups), or rerun with --discard-scratch to delete them"
		fi
	fi

	if [ -z "$force" ] && [ "$(changes "$path")" != 0 ]; then
		die "$path has changes. Collect them with \`worktree.sh patch $path\` or \`git -C $path diff\`, then rerun with --force"
	fi
	git -C "$main" worktree remove --force "$path"
	rmdir "$main.worktrees" 2> /dev/null || true
}

[ $# -ge 1 ] || die "usage: worktree.sh create <name> [options] | patch <path> | remove <path> [--force] [--discard-scratch] | list [--repo <dir>]"
command=$1
shift
case $command in
create) create "$@" ;;
patch) patch "$@" ;;
remove) remove "$@" ;;
list) list "$@" ;;
*) die "unknown command $command" ;;
esac
