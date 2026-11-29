# City restoration system

**Status: first version built** (`frontend/src/restoration.ts`, shown on the city map; tests in `frontend/tests/restoration.test.tsx`).

## Definition

Restoration says how much of the city's quantum network works again. It is **derived from the save every time it is shown**; nothing extra is stored, so the same save always gives the same number, it cannot drift, and a replay cannot farm it.

* A mission is worth up to **100 points**: **70** for solving it and **10 per star** (accuracy, efficiency, problem solving; a solved mission always has the accuracy star, so a solved mission is worth 80–100). An unsolved mission is worth 0.
* **District restoration** = the mean over the district's missions. **City restoration** = the mean over all missions (so districts weigh by their size).
* Replaying can raise the stars of a mission up to three and nothing else; a mission can never be worth more than 100.

## States

| State | Rule |
|---|---|
| **Critical** | restoration < 25 % |
| **Stabilizing** | 25 % ≤ restoration < 55 % |
| **Recovery** | restoration ≥ 55 % and not every mission of the district solved |
| **Restored** | every mission of the district (or of the city) solved |

## Where it is shown

The city map: a chip in the header ("City restoration 6 % · Critical", with the rule in its tooltip) and a status per district tab ("45 % Stabilizing"). Locked districts show "locked". It is not shown in the Quick Demo (which has its own six missions and never touches the campaign).

## Not built (Phase VI design)

Visual change of the map with the state (lights, colours), restoration events and cut-scenes, restoration of landmarks, the per-region audio change, the mission-preview integration and the isometric map. The mission list now has 31 entries (29 story missions and the side operations A5 and A7), so a district's percentage is the mean over all of its missions, side operations included; a district reads *Restored* when every one of them is solved. When more missions exist the same function applies unchanged: it reads the list from the data.
