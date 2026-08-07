# Task: microfrontend-adaptation

Title: Tetris microfrontend adaptation
Branch: feature/microfrontend-adaptation

## Story

embed anywhere · same start/restore menu · transparent chrome · gameplay parity · CORS for embedded server calls

## Outcome

Target: main
Pushed branch: feature/microfrontend-adaptation (origin, commit 1c01296)

## Process

Describe wrote the Gherkin story: embed in an arbitrary host page, Castlemill allowed but not required, blank/background areas transparent, gameplay unchanged.

Spec (spec-maker) turned that into requirements: embed anywhere with the simplest approach, menu parity for start/restore, transparent chrome outside the game UI, gameplay and render parity, embedded server access (CORS) for restore/load across origins, and standalone preserved. Constraints: no-commit, no-new-deps.

Subtasks (subtask-maker) produced 12 checklist items spanning delivery, transparency, menu and gameplay parity, and three explicit verification items.

Execute completed and checked off all 12 subtasks.

Review was jumped (side_effects log, 2026-08-06T19:31:28Z, no artifact) rather than run through sheep-review.

Sync committed and pushed the feature branch; origin/feature/microfrontend-adaptation is at 1c01296, "Add embed mode support: transparent host areas, CORS, embed host example."

## Suggestions

- **Review**: review was jumped, not actually run. Given the change touches CORS and cross-origin server access, run sheep-review before integrate.
- **Orchestration**: Castlemill-specific embedding was explicitly out of scope for this task (spec assumptions/scope.out). File a follow-up task to embed in Castlemill and verify end-to-end parity.
