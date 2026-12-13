# CH-13: Drop the brief and the index; one spec

- Status: Draft
- Author: Theo, Architect
- Spec sections touched: the opening line, Scope (new), Where to read more (new), and missing detail lines in the behaviour sections

## Problem

The admin asked: "can we drop docs/brief.md and docs/index.md? make sure you reflect it in spec.md, collapse all spec". This request replaces the earlier rule that the brief is kept and never renamed.

## Verified facts

Checked on this branch at commit 80b0ed3.

- `docs/agentic/spec.md` already holds the behaviour (CH-10), but not the brief's problem, audience, outcomes, scope or constraints.
- `git grep` for `brief` and `index.md`: links or paths to the two files are in `CLAUDE.md`, `README.md`, decision 0001, the notes `fullscreen.md` and `touch-layout.md`, and proposals 0001 to 0010. Nothing in `src/`, `test/`, `index.html` or the mockups points at either file.
- `docs/vision/vision.md` cites "the brief" and still lists sound and touch controls as "Not now", though both shipped.
- `node --test`: 247 tests pass.
- CH-11 and CH-12 are listed as shipped but are not on this branch or on `main` here. Their branches change `spec.md`, and CH-12 also changes `index.md`, decision 0001 and the proposals folder.

## Proposal

Docs only. No game behaviour changes.

### Written with this proposal

`spec.md` now stands alone: the Scope section carries the brief as it last stood (sound and touch in scope), "Where to read more" carries the index's links, and the behaviour sections gain shipped detail they did not say. Those detail lines are CH-12's wording, so the two changes agree where they meet. The ontology does not change: no new term.

### For the build

Do this on the tree as it is after Capra merges `main`. The rules apply to whatever is there.

- Delete `docs/brief.md` and `docs/index.md`.
- `CLAUDE.md`: replace "The brief is docs/brief.md." with "The source of truth for scope is docs/agentic/spec.md."
- `README.md`, under Docs: drop the Index and Brief bullets; the Spec bullet becomes "what the game is for, its scope, what it does today, and where the notes are".
- Decision 0001: the source of truth for scope is `docs/agentic/spec.md` (changed by CH-13 at the admin's request). No path to the brief stays in it.
- Notes: in `fullscreen.md` and `touch-layout.md`, take out `[[brief]] and`.
- Proposals: turn each link to the brief (`[...](../../brief.md)`, `[[brief]]`) into plain words, "the brief". Plain-text mentions of the two paths in past proposals stay: they record what was true then. No proposal is deleted or restored.
- `docs/vision/vision.md`: "what the brief scopes" becomes "what [[spec]] scopes", and the Not now list becomes the two lines of the spec's Out of scope.
- If `main` has brought more: keep the lines it added to `spec.md` (CH-11's result card replaces the copy-only Share result lines, and `README.md` and the ontology follow it), move any new link in `index.md` into "Where to read more", and fix any new link to the brief the same way.
- When CH-13 ships, its Status becomes `Shipped`.

## Spec change

Already made in `docs/agentic/spec.md`; `git diff main -- docs/agentic/spec.md` is the contract. It adds no behaviour that is *(not built yet)*.

## Tests

- Unit: no new test file, as no code changes. `node --test` still passes.
- End to end: a reader finds scope, behaviour and links to the notes in `spec.md` alone.

| Check | Proves |
|---|---|
| `docs/brief.md` and `docs/index.md` do not exist | Both are dropped |
| Every `[[link]]` and relative Markdown link in `docs/`, `README.md` and `CLAUDE.md` resolves to a file | No broken links |
| `grep -rnE '\[\[(brief\|index)\|(brief\|index)\.md\)' docs README.md CLAUDE.md`, leaving out this proposal, finds nothing | No link to either file is left |
| `CLAUDE.md`, `README.md`, the decisions, notes and vision name neither path | Only history mentions them |
| Every bullet of `git show main:docs/brief.md` is in the spec's Scope section or behaviour | Nothing of the brief is lost |
| Each added behaviour line is read against `src/` and `test/` | The spec invents nothing |
| `git diff --stat main -- src test index.html style.css` is empty | No game code changed |

- Mockup: none. A person playing sees no change.

## Out of scope

- Any change to the game, its tests or the mockups.
- Deleting or rewriting past proposals.
- The harness under `.claude/`: its agent files quote the brief inline, link to neither file, and still say "never rename the brief" and that the brief is the source of truth. Capra owns them.

## Open questions

- CH-12's branch adds a decision to delete shipped proposals, while this change keeps them as history. CH-13 deletes none either way; whoever merges CH-12 settles it.
