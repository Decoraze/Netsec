# Brief for a grader agent

Working directory: the folder that holds this file (`.../friendtests/tests`). Everything is local; no network.

You grade what an offline config tool printed for practice exam scenarios of a Cisco rack practical
(IOS-XE 17.12 switches, C8200L routers, ASA 9.20 firewall: REAL hardware, not Packet Tracer).

Read first: `grading-rules.md`, `lab-errata.md`, `RACK-FACTS.md` (forms proven on the real rack: never a bug),
`lab-text-map.md` (which lab teaches what). Lab text: `../lab-text/*.txt` (file names differ from the map; grep
by lab number). If a lab you need is missing there, use the Projects tool (`project_search`, then `project_read`
of the lab PDF, e.g. "Lab3.2Ex - AAA Part 1 Authentication.pdf") if you have it; otherwise say "lab text not
available" and judge from Cisco IOS-XE / ASA syntax you are sure of.

For each scenario in your list:
- Read `scenarios/<name>/paper.md` (all parts) and `solutions/<name>/builder.txt` (and `notes.md`, the
  builder's own notes). For a scenario with a "TO UPDATE" part, the student pastes only that part: grade it.
- Apply grading-rules.md. Ignore the TEST STEPS / proof rows except for rule 8 when a check is plainly wrong.
- For every finding give: rule number + name, device, the exact line (or "missing: ..."), why, and ONE class:
  - TOOL-BUG: the tool's output is wrong and would break the network on the rack or lose marks; a student using
    the tool would not catch it.
  - HAND: the student must tick or type something the tool cannot do by itself (a GAP). Say how hard it is.
  - PAPER: the scenario's own expectation is debatable, contradicts RACK-FACTS, or is a planted trick the
    tool handles acceptably another way. Explain.
  - FLUFF: cosmetic or harmless extra (e.g. a VLAN created on a switch that does not need it), unlikely to cost
    marks.
  - Impact: HIGH (network does not work / defence missing), MED (likely mark loss), LOW.
- Be strict but fair: two different valid ways to meet the paper are not a bug. Do not report the same root
  problem twice.
- Write `solutions/<name>/grade.md` with PASS/FAIL (FAIL only if there is a TOOL-BUG or a HIGH HAND item),
  the findings, and the hand steps the student must repeat.

Final reply: per scenario one line `<name> | PASS/FAIL | TOOL-BUG n | HAND n | PAPER n | FLUFF n`, then a
de-duplicated list of TOOL-BUG findings across your scenarios (root cause, scenarios affected, impact, the
smallest fix you would suggest in plain words).
