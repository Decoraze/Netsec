# v3-t2-q2-fw-scan-pat-1c: grade (the worked example)

**FAIL**, on test-step text only (1 TOOL-BUG LOW). Every device command is correct for the paper; a student who
pastes FW1 and R2 as printed meets parts 5 and 7.

Rack 1C values checked against `Lab1.6Ex` Appendix A: correct. Firewall forms checked against Lab 2.2b Notes and
RACK-FACTS (`icmp deny any outside`, default NAT cleared, `no switchport`, Vlan1 name freed).

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 8 check | TEST STEPS | `R2 :: show ip nat translations => inside addresses shown as 203.149.210.25 to 203.149.210.29; the web server always as 203.149.210.25`; `R2 :: ping 8.8.8.8 source GigabitEthernet0/0/1 => !!!!!`; `PC-A :: ... ping 8.8.8.8 => Replies.` | "PAT on the ISP interface" is ticked, so there is no pool: PC-A shows as 172.17.9.13 (the paper's check 6.7 says the same). The stated range even contains the web server's own address .25. The Internet pings contradict the tool's own warning two screens above (interface PAT does not reach 8.8.8.8 on these racks). The test text follows the pool, not the tick | TOOL-BUG | LOW |
| 2 | (steps) | builder | `BY HAND: Appendix A typed by hand so the web server gets the FIRST usable public address (203.149.210.25)` | The formula puts the web server on the last usable address; the paste did not read "first usable IP address" from the question and gave no hint. Six fields typed by hand (the student must work out Appendix A himself, or copy the formula's values and change one). Missed, the server is published at .30 instead of .25 | HAND | MED |
| 3 | (steps) | builder | `BY HAND: grid FW1 E1/3 = 192.168.33.30/28` | "Suitable IP" is filled with the first free address, not with the gateway PC-B's own table row names (.30). I ran the same case in the Slowloris scenario without the hand step: the tool picks the first address and gives no warning, so PC-B's gateway would not exist. Easy to do, easy to miss | HAND | MED |
| 4 | (steps) | builder | `BY HAND: R2: tick "PAT on the ISP interface"` | One tick; the paste did not read "share the IP address of R2 G0/0/0" | HAND | LOW |
| 5 | 8 check (paper) | paper parts 6.2, 6.4, 8.4 | PC-A "opens a web site on the Internet", "pings 8.8.8.8: replies" | RACK-FACTS: with PAT on the ISP interface the inside hosts reach the ISP but not the Internet on these racks. The tool prints what the paper asks, with the warning: not a bug. PC-B (one-to-one address from the block) does reach the Internet | PAPER | MED |
| 6 | 6 scope (paper) | FW1 | `icmp deny any outside` | Paper part 7: "No further line is typed for this defence". The tool adds this line for the scan tick; RACK-FACTS lists it as accepted, and it only affects pings to FW1's own outside address. Two valid ways | PAPER | LOW |
| 7 | 6 scope | R2 | ` permit 192.168.33.16 0.0.0.15` and ` permit 192.168.31.4 0.0.0.3` in `NAT-INSIDE` | Paper: only the inside network 192.168.35.0/24 shares R2's address; the dmz block is listed under Not asked. Harmless: PC-B's one-to-one entry wins, no other dmz host exists | FLUFF | LOW |

Checked and fine: zones outside 0 / dmz 50 / inside 100, addresses, default route, one-line `OUTSIDE-IN` to the
real address 192.168.33.18 port www with its `access-group`, `inspect icmp` in the default class (asked here),
no ICMP permit from outside, no line for rule 2; R2 interface PAT plus static 192.168.33.18 to 203.149.210.25,
default route and both inside routes.

## HAND STEPS the student must repeat

- Grid: FW1 E1/3 = 192.168.33.30/28.
- R2: tick "PAT on the ISP interface address".
- Appendix A in typed mode: edge 172.17.9.13/30, ISP 172.17.9.14, block 203.149.210.24/29, no pool, static
  203.149.210.25.
- Ignore the pool addresses in the TEST STEPS: expect 172.17.9.13 for PC-A in `show ip nat translations`.
