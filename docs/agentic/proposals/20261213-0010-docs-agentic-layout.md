# CH-10: Organise the docs in Capra's docs/agentic layout

Status: Proposed

## Problem

The harness on main now has the docs/agentic layout, and the admin wants Goat Run's docs organised to match.

## Proposal

Docs only. No game behaviour changes.

### Already written with this proposal

- [[spec]]: what the game does today, drawn from the shipped proposals (CH-1 to CH-8) and the code. Where a proposal and the code differ through later changes (bolts, "shoot", "Spread shot", three checkpoints), the spec follows the code.
- [[ontology]]: Term, Identifier, Meaning.

### Proposals move

`git mv` each file to `docs/agentic/proposals/`, then remove `docs/proposals/`. In the name, the date is the day the proposal was first committed and `xxxx` is the change number in four digits.

| From `docs/proposals/` | To `docs/agentic/proposals/` |
|---|---|
| `CH-1-playable-goat-run.md` | `20261212-0001-playable-goat-run.md` |
| `CH-2-best-score-in-localstorage.md` | `20261213-0002-best-score-in-localstorage.md` |
| `CH-3-pixel-art-redraw.md` | `20261213-0003-pixel-art-redraw.md` |
| `CH-4-chiptune-soundtrack-and-effects.md` | `20261213-0004-chiptune-soundtrack-and-effects.md` |
| `CH-5-livelier-gameplay.md` | `20261213-0005-livelier-gameplay.md` |
| `CH-6-mobile-touch-controls.md` | `20261213-0006-mobile-touch-controls.md` |
| `CH-7-ninja-goat-shurikens-and-share.md` | `20261213-0007-ninja-goat-shurikens-and-share.md` |
| `CH-8-full-screen-on-mobile.md` | `20261213-0008-full-screen-on-mobile.md` |

- Each gets a line `Status: Shipped` under its title.
- Content stays as written. The only other edits are link targets, so they still resolve: `../brief.md` becomes `../../brief.md`, and links to other proposals (Markdown and `[[...]]`) take the new names.
- If CH-9 has reached main by the time of the build, move it the same way (`0009`) and bring the spec and ontology up to date with what it built. If not, leave it to CH-9.
- When CH-10 ships, its own Status becomes `Shipped`.

### Loose notes

`sound.md`, `raids.md`, `touch-layout.md`, `merging-ninja-goat-with-touch.md` and `fullscreen.md` hold know-how for whoever changes the game, not behaviour (the behaviour in them is now in the spec). They move to `docs/agentic/notes/`, under the same names, as vault notes, so that the top of `docs/` holds only `brief.md`, `index.md` and folders (admin feedback). `fullscreen.md` is not in the change's list but is the same kind of note. In each, point the `[[CH-...]]` links at the new proposal names.

### Index, README, CLAUDE.md

- `docs/index.md`: link the five notes in `agentic/notes/` with `[[...]]`, one line each saying what it holds. The proposals line says they are changes proposed and shipped, each with a Status, and `agentic/decisions/0001-built-by-a-capra-team` is linked.
- `docs/agentic/proposals/README.md`: a shipped proposal stays here, with `Status: Shipped`, once its lines are in spec.md. Add the naming rule: date and four-digit change number.
- `README.md`: replace the paragraph listing each old proposal with links to `docs/agentic/spec.md`, `docs/agentic/ontology.md`, `docs/agentic/proposals/`, `docs/index.md` and `docs/brief.md`.
- `CLAUDE.md`: say that behaviour is in `docs/agentic/spec.md`, words in `docs/agentic/ontology.md`, changes in `docs/agentic/proposals/`, notes for whoever changes the game in `docs/agentic/notes/`, and checklists in `docs/agentic/practices/`; the brief stays `docs/brief.md`.

## Out of scope

- Any change to `src/`, `index.html`, `style.css` or `test/`.
- Renaming or editing the brief.
- Mockups, practices, decisions and the harness under `.claude/`.
- Rewriting what the old proposals say.

## Tests

No new test file: the change is docs only. Each of these is checked by command or by reading, in build and in test:

| Check | Proves |
|---|---|
| `node --test` | All tests still pass (241 before this change) |
| `git diff --stat main -- src test index.html style.css` is empty | No game code changed |
| The top of `docs/` holds only `agentic/`, `mockup/`, `brief.md` and `index.md` | No loose notes |
| `docs/proposals` does not exist; `docs/agentic/proposals/` holds the files in the table, each with a Status line | The move is complete |
| `git diff -M main -- docs/agentic/proposals docs/proposals` shows renames whose only changes are the Status line and link targets | Content is kept |
| Every `[[link]]` and relative Markdown link in `docs/`, `README.md` and `CLAUDE.md` names a file that exists | Nothing points at an old place |
| No match for `docs/proposals` outside the proposals' own text | README and CLAUDE.md point at the new places |
| `git diff main -- docs/brief.md` is empty | The brief is untouched |
| Each spec section and ontology identifier is read against `src/` | The spec invents nothing |
