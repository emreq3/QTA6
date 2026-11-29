# Accessibility (what is tested, what is not)

Built and automatically checked in three engines (`e2e/a11y.cjs` axe-core scan, `e2e/a11y_tree.cjs`, `e2e/keyboard.cjs`, `e2e/responsive.cjs`; earlier full audit in `docs/phase5_accessibility.md`):

* complete keyboard play, visible focus, skip link, `inert` on content behind the opening and behind dialogs;
* reduced motion (system setting or Settings) keeps the opening's order with still screens; "Always skip the intro";
* large-text option; contrast checked on the light Vice City Classic theme;
* names and states for the map districts, progress bars, timers (`role="timer"`), stars (`aria-label`), the loading bar (`aria-valuetext` says "Preparing the game: n of 4 resources ready" when it is waiting);
* meaning never by colour alone (icons and text beside colours);
* sound is optional, off by default, never required to play; all sound is synthesised.

Added in this session: Share Game and the save-file panel (labelled controls, `role="status"` messages, a confirmation dialog with a labelled radio group), the slow-chunk message, deep links that open screens through the same labelled UI.

**Not done, and not claimed:** no test with a screen reader (NVDA, JAWS, VoiceOver, TalkBack), no test on physical phones or tablets, no human accessibility review. The isometric map, Q-PHONE and mini-game shells of the Phase VI design do not exist; each would need the same keyboard, focus and text alternatives (the 2D map stays as the accessible fallback).

## Second Phase VI iteration

* The axe audit (`e2e/a11y.cjs`) now also scans Challenge Mode, Share Game, a circuit puzzle (A5), Q-PHONE (home and Contacts) and the New Game dialog (46 screens in two viewports). It found and I fixed: low contrast of the Quick Demo caption on the new menu, and a heading-level skip in Q-PHONE.
* **A measurement fix, stated plainly:** earlier audits sometimes reported dozens of colour-contrast nodes on Settings, Credits and the Sandbox and sometimes none. The cause was that axe measured a half-transparent frame during the screen's fade-in. The audit now waits 450 ms before scanning; after that the contrast results are stable. Earlier recorded numbers were therefore partly artefacts, not proof that those screens were fine.
* Remaining known finding: 2 touch targets on the mobile Codex are under 24 px (axe `target-size`), present before this iteration.
* The top bar gained a Q-PHONE button; on 320-pixel-wide screens its spacing was tightened so that nothing overflows (the responsive audit passes at 10 viewports).
* The New Game dialog's avatars are a labelled radio group (keyboard-operable); the name field is a labelled input. Q-PHONE is a labelled complementary region, closes with Escape and is full-width on narrow screens.
* Still not done: a screen-reader test, a physical-device test, an accessible alternative for the (not yet built) isometric map.

## Third Phase VI iteration (D7, D12, M11, M12, O5, O7)

* The axe audit now also scans the five new workspaces before and after a run (hardware shortage O5, efficient factory O7, alarm triage D7, three grids D12, measurement days M11, island stations M12): **68 screens in two viewports, no violations** in Chromium. The new workspaces use labelled `select` controls, `fieldset`/`legend` groups per system or per suspect, labelled radio groups for the triage, a polite live region for the shared-budget line, a text alternative for every table, and the fault diamonds on the circuit have `<title>` text (the same information is in the suspect list).
* **A real defect found by that audit, and fixed:** on a 390-pixel-wide screen the Codex opened scrolled down (the menu's scroll position was inherited), so its tabs sat under the sticky top bar and failed axe's *target-size* rule. The application never reset the scroll position when a screen changed; it does now for every overlay and for the main screens (menu, map, briefing, result), not while a mission is being played. The audit also asserts that each overlay opens at the top (`scroll position not reset` would be reported). The defect is older than this iteration; it appeared as soon as the menu button was low enough on the page to scroll.
* Still **not** tested: screen readers, physical devices, human users, WCAG conformance (automated tools find only part of the problems).
