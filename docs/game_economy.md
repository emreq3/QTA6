# Game economy

**Principle (rule for every future change): no pay-to-win, no loot boxes, no random rewards, no real-money anything, no timers that punish, no hidden multipliers.** Everything that can be earned is a deterministic function of what the player actually did, and can be recomputed from the save.

| Currency / score | Status | What it is |
|---|---|---|
| **Credits (mission ledger)** | **built** | each mission has a credit budget; shots, qubits, ancillas and circuit runs are priced (`credit_prices` in the data) and the ledger refuses what the budget cannot pay. This is the scientific resource accounting the brief calls *Quantum Credits*: it models the cost of using a device, and it is per mission. It never converts into anything else. |
| **Quantum XP** | **built** | 20 / 35 / 55 base by difficulty, +10 per star, +10 for a finished optional timed challenge; recomputed from the save; replays never count twice |
| **Levels** | **built, 9** | Intern → Quantum Savior (0 … 1800 XP); the top level is reachable (maximum XP is computed from the data) |
| **Badges** | **built, 14** | each earned by something the player did in the simulations |
| **Stars** | **built** | three axes per mission: accuracy, resource efficiency (≤ 75 % of the credit budget), problem solving (≤ 3 runs) |
| **City Tokens** (cosmetic) | **not built** | planned as a deterministic by-product of restoration, spendable only on cosmetics (avatar and map accents); never on hints, budgets, extra runs or anything that changes a result |
| 10th level | **not built** | a tenth level would extend the table above without moving any existing threshold |

Not planned, and refused if proposed: leaderboards with remote scores (there is no server; Challenge Mode, if extended, keeps **local** records only and says so), purchases, energy/stamina limits, daily-login rewards.
