# v3-t3-aaa-full-router: builder notes

Rack: `null` (no ISP, no Appendix A). Devices 3 configured (R1, DSW1, SW1) + 4 PCs.

## By-hand steps (14 logged: 11 `s.hand`, 3 `s.vlan`)
- DSW1: removed the ranges G1/0/2-9 and G1/0/10-17. The question paste put them on DSW1 because DSW1 is named just before "any port G1/0/2 - 9". Part 1 says they are on SW1.
- SW1: unticked AAA. The question paste ticked TACACS+ on SW1, the nearest device to the first "TACACS+" mention.
- Grid VLAN 10, 20, 60: typed the gateway and /24, because the three `DSW1 | VLAN n` table rows were BAD. The values were already there from the PC rows, so the output did not change.
- PC-T: ticked the TACACS+ server role. PC-R: ticked the RADIUS server role. This gives the server IPs.
- Names and secrets: domain campus.lab, TACACS+ key Tplus-K3y-1C, RADIUS key Rad-K3y-1C, local user ADMIN / Adm1n-Pa55.
- R1: SSH on (requirement 1).
- R1 AAA: TACACS+ then RADIUS then local, console and vty, fallback on (requirement 2).
- R1 AAA: Authorization of EXEC sessions (requirement 4).
- R1 AAA: Accounting of sessions, to TACACS+ then RADIUS, and accounting of every level-15 command (requirement 5).
- R1 Privilege level: SUPPORT at level 5 with secret Supp0rt-Pa55, the ping command moved to level 5, and enable secret level 5 Lvl5-Pa55 (requirement 3).
- DSW1 Custom ACL: VLAN10-NO-AAA, deny 192.168.10.0/24 to 192.168.60.0/24, permit any, on Vlan10 in (requirement 7).
- Grid VLAN 60: set to Static (part 3: pools for VLAN 10 and 20 only). Ticking the server roles on PC-T and PC-R had made VLAN 60 DHCP again (VLAN60-POOL on R1 and a helper on Vlan60).

## BAD table rows
- `| DSW1 | VLAN 10 | 192.168.10.1 | ...` gives "no interface name found in this line". The same happens for VLAN 20 and VLAN 60, so SVI rows in the `VLAN n` form are not read.

## Warnings (final run)
- Assumed values still in the configs (enable secret). The paper gives no enable secret, so Cisco123 stays.

## GAPs
- GAP: there is no second privilege level. The reload command at level 10 and `enable secret level 10 Lvl10-Pa55` are missing.
- GAP: only one extra local user. GUEST (Gu3st-Pa55) at level 1 is missing.
- GAP: no setting for requirement 6 (log messages of level 5 and up shown in an SSH session, `logging monitor notifications`). The Syslog box only writes to a server.
- GAP (small): no pool exclusion range. Part 3 decided .1 to .10; the tool excludes only the gateway.

## At a glance
- The question paste picked the wrong switch for the port ranges (DSW1 instead of SW1) and ticked AAA on SW1. Both needed fixing by hand.
- Ticking a server role on a fixed-address PC silently makes its VLAN DHCP again (VLAN60-POOL plus a helper), after the table had said "VLAN 60 set to static".
- The server entry names are TAC-SRV and RAD-SRV, not TACSRV and RADSRV. Part 3 says the names are the student's, so this is fine.
