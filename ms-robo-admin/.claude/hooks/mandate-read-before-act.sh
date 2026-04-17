#!/usr/bin/env bash
# SessionStart hook: injects a mandate reminding Claude to consult CLAUDE.md
# and the relevant master-plan doc BEFORE doing any work in this repo.
set -euo pipefail

PROJECT_ROOT="${CLAUDE_PROJECT_DIR:-$(pwd)}"
cd "$PROJECT_ROOT"

PLANS=$(find tasks -type f -name "*.md" 2>/dev/null | sort | sed 's|^|- |')
[ -z "$PLANS" ] && PLANS="  (no plan files found under tasks/)"

jq -n --arg plans "$PLANS" '{
  hookSpecificOutput: {
    hookEventName: "SessionStart",
    additionalContext: (
      "<project-mandate>\n" +
      "BEFORE doing ANY work in this repo (implementation, planning, answering), you MUST:\n" +
      "1. Read CLAUDE.md at the project root — Clean Architecture + CQRS + NestJS conventions, bun package manager, path aliases, exception rules.\n" +
      "2. If the request relates to an existing master plan, read that plan file FIRST. Available plans under tasks/:\n" +
      $plans + "\n\n" +
      "Do NOT propose implementation, edit code, or run shell commands until you have consulted CLAUDE.md and the relevant plan (if any).\n" +
      "When the user asks to design/spec a NEW feature, invoke the master-plan skill.\n" +
      "</project-mandate>"
    )
  }
}'
