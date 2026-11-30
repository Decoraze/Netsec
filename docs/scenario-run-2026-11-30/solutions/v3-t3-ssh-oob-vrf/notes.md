# v3-t3-ssh-oob-vrf: builder notes

Rack: `null` (no ISP). Devices 5 configured (R1, R2, DSW1, SW1, SW2) + PC-A, PC-B, PC-M.

## By-hand steps (10 BY HAND lines: 8 `s.hand` + 2 `s.vlan`; the first hand step also re-applies the table)
- DSW1: removed the ranges G1/0/1-10 and G1/0/11-20 that the question paste put there, then pressed Apply on the table again. On the first Apply, the row `DSW1 | G1/0/1 | Suitable IP | /30` was read as a VLAN 10 port and R1 warned "10.10.1.1 is outside 192.168.10.0/24".
- Grid VLAN 10 and VLAN 20: typed the gateways .254/24 (table rows BAD).
- Names and secrets: netadmin / Adm1n-Pa55, domain ict2217.lab.
- R1 SSH: 3 retries, time-out 60 s. SSH itself was ticked by the question paste.
- R1 Login protection: console asks for the local user name (login local).
- R1 VRF: management port G0/0/0 in VRF MGMT, 192.168.99.1/24, NTP and syslog also over the VRF.
- R2 NTP: master at stratum 3, no authentication.
- R1 NTP: client of 192.168.99.2, no authentication. Written as `ntp server vrf MGMT 192.168.99.2`.
- R1 Custom ACL NO-USER-SSH on G0/0/1 in: deny TCP to 10.10.1.1 port 22, permit the rest (requirement 3).

## BAD table rows
- `DSW1 | VLAN 10 | ...` and `DSW1 | VLAN 20 | ...` give "no interface name found in this line" (on both Applies).

## Warnings (final run)
- none

## GAPs
- GAP (small): no pool exclusion range. Part 3 decided .250 to .254; the tool excludes .254 only.
- No other gap: every numbered requirement maps to a setting.

## At a glance
- WRONG: DSW1 gets `ip route 192.168.99.0 255.255.255.0 10.10.1.1`. R2 gets routes to 10.10.1.0/30, 192.168.10.0/24 and 192.168.20.0/24 through 192.168.99.1. Part 3 says no route to or from the management network on any device. The route calculation ignores the VRF and treats R1 as joining both sides. These routes do not leak on the rack, because R1's VRF keeps the tables apart, but they are extra and they contradict requirement 1.
- SW2 gets a config block (hostname, access ports in VLAN 1, portfast). Part 1 says SW2 stays at factory defaults. A student must know not to paste it.
- Test step "R1 :: ping 192.168.99.2" (and "ping 192.168.99.10") will fail as printed, because G0/0/0 is in VRF MGMT. It needs `ping vrf MGMT ...`. The check list does print "show ip route vrf MGMT".
- The question paste again put SW1's ranges on DSW1 and broke the DSW1 G1/0/1 row until the table was applied again.
