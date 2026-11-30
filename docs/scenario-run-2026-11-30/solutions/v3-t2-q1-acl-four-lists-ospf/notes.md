# v3-t2-q1-acl-four-lists-ospf: builder run notes

Rack: `null` (no ISP, no Appendix A). 4 device blocks (R1, DSW1, DSW2, SW1), 0 warnings after the by-hand steps
(2 before them: "No subnet yet for VLAN 10" and "No DHCP server for VLAN 30").

## By-hand steps (11)
- VLAN 10, 20, 30 gateway and /24 typed in the grid: the three SVI rows of the table were BAD (see below).
- VLAN 20 set back to DHCP: PC-B's row made VLAN 20 "static" (the builder's own hint says to set it back); the
  paper wants DHCP for any PC on G1/0/11-20.
- VLAN 30 set to static: otherwise the builder warns "No DHCP server for VLAN 30"; the paper gives VLAN 30 no pool.
- R1 "DHCP server" ticked: the question paste did not tick it ("obtains ... from R1 by DHCP" is not read).
- "Routing by OSPF area 0" ticked: the question paste never ticks it.
- Filters A-D typed in the Custom ACLs panel (name, type, rules, interface, direction). Student decisions in them:
  A (`1`, standard, G1/0/24 in) also permits host 10.2.2.1 so R1's OSPF hellos still enter; C (`100`, extended,
  Vlan20 in) ends with `permit udp any any eq bootps` so DHCP discovers from 0.0.0.0 still reach the relay.

## BAD table rows (3)
- `| DSW1 | VLAN 10 | ...`, `| DSW1 | VLAN 20 | ...`, `| DSW2 | VLAN 30 | ...`: "no interface name found in this
  line". The table box does not read an L3-switch SVI row ("VLAN 10" as the interface).

## Warnings
- none (after the steps above).

## Gaps
- GAP: "The first 30 IP addresses of each VLAN are not handed out": no setting. R1 gets only
  `ip dhcp excluded-address 192.168.10.1`, `192.168.20.1` and `192.168.20.20` (the used addresses), not .1 - .30.
- GAP (soft): the four filters are not built from the question at all; every rule is typed by the student. The
  builder only expands /prefix to wildcards, and has no check that a custom ACL breaks DHCP (relay, discover from
  0.0.0.0) or OSPF (hellos into an inbound ACL) even though the paper names both.

## At a glance
- R1 DHCP exclusions are not the paper's first-30 ranges (follows from the gap above).
- Question paste ticked only "SW1: ports G1/0/1 - 10 = VLAN 10 (already set)"; nothing else detected.
- Otherwise the base network (relay to 10.1.1.1, OSPF networks + passive SVIs on all three L3 devices, no static
  routes) and the four ACL blocks look as intended.
