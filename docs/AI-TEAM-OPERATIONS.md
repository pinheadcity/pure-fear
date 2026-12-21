# PURE FEAR — Four-agent operating procedure

**Operating mode:** High autonomy  
**AI API spend ceiling:** $0/month  
**Coordinator:** `tools/ai-team/`  
**Workflow:** `.github/workflows/ai-team-free.yml`  
**Source of truth:** GitHub repository and reviewed pull requests

## Reality of free multi-agent operation

The four consumer chat products do not become one shared agent runtime simply by writing a prompt. Their web interfaces are independent, and consumer subscriptions do not automatically grant API access. A fully automated API-to-API loop for all four providers cannot responsibly be promised at $0: API prices, free quotas, eligibility, and rate limits vary, and some providers may have no generally available free API allowance.

PURE FEAR therefore uses a no-API coordinator. It generates identical-context, role-specific work packets for ChatGPT, Claude, Gemini, and Grok; GitHub holds the shared source of truth; pull requests and CI provide an auditable handoff. The human owner transfers packets/results between free web interfaces. No API key is needed.

## Team responsibilities

- **ChatGPT — lead producer/integrator:** milestone decomposition, architecture, acceptance criteria, integration and final synthesis.
- **Claude — Unity engineering:** focused Unity 6 C# implementation, XR correctness, code review and test evidence.
- **Gemini — visual development:** environment/lighting/creature/audio direction, implementation briefs and asset/license research.
- **Grok — adversarial QA:** independent review, defect discovery, reproduction steps, fear-design critique and release blockers.

## First milestone

The first implementation milestone is the hospital-to-coffin vertical slice. Do not expand the level count until the opening experience is coherent, performant, frightening, and testable on Quest 3. Keep the existing narrative foundation and scripture-reading feature. Preserve the browser prototype as reference material.

## Routine cycle

1. Generate packets with the local runner or GitHub Actions workflow.
2. Assign each agent a separate task and branch. Never permit concurrent edits to the same files without an explicit owner.
3. Require focused pull requests or documented visual/QA deliverables.
4. Run repository checks. Unity editor/build/device tests must be run in an actual supported environment; CI cannot imply those tests occurred.
5. Obtain independent engineering and adversarial review.
6. The lead integrator resolves conflicts and documents remaining risks.
7. The project owner approves every merge to `main`, release, purchase, paid service, license acceptance, or irreversible action.

## Guardrails

- Never store secrets in Git, issues, prompts, artifacts, or chat.
- No paid API calls, paid assets, or paid services under the $0 budget.
- No auto-merge to `main` and no automatic release publishing.
- No deletion or broad refactoring without a specific reviewed task.
- No fabricated test results, performance figures, device compatibility, or asset licenses.
- Use licensed assets only and record source, license, attribution requirements, and modifications.
- Keep player comfort options, pause/exit, and accessibility considerations in scope.
- Treat generated agent reports as claims requiring verification, not proof.

## What this setup does not do

It does not silently log into provider websites, bypass their limits, or run all four models in the background. That would require supported provider automation and, in some cases, paid APIs. The free coordinator handles task generation, role separation, repository validation and artifact packaging; the model work itself is performed through each provider's available free interface.
