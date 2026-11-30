# v3-t2-q2-fw-slowloris-bcp38-6f: grade

**FAIL**, on test-step text only (1 TOOL-BUG LOW). The device commands meet parts 5 and 7 of the paper.

Rack 6F checked against `Lab1.6Ex` Appendix A: n = 66, f = 36, link 172.17.9.144/30 (R2 .145, ISP .146), block
203.149.211.32/29: correct. `set connection ... per-client-max` is a confirmed form (lab-errata). Lab 2.6 Notes
give no number.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 8 check | TEST STEPS | `PC-C :: ping 192.168.61.129 · ping 8.8.8.8 => Replies.` | `INSIDE-IN` denies everything from PC-C except www to PC-B, so this ping must fail (rule 2 of the paper). The test list does not read custom ACLs. A student who trusts the row would "fix" a correct filter. Same root as the PAT rows in the other scenarios: TEST STEPS are built from the base topology only | TOOL-BUG | LOW |
| 2 | (steps) | builder | `BY HAND: Appendix A typed by hand: web server at the FIRST usable ..., inside users share the 4th to 6th usable` | The formula gives web server = last usable and pool = first to fifth. The paste read neither "first usable" nor "fourth, fifth and sixth". Six fields by hand; missed, the pool would contain .33 to .37 and the server would sit at .38 | HAND | MED |
| 3 | (steps) | builder | `BY HAND: grid FW1 E1/6 = 192.168.62.94/27` | "Suitable IP" gives 192.168.62.65, but PC-B's row names gateway .94. I ran the driver without this step: E1/6 = .65 and WARNINGS = none, so PC-B would have no gateway and the web server would be dead. Easy step, silent if missed | HAND | MED |
| 4 | (hand work) | FW1 | three `access-list INSIDE-IN extended ...` lines and `access-group INSIDE-IN in interface inside` | Typed in the Custom ACLs panel (no tick for "this PC has no Internet"). Correct and in the right order: PC-C www to PC-B, PC-C deny, `permit ip any any`. Three lines, easy | HAND | LOW |
| 5 | (steps) | builder | Slowloris "Max per client" = 10 | Default is 5; one box | HAND | LOW |
| 6 | 6 scope | SW3 | whole `===== SW3` block (`hostname SW3`, access VLAN 1, portfast) | Paper: "Switch SW3 is left at its factory default settings"; any command on SW3 is listed as not asked. The lines change nothing that matters (VLAN 1 is the default). The student must simply not paste this block; the tool has no "leave untouched" setting and no hint | FLUFF | LOW |
| 7 | 6 scope | FW1 | `  set connection conn-max 100 per-client-max 10` | The paper gives only the per-client number; `conn-max 100` is the tool's default total limit (always printed with the Slowloris tick). Does not hurt the demo | FLUFF | LOW |
| 8 | 6 scope | FW1 | `policy-map global_policy` / `inspect icmp` | Paper lists ICMP inspection as not asked. Harmless. The setting "inspect icmp" can be put to Off on FW1 | FLUFF | LOW |
| 9 | 6 scope | R2 | ` 30 permit ip 192.168.60.0 0.0.0.7 any` in `ANTI-SPOOF`; ` permit 192.168.62.64 0.0.0.31` and ` permit 192.168.60.0 0.0.0.7` in `NAT-INSIDE` | Paper lists FW1's link address in the source filter as not asked, and gives the three shared addresses to the inside network only. The link is one of the rack's own networks, and PC-B's one-to-one entry wins: harmless | FLUFF | LOW |

Checked and fine: FW1 zones outside 0 / dmz 50 / inside 100; `OUTSIDE-IN` one line to the real address
192.168.62.70; `WEB-TRAFFIC` class, `WEB-POLICY` on `interface outside` (not global); R2 `ANTI-SPOOF` on G0/0/1
in with the real (untranslated) networks and `100 deny ip any any log` (a placement the paper accepts); pool
203.149.211.36-.38 netmask 255.255.255.248 with overload; static 192.168.62.70 to 203.149.211.33; routes.

## HAND STEPS the student must repeat

- Grid: FW1 E1/6 = 192.168.62.94/27.
- Appendix A in typed mode: edge 172.17.9.145/30, ISP 172.17.9.146, block 203.149.211.32/29, pool
  203.149.211.36 to 203.149.211.38, static 203.149.211.33.
- FW1: Slowloris "Max per client" = 10.
- FW1: Custom ACL `INSIDE-IN`, zone inside, in, three rules as in builder.txt.
- Do not paste the SW3 block. Optional: FW1 "inspect icmp" = Off.
- Ignore the TEST STEPS row that expects PC-C to ping 8.8.8.8.
