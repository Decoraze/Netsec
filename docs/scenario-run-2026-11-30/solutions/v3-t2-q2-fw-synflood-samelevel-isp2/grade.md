# v3-t2-q2-fw-synflood-samelevel-isp2: grade

**FAIL** (3 TOOL-BUG: 1 MED, 2 LOW). FW1 is right; the fault that costs marks is on R2.

Rack 1C on ISP2 checked against `Lab1.6Ex` Appendix A steps A.5 to A.7: link 172.17.10.12/30 (R2 .13, ISP .14),
block 129.126.142.24/29: correct. Lab 2.5 Notes: `set connection embryonic-conn-max` / `per-client-embryonic-max`,
`threat-detection statistics tcp-intercept`, `show threat-detection statistics top tcp-intercept`. Lab 2.2b
Notes: `same-security-traffic permit inter-interface`.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 7 values / 6 scope | R2 | `ip nat inside source list NAT-INSIDE pool PUBLIC overload` | Paper: DMZ2 hosts use the three addresses "one host per public address (an address is not shared)"; shared ports on the pool are listed as not asked, and check 6.3 expects a translation entry without port numbers. The tool always writes `overload` (line 1089), no setting, no warning. Fix by hand: delete the word `overload` | TOOL-BUG | MED |
| 2 | 8 check | TEST STEPS | `R2 :: ping 172.17.10.14 => !!!!! If it fails: the ISP cable goes in the first left-most ID port on the rack panel (ISP1, Lab 1.6 Appendix A).` | This rack is on ISP2: the second left-most ID port. Once Appendix A is typed by hand the hint loses the ISP2 flag. A student who follows the hint moves the cable to the wrong port | TOOL-BUG | LOW |
| 3 | 8 check | FW1 | checks line: no `show threat-detection statistics top tcp-intercept` | `threat-detection statistics tcp-intercept` is printed (asked: the examiner reads the statistics), but the lab's command to read them (Lab 2.5 Notes) is in neither the checks line nor the proof row | TOOL-BUG | LOW |
| 4 | (steps) | builder | `BY HAND: FW1 zone table: E1/2 nameif dmz1, level 50; E1/4 nameif dmz2, level 50` | The tool guessed E1/2 = dmz 50 and E1/4 = inside 100; the paste did not read "both use security level 50". Two rows in the zone table. Missed, PC-B could not open connections to PC-C and the levels would not be the paper's | HAND | MED |
| 5 | (steps) | builder | `BY HAND: Appendix A typed by hand (ISP2): ... DMZ2 on the 2nd to 4th usable` | The formula's pool is first to fifth usable; the paper wants .26 to .28. Six fields by hand | HAND | MED |
| 6 | (steps) | builder | tick "Allow traffic between zones of the same level"; SYN flood 100 / 10; tick "TCP Intercept statistics" | Three settings the paste did not find (it only ticked the SYN flood defence). Easy | HAND | LOW |
| 7 | 6 scope | R2 | ` permit 10.20.1.0 0.0.0.255` and ` permit 10.20.0.0 0.0.0.3` in `NAT-INSIDE` | Paper: the three addresses are for DMZ2 (10.20.2.0/24) only. PC-B's one-to-one entry wins, so 10.20.1.0/24 does little; but once `overload` is removed (finding 1), FW1's own ping to the Internet (a TEST STEPS row) takes one of only three addresses. Delete the two lines when fixing finding 1 | FLUFF | LOW |
| 8 | 6 scope | FW1 | `policy-map global_policy` / `inspect icmp` | Paper lists ICMP inspection as not asked ("the habit to resist here"). Harmless; the setting can be put to Off | FLUFF | LOW |
| 9 | (steps) | builder | `TABLE BAD | R2 | G0/0/0 | Refer to Appendix A (ISP2) | ...  -> NOT USED: ISP2 has no cable on the canvas` | "(ISP2)" in the address cell is read as a port name. Harmless here: G0/0/0 still gets 172.17.10.13 | FLUFF | LOW |

Checked and fine: FW1 outside 0 / dmz1 50 / dmz2 50, `same-security-traffic permit inter-interface`, Vlan1 left
alone, one-line `OUTSIDE-IN` to 10.20.1.80 www, `set connection embryonic-conn-max 100 per-client-embryonic-max
10` in `WEB-POLICY` on `interface outside`, `threat-detection statistics tcp-intercept`; R2 addresses, pool
129.126.142.26-.28 netmask 255.255.255.248, static 10.20.1.80 to 129.126.142.30, default route to 172.17.10.14.

## HAND STEPS the student must repeat

- FW1 zone table: E1/2 = dmz1, level 50; E1/4 = dmz2, level 50.
- FW1: tick "Allow traffic between zones of the same level"; SYN flood "Max half-open" 100, "per client" 10;
  tick "TCP Intercept statistics".
- Appendix A in typed mode: edge 172.17.10.13/30, ISP 172.17.10.14, block 129.126.142.24/29, pool
  129.126.142.26 to 129.126.142.28, static 129.126.142.30.
- In the pasted text for R2: delete `overload`; keep only ` permit 10.20.2.0 0.0.0.255` in `NAT-INSIDE`.
- Cable R2 G0/0/0 to the SECOND left-most ID port (ISP2), whatever the hint says.
- For the demo: `show threat-detection statistics top tcp-intercept` on FW1.
