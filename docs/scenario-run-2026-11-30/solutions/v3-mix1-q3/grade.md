# v3-mix1-q3: grade (the TO UPDATE part)

**FAIL** (1 TOOL-BUG, HIGH). TOOL-BUG 1 | HAND 1 | PAPER 1 | FLUFF 2

Correct in the update: DSW1 G1/0/5 routed 10.0.3.2/30 + default route to 10.0.3.1; FW1 Vlan1 freed, E1/5
inside / 100 / 10.0.3.1/30, routes to both VLANs via 10.0.3.2; R2 route to 192.168.10.0/24, VLAN 10 added to
NAT-INSIDE and to ANTI-SPOOF before the deny. No permit added on FW1 (levels do requirement 3). Full config
checked for interactions: SW1 unchanged, relay unchanged, Slowloris policy still on outside only, Syslog and
FW1 NTP paths unchanged. I confirmed the Q1 and Q2 blocks of this canvas equal the standalone runs.

## Findings

1. **TOOL-BUG, HIGH. Rule 5 placement (matches more than the paper says) + rule 8 check.** UPDATE R2:
   ` 70 permit ip 192.168.20.0 0.0.0.255 any` in ANTI-SPOOF and ` permit 192.168.20.0 0.0.0.255` in NAT-INSIDE.
   Requirement 2 says VLAN 20 gets no translation and no Internet; with these two lines PC-B and every VLAN 20
   PC surf. The engine puts every inside subnet in both lists (`engine.js` line 786, "Every inside subnet is in
   NAT-INSIDE") and has no setting to leave one out. No warning. The TEST STEPS even expect it:
   "PC on SW1 G1/0/11 (VLAN 20) ... ping 8.8.8.8 => Replies", "PC-B :: ping 8.8.8.8 => Replies".
   Repair: delete those two lines from the UPDATE R2 block before pasting (the route to 192.168.20.0/24 may
   stay: neutral).
2. **HAND, MED. The Q3 question paste damages earlier settings** (fixed by hand here): "Rack 1C" silently put
   Appendix A back to the formula (pool .25 - .29, static .30), which would make the update rewrite Question
   2's translation; "any port G1/0/1 - 10" was put on DSW1 and the DSW1 G1/0/5 row then turned VLAN 10 into a
   /30 (4 warnings). The student must re-type Appendix A and undo the range and prefix.
3. **PAPER, LOW.** UPDATE R2 starts with `no ip access-list extended ANTI-SPOOF` and types the list again;
   part 7 says "extended, not removed and typed again". The end state is right; the list is absent for the
   moment of the paste while still bound to G0/0/1 (everything passes for that moment).
4. **FLUFF, LOW. Rule 6 scope.** UPDATE DSW2 `ip route 0.0.0.0 0.0.0.0 192.168.10.252` and UPDATE R1
   `ip route 0.0.0.0 0.0.0.0 10.0.1.2`: the paper says no command on DSW2 and R1. They break nothing.
5. **FLUFF, LOW.** Link networks 10.0.1.0/30 and 10.0.2.0/30 in ANTI-SPOOF, NAT-INSIDE, R2 routes and FW1
   routes (10.0.3.0/30 is on the neutral list, these two are not). Harmless.

Still on the devices from Question 2 and not re-graded here: R2 cannot synchronise NTP (host-name source with
`ntp authenticate` + `key 1`), key number 1 instead of 5. From Question 1: no `violation restrict` on SW1
G1/0/11 - 20, 192.168.20.1 - .49 not excluded.

## Hand steps the student must repeat

- All hand steps of Questions 1 and 2 on the same canvas, then the baseline.
- After the Q3 paste: delete the range G1/0/1-10 on DSW1, VLAN 10 prefix back to 24, re-type Appendix A
  (static .25, pool .29 - .30).
- Before pasting UPDATE R2: delete the two 192.168.20.0 lines (finding 1).
