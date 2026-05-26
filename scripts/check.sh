#!/usr/bin/env bash
set -euo pipefail

echo "QuickVet Pro foundation check"
test -f AGENTS.md
test -f README.md
test -d docs
test -d specs
test -d src/modules
test -d tests/clinical-safety
test -d .codex/agents
echo "Foundation files found."
