# v3-t3-aaa-full-router: grade

**PASS** (no TOOL-BUG, no HIGH hand item). TOOL-BUG 0 | HAND 8 | PAPER 0 | FLUFF 0

Lab text for AAA (Lab3.2/3.3/3.4) is not available in ../lab-text and there is no Projects tool here: AAA lines were judged from IOS-XE syntax I am sure of. Tool source read to confirm root causes: ../Netsec/tool/ict2217-topology-config-builder.html.

What the tool printed is correct and would work on the rack: third static route to 192.168.60.0/24 on R1, default login list `group tacacs+ group radius local`, exec authorization, exec accounting start-stop to TACACS+ then RADIUS, `aaa accounting commands 15 default stop-only group tacacs+`, RADIUS ports 1812/1813, SSH-only vty 0-15, ACL `VLAN10-NO-AAA` in on Vlan10 (DHCP of VLAN 10 and R1's own AAA traffic still pass). `enable secret Cisco123` and the names TAC-SRV / RAD-SRV are Neutral in the paper.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 2 missing | R1 | missing: `username GUEST privilege 1 secret Gu3st-Pa55` | The tool has one extra local user only (SUPPORT). Check 7 (GUEST at level 1) cannot be shown. | HAND, 1 line, 15 s | MED |
| 2 | 2 missing | R1 | missing: `privilege exec level 10 reload` and `enable secret level 10 Lvl10-Pa55` | The tool has one privilege level only (level 5 used for ping). | HAND, 2 lines, 20 s | MED |
| 3 | 2 missing | R1 | missing: `logging monitor 5` (requirement 6) | The Syslog box only writes to a server. In the demo the user also types `terminal monitor` in the SSH session. | HAND, 1 line, 5 s | MED |
| 4 | 5 placement (caught by hand) | DSW1, SW1 | question paste ticked "DSW1: ports G1/0/2-9 = VLAN 10", "DSW1: ports G1/0/10-17 = VLAN 20" and "SW1 -> TACACS+" | The paste reads the ranges onto DSW1 and AAA onto SW1. The tick list shows it, so a careful student sees it, but it must be undone every time. | HAND, 3 clicks, 30 s | MED |
| 5 | 6 scope (caught by hand) | R1, DSW1 | ticking the TACACS+/RADIUS role on PC-T/PC-R turns VLAN 60 back to DHCP (VLAN60-POOL + helper on Vlan60) with no message | "A pool or a relay for VLAN 60" is Not asked. Harmless on the rack, mark risk only. Re-select Static for VLAN 60 after ticking the roles. | HAND, 1 click, but silent | MED |
| 6 | - | DSW1 | TABLE BAD on the three `DSW1 \| VLAN n` rows | SVI rows are not read; gateways typed in the grid. Here the PC rows already gave the same values. | HAND, 30 s | LOW |
| 7 | 7 values | SW1, DSW1 | `name VLAN10` / `VLAN20` / `VLAN60` | Paper: OFFICE, ADMIN, AAA. No name setting. Edit the three name lines per switch before pasting. | HAND, 20 s | LOW |
| 8 | 7 values | R1 | `ip dhcp excluded-address 192.168.10.1` / `192.168.20.1` | Part 3 decided .1 to .10 (student's own choice, the paper only needs the gateway out). Add `192.168.10.10` / `192.168.20.10` as the end of the range if wanted. | HAND, 10 s | LOW |

No interaction problem found: exec authorization does not touch the console (correct, the paper says "from a remote line"); command accounting has no RADIUS fallback (correct).

## HAND STEPS the student must repeat
1. After the question paste: remove the two ranges from DSW1, untick AAA on SW1.
2. Type the VLAN 10/20/60 gateways in the grid.
3. Tick TACACS+ role on PC-T, RADIUS role on PC-R, then set VLAN 60 back to Static.
4. Names and secrets: campus.lab, both keys, ADMIN / Adm1n-Pa55.
5. R1: SSH on; AAA "TACACS+ -> RADIUS -> local" (console + vty), fallback on; Authorization EXEC; Accounting sessions + level-15 commands.
6. R1 Privilege level: SUPPORT, level 5, Supp0rt-Pa55, command ping, enable secret level 5 Lvl5-Pa55.
7. DSW1 Custom ACL VLAN10-NO-AAA on Vlan10 in.
8. Type on R1 by hand after the paste (about 1 minute in all):
```
username GUEST privilege 1 secret Gu3st-Pa55
privilege exec level 10 reload
enable secret level 10 Lvl10-Pa55
logging monitor 5
```
9. Fix the VLAN names; widen the exclusions if wanted.
