# b-q1: builder notes

Paper layout: old format. Driver built from "## Question" only. Pasted: "Question 1" through the paper's "Note:
Please DO NOT WAIT ..." line (both are on the photographed page); not the "Demo (from the guide's ...)" note.

Rack: `session('b-q1', null)` (no rack label, no ISP).
Devices: 4 configured (SW1, DSW1, DSW2, R1) + PC-A (on SW1 G1/0/2, the scenario's pick).

## By-hand steps (0)
None needed: every "Decided" value came out of the paste boxes and the builder's own address picks
(DSW1 G1/0/13 10.1.1.2/29, DSW2 G1/0/13 10.1.2.2/29, VLAN 10 virtual .1 / DSW1 .2 / DSW2 .3, HSRP group 10,
DSW1 active, DNS 8.8.8.8, rate limit 10, trunks on both ends of the SW1 uplinks).

## BAD table rows
none. The continuation row with an empty Device cell ("|  | G0/0/1 | 10.1.2.1 | /29 |") was taken as R1 G0/0/1.

## Question detect
Ticked: SW1 range (already set); R1 = DHCP server; SW1 / VLAN 10 -> DHCP starvation (the paper names no device;
SW1 is the only switch with a range). Hint: redundancy auto-detected.

## Warnings
none

## Gaps
- GAP: DHCP excluded range .1 to .10 (decided). The tool excludes only 192.168.10.1-.3; no field for it.

## Glance
- R1 excluded-address 192.168.10.1 - 192.168.10.3 instead of .1 - .10.
- DSW1 and DSW2 each get two static routes to the other R1 link (via the peer's VLAN 10 address and via R1),
  e.g. DSW1 `ip route 10.1.2.0 255.255.255.248 192.168.10.3` and `... 10.1.1.1`. Extra, not harmful.
- DHCP relay: DSW1 Vlan10 helper 10.1.1.1, DSW2 Vlan10 helper 10.1.2.1 (each towards its own R1 port). R1 has
  two equal routes to 192.168.10.0/24 (via 10.1.1.2 and 10.1.2.2).
- SW1: snooping on VLAN 10 with `no ip dhcp snooping information option`, uplinks G1/0/1 and G1/0/24 trusted.
