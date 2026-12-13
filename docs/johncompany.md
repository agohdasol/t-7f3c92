# John Company: Second Edition

The library entry `johncompany` loads the self-contained revision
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
display together. Phone navigation separates the board, family, public market,
opponents and records. Objects on the board open their details and currently
legal choices. Choices have a confirmation preview, an optional quick mode,
an unpaginated full list and step undo. Shared-device human games conceal
private information during handoff. AI can be paused or stepped.

## Sources and terminology

Rules and factual component data were checked against Wehrlegig's official
second-edition rulebook and full print-and-play kit linked from the
[publisher page](https://wehrlegig.com/products/john-company-second-edition).
The board drawing, interface and Korean effect paraphrases are original to this
app; no publisher scans are included. English office/card names remain in the
detail views. An official Korean terminology list was not available during
implementation, so these Korean names have not been claimed as the publisher's
approved translation.

## Verification

Run `node tests/johncompany-engine.test.cjs` from the deployed repository root.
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
