# John Company: Second Edition

The library entry `johncompany` loads the native release
`assets/2026-12-14-native-r52/johncompany.js` built from
`assets/2026-12-13-john-company-r1/johncompany.js`. Its stable save key and
format are `johncompany-save-v1`, with a version-1 state, undo history and UI
settings. It participates in the existing durable storage, Google continuation
and completed-game history rather than creating a second storage system.

## Playable configuration

- Three to six ordinary families, with any mixture of local humans and the
  app's heuristic AI. A single human can play with two or more AI families.
- 1710, long 1710, 1758 and 1813 scenarios.
- Family opportunities, attrition/retirement, prestige, hiring and nepotism,
  Company offices, trade, military, governors, revenue, India events,
  Parliament and deregulated firms.
- Negotiated transfers require the recipient's acceptance. Family pieces are
  substituted on share transfers; ownership changes never change the number of
  physical pieces in a family's supply. Promise cards have separate redemption
  actions. Blackmail cards have timing/reaction windows and remain private.
- The dedicated Crown automa for one/two-family games is not offered in setup.
  The app AI is not represented as the official Crown automa.

## Interface

Desktop shows the India map, Company offices/treasuries, family mat and London
display together. Phone navigation separates the board, family, public information,
opponents and records. Objects on the board open their details and currently
legal choices. Choices have a confirmation preview, an optional quick mode,
an unpaginated full list and step undo. Shared-device human games conceal
private information during handoff. AI can be paused or stepped.

## Sources and terminology

Rules and factual component data were checked against Wehrlegig's official
second-edition rulebook and full print-and-play kit linked from the
[publisher page](https://wehrlegig.com/products/john-company-second-edition).
The Korean terms follow the Hit Games 존 컴퍼니 제2판 rulebook v1.1
(pp. 3–10, 11–36 and 37–42) and the 왕실 핸드북 v1.1 voting table
(p. 16). The 25 laws and dilemmas use the voting table names. The
무역 독점 해제 vote remains a separate special session. Proper names
without a confirmed Korean spelling retain their existing labels. English
office and card names remain in detail views. The PDFs are not distributed.

Loading a pre-update v1 game refreshes saved prompts, alliance and shipyard
labels and log text, including undo snapshots. The presence of the old
alliance names identifies those snapshots without adding a save field.

## Verification

Run `node tests/johncompany-terms.test.cjs` for the glossary and v1 save checks.
Run `node tests/johncompany-engine.test.cjs` for gameplay coverage.
The dependency-free test loads the actual embedded release and checks 13 suites,
including every prestige card's acquisition/restriction path, every law's
resolution path, Company-versus-family funds, piece-preserving negotiation,
share investment, empty-Court election, blackmail cancellation and promises.

The recorded simulation matrix covers 3–6 families × four scenarios × AI/random
selection × 20 seeds: **640 completed games and 221,440 actions**, with no
exceptions, negative-resource validation failures or progress-limit failures.
This is execution coverage, not a claim that every possible rules interaction
has been proved. The two browser sizes (1440×900 and 375×812) check full-choice
counts, preview/confirmation, undo, save/reopen, dimensions and page errors.
Details are in `docs/johncompany-verification.json`.
