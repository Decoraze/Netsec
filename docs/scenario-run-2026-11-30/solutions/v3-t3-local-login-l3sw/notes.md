# v3-t3-local-login-l3sw: builder notes

Rack: `null` (no ISP). Devices 3 configured (R1, DSW1, SW1) + PC-A, PC-B.

## By-hand steps (10 BY HAND lines: 8 `s.hand` + 2 `s.vlan`; the first hand step also re-applies the table)
- DSW1: removed the ranges G1/0/2-12 and G1/0/14-22 that the question paste put there, then pressed Apply on the table again. On the first Apply, the row `DSW1 | G1/0/2 | Suitable IP | /30` was read as a VLAN 30 port. VLAN 30 got /30 and R1 warned "172.16.0.1 is outside 172.16.30.0/24".
- Grid VLAN 30 and VLAN 40: typed the gateway and /24 (table rows BAD).
- Grid VLAN 40 back to DHCP: PC-B's fixed-address row had made it static, but part 1 says any PC on G1/0/14-22 gets DHCP.
- Names and secrets: sysadmin / Sys-Adm1n-22, enable Pr1v-Pa55, domain sit.lab.
- DSW1 Login protection: service password-encryption (requirement 5); block for 120 s after 3 attempts within 30 s (requirement 6); failed and successful logins logged (requirement 7).
- DSW1 Custom ACL: standard PERMIT-ADMIN, permit host 172.16.40.10 (part 3). There is nowhere to apply it, so it is left "not applied".
- R1 NTP: master at stratum 5, authentication unticked (requirement 8).
- SSH on DSW1 and DHCP server on DSW1 were ticked correctly by the question paste.

## BAD table rows
- `DSW1 | VLAN 30 | ...` and `DSW1 | VLAN 40 | ...` give "no interface name found in this line" (on both Applies).

## Warnings (final run)
- ACL PERMIT-ADMIN is not applied to any interface yet. This is expected: its only use is login quiet-mode, which the tool has no setting for.

## GAPs
- GAP: `enable secret Pr1v-Pa55` is not written at all. The tool writes the enable secret only when AAA or a parser view is on. The SHA-256 hash (algorithm-type sha256) also has no setting.
- GAP: the scrypt hash for sysadmin (algorithm-type scrypt) has no setting. The user is written as `privilege 15 secret`; the paper does not ask for privilege 15.
- GAP: no second local user. helpdesk with a plain `password H3lp-D3sk` is missing.
- GAP: no console password. The console should ask for the password Con-Pa55 with no user name (`password` + `login` on line con 0). The only console setting is "login local", which is the opposite.
- GAP: no `login delay 2`.
- GAP: no `login quiet-mode access-class PERMIT-ADMIN`. The ACL is created but cannot be tied to quiet-mode.
- GAP: no `logging synchronous` on the console line.
- GAP: no NTP broadcast. R1 needs `ntp broadcast` on G0/0/1 and DSW1 needs `ntp broadcast client` on G1/0/2. DSW1 was left with NTP off, because "client" would write the `ntp server` line the paper forbids.
- GAP: no default route on DSW1 to 172.16.0.1, although part 1 asks for it. Without an ISP the tool writes no default route.
- GAP (small): no pool exclusion range (part 3 decided .1 to .10). The tool excludes the gateways and 172.16.40.10.

## At a glance
- The question paste again put SW1's ranges on DSW1 and broke the DSW1 G1/0/2 table row until the table was applied again.
- About half of the paper's asks are missing from DSW1, and nothing in WARNINGS says so. The unwritten enable secret is the worst case: the tool takes the value and silently drops it.
- The R1 NTP proof line says "stratum one higher than its server", but R1 is the master.
