#!/usr/bin/env python3
"""Zero-cost, offline coordinator for the PURE FEAR four-agent workflow.

This tool never calls a model API, never reads secrets, and cannot incur API
charges. It generates role-specific task packets for use in each provider's
free web interface and validates structured agent reports.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONFIG = ROOT / "tools" / "ai-team" / "agents.json"
CHARTER = ROOT / "docs" / "AI-TEAM-CHARTER.md"
PLAN = ROOT / "docs" / "UNIFIED-PROJECT-PLAN.md"
OUT = ROOT / "build" / "agent-packets"

MILESTONES = {
    "hospital-to-coffin": (
        "Deliver a polished, testable hospital opening through the coffin escape. "
        "Keep the existing story foundation. Prioritize VR interaction, spatial audio, "
        "lighting, pacing, player comfort, and a reproducible Unity baseline."
    ),
    "unity-baseline": (
        "Make the Unity 6 project reproducible: inspect setup scripts, packages, XR "
        "configuration, generated assets, metadata, scenes, and build/test instructions."
    ),
    "horror-review": (
        "Conduct a rigorous horror-design review of the current project. Focus on "
        "anticipation, uncertainty, confinement, scale, helplessness, sound, and pacing; "
        "alternate sublime angelic terror with grotesque horror. Avoid cheap-jump-scare "
        "dependence and do not fixate on spiders."
    )
}

ROLE_BRIEF = {
    "gpt-lead": "Decompose the milestone into ordered, bounded tasks and acceptance criteria. Resolve architectural conflicts and identify integration dependencies. Do not claim implementation or tests you did not perform.",
    "claude-engineer": "Act as senior Unity 6 engineer. Inspect the actual repository before proposing edits. Make the smallest coherent code change, preserve existing work, and provide exact files changed plus tests actually run. If you cannot edit the repository, return a precise patch plan rather than pretending.",
    "gemini-visual": "Act as visual development director. Produce implementation-ready visual, lighting, spatial-composition, creature, animation, and sound direction. Identify asset licenses and provenance; do not suggest unlicensed extraction or unverified assets.",
    "grok-qa": "Act as adversarial reviewer. Try to falsify assumptions, find edge cases and regressions, and judge whether the result is genuinely frightening in VR. Provide severity, reproduction steps, evidence, and release blockers. Do not invent test results."
}

def read(path: Path) -> str:
    if not path.exists():
        raise SystemExit(f"Required project context missing: {path.relative_to(ROOT)}")
    return path.read_text(encoding="utf-8")

def packets(milestone: str) -> None:
    cfg = json.loads(read(CONFIG))
    charter, plan = read(CHARTER), read(PLAN)
    OUT.mkdir(parents=True, exist_ok=True)
    for agent in cfg["agents"]:
        aid = agent["id"]
        prompt = f"""# PURE FEAR agent task packet

**Agent:** {agent['display_name']}
**Task ID:** {milestone}
**Mode:** High autonomy, zero-dollar operating budget
**Canonical runtime:** Unity 6 / Meta Quest 3
**Canonical game project:** `unity/PureFear/`
**Reference prototype:** Three.js/WebXR at repository root; preserve it.

## Assignment
{MILESTONES[milestone]}

## Your role
{ROLE_BRIEF[aid]}

## Mandatory operating rules
- Treat the repository files below as the source of truth; inspect current code before editing.
- Work only on a dedicated branch named `agent/{aid}-{milestone}`; never commit to `main`.
- Do not overwrite another agent's work. Coordinate by limiting file ownership and reporting conflicts.
- Submit a focused pull request with a summary, changed-file list, risks, and evidence.
- Never merge to `main`, publish a release, spend money, enable paid services, accept licenses, or delete user work.
- Do not add API keys, credentials, personal data, or other secrets to source control.
- Do not claim a build, playtest, device test, or validation unless it was actually run. State blockers explicitly.
- Preserve the established story and scripture-reading feature. Check quotation accuracy, translation provenance, and licensing.
- Keep horror psychological and experiential: anticipation, uncertainty, helplessness, spatial audio, environmental storytelling, and deliberate pacing.
- The desired tonal rhythm alternates sublime/angelic cosmic terror with grotesque body horror.
- Optimize for Meta Quest 3 comfort and performance; provide comfort options and a pause/exit path.

## Shared project charter
{charter}

## Unified architecture and current audit
{plan}

## Required final report
Return a concise report with:
1. Summary and recommendation.
2. Exact files changed (or proposed changes if unable to edit).
3. Tests actually run and their results.
4. Risks, unknowns, and unresolved dependencies.
5. Asset/license provenance where applicable.
6. Suggested next task and acceptance criteria.

Do not fabricate repository access, commits, pull requests, test runs, or approvals.
"""
        dest = OUT / f"{aid}-{milestone}.md"
        dest.write_text(prompt, encoding="utf-8")
        print(f"Created {dest.relative_to(ROOT)}")
    print(f"Generated {len(cfg['agents'])} packets. No model APIs were called.")

def validate_report(path: Path) -> bool:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"Invalid report JSON: {exc}", file=sys.stderr)
        return False
    required = {"agent_id", "task_id", "summary", "changed_files", "tests_run", "test_results", "risks", "recommendation"}
    missing = sorted(required - data.keys())
    if missing:
        print("Missing fields: " + ", ".join(missing), file=sys.stderr)
        return False
    ids = {a["id"] for a in json.loads(read(CONFIG))["agents"]}
    if data["agent_id"] not in ids:
        print(f"Unknown agent_id: {data['agent_id']}", file=sys.stderr)
        return False
    for field in ("changed_files", "tests_run", "risks"):
        if not isinstance(data[field], list):
            print(f"{field} must be a JSON array", file=sys.stderr)
            return False
    if not isinstance(data["summary"], str) or not isinstance(data["recommendation"], str):
        print("summary and recommendation must be strings", file=sys.stderr)
        return False
    print(f"Report structure valid: {data['agent_id']} / {data['task_id']}")
    return True

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    p = sub.add_parser("packets", help="Generate four role-specific prompt packets offline")
    p.add_argument("--milestone", choices=sorted(MILESTONES), default="hospital-to-coffin")
    v = sub.add_parser("validate", help="Validate an agent report JSON file")
    v.add_argument("report", type=Path)
    sub.add_parser("self-test", help="Check config and required project context")
    args = parser.parse_args()
    if args.command == "packets":
        packets(args.milestone)
        return 0
    if args.command == "validate":
        return 0 if validate_report(args.report) else 1
    json.loads(read(CONFIG))
    read(CHARTER)
    read(PLAN)
    assert len(json.loads(read(CONFIG))["agents"]) == 4
    print("Coordinator self-test passed; offline mode only.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
