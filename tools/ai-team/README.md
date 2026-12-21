# PURE FEAR — zero-cost AI team coordinator

This is the **$0/month operating mode**. It coordinates the four roles through shared task packets, GitHub branches/pull requests, and automated repository checks. It deliberately makes **no model API calls** and cannot incur model usage charges.

## Important limitation

A single prompt cannot make ChatGPT, Claude, Gemini, and Grok autonomously communicate through their consumer websites. Their web interfaces are separate products and generally do not expose a free, supported automation interface. API access is separate from consumer subscriptions; Claude and xAI API calls in particular must not be assumed free. Therefore this implementation uses each provider's normal free web interface for agent work and GitHub as the shared source of truth.

The workflow is high-autonomy in task design and review expectations, but **human handoff between free web interfaces remains necessary**. Do not add API keys or enable paid provider calls to this $0 configuration.

## Generate task packets locally

Requirements: Python 3.10+; no third-party packages.

From the repository root:

```bash
python tools/ai-team/agent_runner.py self-test
python tools/ai-team/agent_runner.py packets --milestone hospital-to-coffin
```

The four Markdown packets appear under `build/agent-packets/`. Give each packet to its named agent in its normal web interface, together with the repository URL. Ask each agent to work only on its own branch and submit a PR. The generated packet contains the shared charter, current architecture plan, role-specific assignment, and reporting requirements.

Available milestones: `hospital-to-coffin`, `unity-baseline`, `horror-review`.

## Agent handoff protocol

1. Lead producer creates a bounded task and acceptance criteria.
2. Each agent receives its own packet and works independently.
3. Code changes go to dedicated `agent/<agent-id>-<task-id>` branches and PRs. Visual/QA agents may submit documents/issues instead of code when appropriate.
4. Claude (engineering) and Grok (adversarial QA) review implementation claims independently; Gemini provides visual direction and asset provenance.
5. Lead producer resolves conflicts and checks evidence. No agent merges to `main`.
6. Human owner approves merges, releases, purchases, license acceptance, and any change that could incur cost.

## GitHub Actions

The `AI Team — Free Coordinator` workflow runs offline checks and creates downloadable task-packet artifacts. It uses only standard GitHub-hosted workflow features and Python's standard library. It does not call any AI provider.

## Zero-cost guarantees and boundaries

- API budget configured to $0; provider calls disabled.
- No secrets required, requested, or read by the coordinator.
- No automatic merge, release, billing changes, paid asset acquisition, or license acceptance.
- No claim that Unity builds or Quest hardware tests pass unless a real Unity environment/device has run them.
- GitHub Actions usage is subject to GitHub's current plan quotas. This workflow is lightweight; check account limits if they change.
- Free web-interface availability, message limits, and model access are controlled by each provider and may change.

## Agent report validation

Agents should provide a JSON report using this shape:

```json
{
  "agent_id": "claude-engineer",
  "task_id": "hospital-to-coffin",
  "summary": "What was done or recommended",
  "changed_files": ["unity/PureFear/Assets/..."],
  "tests_run": ["Exact command or test name"],
  "test_results": "Passed / failed / not run, with evidence",
  "risks": ["Known issue or unknown"],
  "recommendation": "Next action"
}
```

Validate it with:

```bash
python tools/ai-team/agent_runner.py validate path/to/report.json
```

A structurally valid report is not proof that its claims are true; inspect commits, diffs, logs, and test artifacts.
