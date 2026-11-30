# Brief for a builder agent (acting as the student with the HTML tool)

Working directory: the folder that holds this file (`.../friendtests/tests`). Everything is local; no network.

1. Read `builder-driver.md` (how to drive the tool from node), the worked example
   `solutions/v3-t2-q2-fw-scan-pat-1c/driver.js`, and `paper-layout.md` (only to know where parts 1-4 end).
2. For each scenario in your list, in the order given:
   - Read `scenarios/<name>/paper.md` parts **1 to 4 only** (stop at the heading `## 5.`). Parts 5-8 are the
     answer key: do not read them. Do not read `answers.json` either.
   - Write `solutions/<name>/driver.js` in the shape of the worked example and run it with
     `node solutions/<name>/driver.js` (from this folder). It writes `solutions/<name>/builder.txt`.
   - Act exactly as a student would in the page: place devices, draw cables (ports from part 4), add each
     access port range of part 1/2 with `s.range`, paste part 1's question text verbatim with `s.question`,
     paste "Table Q (as printed)" rows verbatim with `s.table`, then by-hand steps (`s.hand`, `s.address`,
     `s.vlan`) only for things the two paste boxes did not do and that part 1 asks for or part 3 "Decided by
     the student" fixes. Use `s.assume()` only when part 3 leaves a link's subnet open.
   - The rack label: `session(name, '<label>', <isp>)` when the paper uses Appendix A / an ISP; `null` when it
     does not.
   - A scenario whose `answers.json` would list `after` (a Question 3 that joins earlier questions; part 1
     says so, e.g. "using the devices of Questions 1 and 2"): in ONE driver, repeat the earlier questions'
     steps (devices, cables, ranges, question, table, by-hand), then call `s.baseline()` (the student ticks
     "Show only the new lines"), then do the new question's steps, then `s.save`. builder.txt then also holds
     a "TO UPDATE" part with only the new lines.
   - Setting names: grep `../Netsec/tool/engine.js` (`function cfgDef`, `rangeDef`, `t3def`, `newState`,
     `detect`, `applyTable`). Never use `cfg.extra` (free-text box). Never edit builder.txt. Never edit the
     tool, `builder/builder-lib.js`, `scenarios/`, or another scenario's folder.
   - After running: read the TABLE lines (any `BAD` row?), the QUESTION line (what was ticked by itself), and
     WARNINGS. If a student reading them would fix something in the page (a tick, a typed value), add that
     by-hand step and run again. Stop there: do not tune the driver until the output "looks right".
   - EXPECT: reject scenarios: build them as printed, planted mistake included.
3. For each scenario write `solutions/<name>/notes.md` with: by-hand steps used (and why), BAD table rows,
   warnings, anything the paper asks for that the tool has no setting for ("GAP: ..."), and anything that
   looks plainly wrong at a glance in builder.txt (one line each, no deep grading: a separate grader does that).
4. Your final reply: one line per scenario: `<name> | devices N | warnings N | hand steps N | gaps: ... | glance: ...`.
