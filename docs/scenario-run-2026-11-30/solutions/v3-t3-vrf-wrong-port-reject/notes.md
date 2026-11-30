# v3-t3-vrf-wrong-port-reject: builder notes

EXPECT: reject. Built as printed, planted mistake included: the management VRF is on R1 G0/0/1, the link to DSW1.

Rack: `null` (no ISP). Devices 3 configured (R1, DSW1, SW1) + PC-A, PC-B, PC-M.

## By-hand steps (6 logged: 4 `s.hand` + 2 `s.vlan`)
- DSW1: removed the ranges G1/0/3-12 and G1/0/13-22 that the question paste put there. The table rows were not affected, so the table was not applied again.
- Grid VLAN 30 and VLAN 40: typed the gateways .254/24 (table rows BAD).
- Names and secrets: oobadmin / Oob-Adm1n-1C, domain ops.lab.
- R1 VRF: management port G0/0/1 (requirement 1, as printed). IP 172.20.0.1/30 from Table Q1's G0/0/1 row. NTP/syslog over the VRF left off; there is none here.
- R1 SSH: "Only this network may connect (MGMT-ONLY)", 172.20.99.0/24 (requirement 3). Part 3 does not say where the rule sits, so the page's own tick was used. SSH itself was ticked by the question paste.

## BAD table rows
- `DSW1 | VLAN 30 | ...` and `DSW1 | VLAN 40 | ...` give "no interface name found in this line".

## Warnings (final run)
- none

## The planted mistake: did the builder warn?
- NO. With G0/0/1 in VRF MGMT, R1's link to DSW1 leaves the global table. The global `ip route 172.20.30.0/24 172.20.0.2` and `ip route 172.20.40.0/24 172.20.0.2` then have no reachable next hop, and DSW1's DHCP relay to 172.20.0.1 lands in the VRF, where no pool answers. So DHCP for VLAN 30 and 40 is broken. The builder still writes the global routes and the pools and gives 0 warnings. It also does not notice that the cabling (PC-M on G0/0/0) and Table Q1 (172.20.99.1 on G0/0/0) put the management network on the other port.

## GAPs
- GAP: the VRF name is fixed at MGMT; the paper names it OOB.
- GAP (small): no pool exclusion range. Part 3 decided .250 to .254; the tool excludes .254 only.

## At a glance
- The VRF holds the user-side link while the management network stays in the global table, the opposite of what part 1 describes. Nothing in the output flags it.
- The test step "R1 :: ping 172.20.0.2" would fail as printed, because G0/0/1 is in the VRF.
- The question paste again put SW1's ranges on DSW1.
