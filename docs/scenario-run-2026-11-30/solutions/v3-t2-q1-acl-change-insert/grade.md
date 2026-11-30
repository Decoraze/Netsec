# v3-t2-q1-acl-change-insert: grade

**FAIL** (1 TOOL-BUG HIGH, 1 HAND HIGH)

Graded: the `TO UPDATE` part of builder.txt (UPDATE DSW1, UPDATE R1). Full config read for interactions only.
Lab text for Lab 2.1 (ACL editing, time range, resequence) is not in `../lab-text/`: "lab text not available";
syntax judged from IOS-XE forms I am sure of. Tool source read to confirm root causes
(`ict2217-topology-config-builder.html`, `diffCfg`, line 1326).

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 2 missing | DSW1 | missing: `no 10` inside `ip access-list extended 100` (the `permit ip host 192.168.20.20 192.168.10.0 0.0.0.255` line) and `no permit host 192.168.20.20` (or `no 20`) inside `ip access-list standard STAFF-IN` | Paper item 1: PC-B loses its rights in both filters. The update only adds PC-C's lines. After the paste PC-B still reaches VLAN 10 (check 8.2 fails). Root cause confirmed in the code: `diffCfg` reports a removed line only when it is a one-line global command (`gone`); a line removed from inside a block (ACL entry, interface sub-command) is neither printed as `no ...` nor listed in the "no longer in the full config" comment. The R1 block does show such a comment for the old exclusion, so the student has every reason to believe the DSW1 block is complete | TOOL-BUG | HIGH |
| 2 | 2 missing / 3 prerequisite | DSW1 | missing: `time-range WEEKDAYS` / ` periodic weekdays 8:00 to 17:00` | Line 25 names a time range that is defined nowhere. Paper item 2 (VLAN 20 to VLAN 30 only Mon-Fri 8:00-17:00) is not met: with an undefined range the timed permit is either always on or never on, never the asked window. No warning. The words `time-range WEEKDAYS` were typed by the student in the rules box (the box passes them through), so the missing definition is the student's to add | HAND | HIGH |
| 3 | 2 missing | DSW1 | missing: `ip access-list resequence 100 10 10` | Paper item 4. No setting. One line, easy, but must be the last step | HAND | MED |
| 4 | 5 placement (hand work) | DSW1 | ` 15 permit ...`, ` 25 permit ... time-range WEEKDAYS`, ` 26 deny ...` | Correct positions only if the lines on the switch are numbered 10/20/30/40 (remark not counted). The numbers were chosen by the student. Do `show access-lists 100` first and pick numbers from what the switch shows. Order of effect is then right: PC-C before the logging deny; timed permit, then deny, both before `permit ip 192.168.20.0 0.0.0.255 any`; the bootps line survives | HAND | MED |
| 5 | (steps) | builder | `TABLE ok ... PC-C ... VLAN 20 set to static` then `BY HAND: VLAN 20 {"mode":"dhcp"}` | Pasting the table again flips VLAN 20 back to static. If the student misses the second fix, the update would drop the VLAN 20 pool and relay from the full config | HAND | LOW |
| 6 | 6 scope | R1 | `ip dhcp excluded-address 192.168.20.20 192.168.20.21` | Paper: nothing changes on R1. Side effect of the tool excluding only used addresses (see the four-lists grade). Harmless on the device (.21 is inside the first 30 that should already be excluded) | FLUFF | LOW |
| 7 | 4 interaction (full config only) | DSW1 | full block: ` 15 permit ...`, un-numbered ` deny ... log`, ` 25 permit ...` | Pasted on a clean switch the un-numbered deny takes 25 and the typed `25 permit ... time-range` is refused as a duplicate number: the timed permit is lost and VLAN 20 to VLAN 30 is always dropped. Not what the student pastes here (update only), and caused by the hand-typed numbers; the tool mixes numbered and un-numbered lines without a warning | FLUFF | LOW |

What is right in the update: STAFF-IN gets `permit host 192.168.20.21` and `deny any` appended in that order (so
`deny any` is last and counts drops); neither list is removed or attached again; no log keyword on new lines;
STAFF-IN is not renumbered; nothing on DSW2 or SW1.

## Is the hand work realistic in exam time?

Yes, but the tool adds almost nothing here. The whole answer is about 12 CLI lines; typing them straight on DSW1
is faster and safer than editing the rules box twice and then repairing the update:

```
show access-lists 100            (read the real line numbers first)
show access-lists STAFF-IN
time-range WEEKDAYS
 periodic weekdays 8:00 to 17:00
ip access-list extended 100
 no 10
 15 permit ip host 192.168.20.21 192.168.10.0 0.0.0.255
 25 permit ip 192.168.20.0 0.0.0.255 192.168.30.0 0.0.0.255 time-range WEEKDAYS
 26 deny ip 192.168.20.0 0.0.0.255 192.168.30.0 0.0.0.255
ip access-list standard STAFF-IN
 no permit host 192.168.20.20
 permit host 192.168.20.21
 deny any
ip access-list resequence 100 10 10
show access-lists / show time-range / show clock
```

## HAND STEPS the student must repeat

- Question 1 part: see `../v3-t2-q1-acl-four-lists-ospf/grade.md`.
- VLAN 20 set back to DHCP again after the second table paste.
- ACL 100 and STAFF-IN rules edited in the Custom ACLs panel; ACL 100 typed again with sequence numbers 15, 25, 26.
- By hand on the CLI (or the "Extra lines" box), not printed by the tool: the `time-range` block, the two
  deletions of PC-B's lines, the resequence line.
- Do not paste the UPDATE R1 block (the paper changes nothing on R1).
