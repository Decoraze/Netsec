# v3-t3-aaa-named-lists-sw: grade

**FAIL** (1 TOOL-BUG, HIGH). TOOL-BUG 1 | HAND 7 | PAPER 0 | FLUFF 2

Lab text for AAA (Lab3.2/3.3/3.4) is not available in ../lab-text and there is no Projects tool here: AAA lines were judged from IOS-XE syntax I am sure of. Tool source read to confirm root causes: ../Netsec/tool/ict2217-topology-config-builder.html.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 3 prerequisite | DSW1, SW1 | missing on DSW1: `interface Vlan99` / ` ip address 10.0.99.1 255.255.255.0` / ` no shutdown`. Missing on SW1: `ip default-gateway 10.0.99.1`. The only `interface Vlan99` on DSW1 is the one that hangs the ACL on it. | Verified in the output and in the source: a VLAN that exists only as an access switch's management VLAN gets no SVI on the L3 switch, even though the gateway 10.0.99.1/24 was typed in the grid; SW1's default gateway is printed only when that segment has a gateway (source line 1024). Result: SW1 answers nobody outside VLAN 99, cannot reach the TACACS+ server at 10.0.50.10, SSH from PC-B fails. Checks 3 to 9 all fail. No warning is shown. | TOOL-BUG | HIGH |
| 2 | 2 missing / 7 values | SW1 | `aaa authentication login CON-AUTH local` | Paper: console = TACACS+ first, then the enable secret: `aaa authentication login CON-AUTH group tacacs+ enable`. The "vty only" scope always writes CON-AUTH as `local` (source line 773). The list name is right, so the wrong method is easy to overlook. | HAND, edit 1 line, 15 s | MED |
| 3 | 7 values | SW1 | `aaa authentication login VTY-AUTH group tacacs+ local` | Paper: user name case-sensitive = `local-case`. Check 9 (LOCALADMIN refused) fails with `local`. | HAND, edit 1 word, 5 s | MED |
| 4 | 5 placement (caught by hand) | DSW1 | question paste ticked "DSW1: ports G1/0/1-8 = VLAN 10" and "G1/0/9-16 = VLAN 20" | SW1's ranges land on DSW1 and the row `DSW1 \| G1/0/1 \| Suitable IP` is then read as a VLAN 10 port (/30 on VLAN 10). Remove the ranges, press Apply on the table again. | HAND, 40 s | MED |
| 5 | 3 prerequisite (caught by hand) | R1, DSW1 | table row of PC-B sets VLAN 20 to static | The pool and the relay for VLAN 20 disappear; the tool says so in the TABLE line. Set VLAN 20 back to DHCP (10.0.20.10 is then excluded correctly). | HAND, 1 click | MED |
| 6 | - | DSW1, SW1 | TABLE BAD on all five `VLAN n` rows | Gateways and SW1's management address typed by hand (three places for SW1 Vlan99). | HAND, 1 min | LOW |
| 7 | 7 values | SW1, DSW1 | `name VLAN10` etc. | Paper: STAFF, ADMIN, SERVERS, MGMT. | HAND, 30 s | LOW |
| 8 | 7 values | R1 | `ip dhcp excluded-address 10.0.10.1`, `10.0.20.1`, `10.0.20.10` | Part 3 decided .1 to .10. The addresses that matter (gateways, PC-B) are out. | HAND, 10 s | LOW |
| 9 | - | - | warning "Assumed values still in the configs (domain name)" | False alarm: netsec.lab is the paper's value and also the tool default. | FLUFF | LOW |
| 10 | 8 check | - | test step "PC on SW1 G1/0/9 (VLAN 20): ipconfig /release, /renew" | PC-B is the fixed-address PC; there is no test step for a ping to 10.0.99.2. | FLUFF | LOW |

Checked and fine: ACL `SSH-TO-SW1` out on Vlan99 (permit PC-B tcp 22, deny tcp 22, permit ip any any) is in the right place and lets the TACACS+ answers through; SSH-only vty 0-15 with `login authentication VTY-AUTH`; no default login list; VLAN 50 on SW1 and the R1 route to 10.0.50.0/24 are Neutral.

## HAND STEPS the student must repeat
1. Remove the two ranges from DSW1, Apply the table again.
2. Grid: gateways of VLAN 10/20/50/99; SW1 Management VLAN 99, 10.0.99.2/24 (switch options and grid).
3. VLAN 20 back to DHCP; VLAN 50 and 99 Static.
4. SRV: TACACS+ server role. Names and secrets: localadmin / L0cal-Pa55, enable En4ble-2217, key Tac-K3y-2217, netsec.lab.
5. DSW1 Custom ACL SSH-TO-SW1 on Vlan99 out.
6. Fix by hand until the tool is repaired (about 1 minute):
```
DSW1:  interface Vlan99
        ip address 10.0.99.1 255.255.255.0
        no shutdown
SW1:   ip default-gateway 10.0.99.1
       aaa authentication login VTY-AUTH group tacacs+ local-case
       aaa authentication login CON-AUTH group tacacs+ enable
```
7. VLAN names.
