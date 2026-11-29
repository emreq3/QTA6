# Character design (design; not implemented)

## The brief's cast and the cast that ships

| Brief | Role (proposed) | Ships today | Mapping proposal |
|---|---|---|---|
| **Alex Morgan** | the player; name and avatar chosen at New Game | the player is unnamed | new: name field and 6–8 original avatars, stored in the browser only; the save schema gains optional fields (`qta6.save/3`, or a separate `qta6.profile` key to avoid touching the save) |
| **Dr. Elena Vega** | mentor, measurement and statistics | Prof. Inés Valcourt (Academy) | replace by name; keep the text's teaching style |
| **Marcus Reed** | detection lead | Dr. Soren Vale (Neon Labs) | replace |
| **Sofia Cruz** | mitigation specialist | Mira "Dial" Castellanos (Sunset Bay) | replace |
| **Dr. Naomi Chen** | decoding and correction | Axel Ndiaye (Quantum Core) | replace |
| **Dr. Adrian Cole** | operations / final-mission commander | Capt. Brandt (Circuit Harbor) and Cmdr. Tessaly (Nexus) | merge two roles into one |
| **Q-OS** | the centre's assistant voice, hints | none (hints are unattributed) | new, text only |

**Decision made (the Phase VI brief names the cast): the shipped cast was replaced.** Implemented in `src/content/narrative.ts`: Dr. Elena Vega speaks for the Ocean District and for most of Neon Heights (D1, D3–D5), Marcus Reed for D2, D6 and the whole of Circuit Harbor, Dr. Naomi Chen for Sunset Keys, Dr. Adrian Cole for Crystal Heights, Sofia Cruz for the final mission, and Q-OS appears in Q-PHONE messages. The mission texts were kept and re-attributed; the portraits are procedural SVG (`art/index.tsx`), Q-OS is a glowing orb. The player is **Alex Morgan** by default; the first name and one of six avatars are chosen on New Game (`src/profile.ts`, stored in its own key, cosmetic only: a test shows the save is unchanged).

## Rules

* All lines are pre-written and shipped in the bundle; there is no model call and no network at play time.
* Characters narrate and hint; they never alter an outcome, a score or a credit.
* Portraits are original procedural SVG; no real person's likeness, no third-party image.
* The player's name is displayed back to the player only and is never sent anywhere.
