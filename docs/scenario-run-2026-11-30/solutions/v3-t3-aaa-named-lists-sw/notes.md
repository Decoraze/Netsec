# v3-t3-aaa-named-lists-sw: builder notes

Rack: `null` (no ISP). Devices 3 configured (R1, DSW1, SW1) + PC-A, PC-B, SRV (server).

## By-hand steps (11 BY HAND lines: 6 `s.hand` + 1 `s.address` + 4 `s.vlan`; the first hand step also re-applies the table)
- DSW1: removed the ranges G1/0/1-8 (VLAN 10) and G1/0/9-16 (VLAN 20) that the question paste put there, then pressed Apply on the table again. On the first Apply, the row `DSW1 | G1/0/1 | Suitable IP | /30` was read as a VLAN 10 port. VLAN 10 got /30 and R1 warned "10.0.0.1 is outside 10.0.10.0/24".
- Grid VLAN 10, 20, 50, 99: typed the gateway and /24 (DSW1 VLAN rows BAD).
- SW1: Management VLAN 99, IP/prefix 10.0.99.2/24 (SW1 VLAN 99 row BAD).
- Grid SW1 Vlan99 = 10.0.99.2/24. Typed after the warning "SW1 Vlan99 has no IP address yet" and the warning "Management VLAN 99: type the management IP as IP/prefix" (the mgmtIp box was already filled).
- Grid VLAN 20 back to DHCP: the row of PC-B had made it static. VLAN 50 and VLAN 99 set to Static (part 3: pools for VLAN 10 and 20 only).
- SRV: TACACS+ server role ticked (warning: no server IP).
- Names and secrets: localadmin / L0cal-Pa55, enable En4ble-2217, TACACS+ key Tac-K3y-2217, domain netsec.lab.
- DSW1 Custom ACL SSH-TO-SW1 on Vlan99 out: permit PC-B to 10.0.99.2 on port 22, deny anyone else to port 22, permit everything else (requirement 5).
- AAA (TACACS+, vty only) and SSH on SW1 were ticked correctly by the question paste.

## BAD table rows
- `DSW1 | VLAN 10/20/50/99 | ...` and `SW1 | VLAN 99 | 10.0.99.2 | ...` give "no interface name found in this line" (on both Applies).

## Warnings (final run)
- Assumed values still in the configs (domain name). This is a false positive: the paper's domain netsec.lab happens to equal the tool default.

## GAPs
- GAP: VTY-AUTH falls back to `local`; the paper asks for `local-case` (user name checked case-sensitively). There is no setting for it.
- GAP: CON-AUTH is written as `local`; the paper asks for `group tacacs+ enable` (TACACS+ first, then the enable secret). The "vty (SSH) only" scope always writes CON-AUTH as local, and no scope gives tacacs+ then enable on the console.
- GAP (small): no pool exclusion range (part 3 decided .1 to .10). The tool excludes the gateway and PC-B's 10.0.20.10 only.

## At a glance
- BROKEN: DSW1 has no `interface Vlan99` with 10.0.99.1. SW1 has no `ip default-gateway 10.0.99.1`. A management-only VLAN (no PC range anywhere) gets no SVI on the L3 switch, because the SVIs are picked before the management VLAN is joined. So SW1 cannot reach the TACACS+ server and is not reachable from any VLAN. After the grid address was typed, the tool gives no warning about this. The only `interface Vlan99` on DSW1 is the one that applies the ACL.
- The question paste put SW1's port ranges on DSW1 (as in v3-t3-aaa-full-router). Here that corrupted a table row until the ranges were removed and the table was applied again.
- R1 also gets a route to 10.0.50.0/24. Part 3 lists only 10.0.10.0/24 and 10.0.20.0/24; the extra route is harmless.
