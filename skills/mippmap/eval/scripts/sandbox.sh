#!/usr/bin/env bash
# Runs one replicate in a bubblewrap sandbox with its own OpenCode server. Each prompt file starts one session, and
# all sessions run at once against the same checkout.
#
# Usage: sandbox.sh <run-dir> <repo-dir> <skills-dir> <model> <prompt-file>...
#
# Inside the sandbox:
#   - <repo-dir> is mounted where the candidate expects the repository, ~/conf.nix by default (EVAL_REPO_MOUNT).
#   - <skills-dir> is mounted read-only over <repo>/modules/llm/.agents, where ~/.agents resolves (EVAL_SKILLS_MOUNT
#     overrides it), so the candidate sees only that arm's skills.
#   - The rest of HOME is a throwaway overlay. ~/.ssh, ~/.config/gh, ~/.local/share/browse, /run/user and the OpenCode
#     database are empty, so a candidate can't push, act on GitHub as the user, drive the browser or read other sessions.
#   - ~/.local/share/kiro-cli stays writable, because the Kiro provider refreshes its token there.
#   - /tmp/opencode is <run-dir>/tmp, shared by all sessions and kept for the audit.
#   - ~/opencode.json sets web search to "random", as the user's database does, because a headless run
#     cancels the provider prompt.
#
# Writes <run-dir>/<n>/events.jsonl, export.json, stderr.txt and exit for the nth prompt. EVAL_AGENT picks the agent,
# EVAL_TIMEOUT the per-session limit in seconds (default 3600), and BWRAP the bubblewrap binary.
set -euo pipefail

run=$(realpath "$1")
repo=$(realpath "$2")
skills=$(realpath "$3")
model=$4
shift 4
mount=${EVAL_REPO_MOUNT:-$HOME/conf.nix}
skills_mount=${EVAL_SKILLS_MOUNT:-$mount/modules/llm/.agents}
limit=${EVAL_TIMEOUT:-3600}
agent=${EVAL_AGENT:+--agent $EVAL_AGENT}
bwrap=${BWRAP:-$(command -v bwrap || echo "$(nix build --no-link --print-out-paths nixpkgs#bubblewrap)/bin/bwrap")}
port=$((4300 + RANDOM % 600))
model_id=${model#*/}
model_id=${model_id%%#*}

mkdir -p "$run/tmp" "$run/.session"
n=0
for prompt in "$@"; do
	n=$((n + 1))
	mkdir -p "$run/$n"
	cp "$prompt" "$run/.session/prompt-$n.md"
done

cat > "$run/.session/start.sh" <<EOF
set -u
cd '$mount' || exit 90
printf '{"\$schema": "https://opencode.ai/config.json", "websearch": {"provider": "random"}}\n' > "\$HOME/opencode.json"
opencode serve --hostname 127.0.0.1 --port $port > /tmp/serve.log 2>&1 &
server=\$!
for _ in \$(seq 1 100); do grep -q 'server password' /tmp/serve.log 2>/dev/null && break; sleep 0.2; done
OPENCODE_PASSWORD=\$(grep -oP 'server password \K\S+' /tmp/serve.log | head -1)
export OPENCODE_PASSWORD
for _ in \$(seq 1 150); do
	opencode api --server http://127.0.0.1:$port get /api/provider 2>/dev/null | grep -q '"$model_id"' && break
	sleep 0.2
done
one() {
	out=/tmp/.run/\$1
	timeout $limit opencode run --server http://127.0.0.1:$port --format json --auto $agent -m '$model' \
		"\$(cat /tmp/.run/.session/prompt-\$1.md)" > \$out/events.jsonl 2> \$out/stderr.txt
	echo \$? > \$out/exit
	session=\$(grep -m1 -oP '"sessionID":"\K[^"]+' \$out/events.jsonl | head -1 || true)
	if [ -n "\$session" ]; then
		opencode api --server http://127.0.0.1:$port get "/api/experimental/session/\$session/export" > \$out/export.json 2>> \$out/stderr.txt
	fi
}
for i in \$(seq 1 $n); do one \$i & done
wait \$(jobs -p | grep -v "^\$server\$")
sqlite3 -readonly "\$HOME/.local/share/opencode/opencode.db" \
	"select key, value from kv where key like 'plugin:%:credits/%'" > /tmp/.run/credits.txt 2> /dev/null || true
kill \$server
EOF

"$bwrap" \
	--ro-bind / / --dev /dev --proc /proc --tmpfs /tmp \
	--overlay-src "$HOME" --tmp-overlay "$HOME" \
	--tmpfs "$HOME/.local/share/opencode" --tmpfs "$HOME/.ssh" --tmpfs "$HOME/.config/gh" --tmpfs "$HOME/.local/share/browse" \
	--bind "$HOME/.local/share/kiro-cli" "$HOME/.local/share/kiro-cli" \
	--tmpfs "/run/user/$(id -u)" \
	--bind "$repo" "$mount" \
	--ro-bind "$skills" "$skills_mount" \
	--bind "$run/tmp" /tmp/opencode \
	--bind "$run" /tmp/.run \
	--die-with-parent \
	bash /tmp/.run/.session/start.sh
