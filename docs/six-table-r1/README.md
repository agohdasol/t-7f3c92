# Six table layouts

Six opt-in table shells: SETI, Andromeda’s Edge, Shackleton Base, Nippon: Zaibatsu, Stupor Mundi, Galactic Cruise.

- Desktop: board region 51.8% of 1440×900, public market, opponent mats, own mat/hand and context visible without page scrolling.
- Mobile: fixed five tabs, half/full bottom sheet, 44px hit targets, target focus, pinch/pan and whole-board fit.
- Actions use the original legal-action list and native runner. Pure engine copies supply previews. Confirmation is explicit; choices can be undone until the action marked “차례 마치기”.
- Native data/engine/AI scripts are byte-identical. The only change in each copied game bundle is an injected UI bridge. Saved payloads use the existing native serializers. Old revisions remain.
- The choice overview r3 file skips these six only; its existing behavior remains for other games. No original artwork or logos are added.

## Data-driven differences from the request

- Stupor Mundi’s existing engine supports 2–3 players. This is preserved. Its thin emperor strip displays completed edicts plus actual emperor values; it adds no new rule track.
- Galactic Cruise’s six engine stations are paired visually into three action zones. Docked n/3 describes occupied shipyard places, while segment/room counts and score previews are shown separately.
- Andromeda’s Edge has no numbered rounds. Its cycle report is presented after an event resolves; AI-turn summaries are also shown.
- The board-area measurement includes the module/corporation tray beneath the map. Internal panels scroll where needed.

## Validation

288 engine-backed choices, six save round trips, zero page/render errors in the recorded checks. Desktop/mobile under-12px and mobile under-44px ratios are zero. Keyboard, touch/pinch, AI summaries, privacy before alien discovery, battle visibility, and blueprint drag/click were exercised. See [validation.json](validation.json) and the [24-image comparison](index.html). These are Chrome emulation checks, not physical Samsung-device certification.

To reproduce from a repository checkout, provide Playwright/Chrome via PLAYWRIGHT_MODULE and CHROME if their default paths are unavailable:

1. node tools/build-six-ui.cjs
2. node tools/six-ui-acceptance.cjs
3. node tools/six-ui-playthrough.cjs
4. node tools/six-ui-features.cjs
5. node tools/six-ui-touch.cjs
6. node tools/six-ui-integrity.cjs

The acceptance script generates a native baseline and test save states in work/six-games-ui. The playthrough script produces the blueprint fixture used by the feature checks.

## Focus correction r2

The selected object is centered after the bottom sheet finishes changing the available board size. Whole-board fit also clears the selection, preventing automatic refocus. All six selected targets were measured inside the visible viewport after touch; fit returns to scale 1 and pinch preserves state. See [focus-validation-r2.json](focus-validation-r2.json).
