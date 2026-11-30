# smoke-base-relay: builder notes

Paper layout: old format ("## Question" / "## Asked" / "## Not asked"), no "## 5." heading. My stop-at-"## 5."
filter therefore also printed the answer sections once before I noticed. The driver uses only the "## Question"
text (topology list, addressing table, requirements); nothing from "Asked" was typed.

Rack: `session(..., null)`: no Appendix A, no ISP.
Devices: 3 configured (R1, DSW1, SW1) + 2 PCs.

## By-hand steps (2)
- `s.vlan(10, {gw 192.168.10.254, prefix 24})`: the table row "DSW1 | VLAN 10 | 192.168.10.254 | /24" came back
  BAD, so the value was typed in the VLAN grid. (It was already set from PC-A's gateway column; no output change.)
- `s.vlan(20, {gw 192.168.20.1, prefix 24})`: same for the "DSW1 | VLAN 20" row.

## BAD table rows (2)
- `| DSW1 | VLAN 10 | 192.168.10.254 | /24 | - | - |` -> "no interface name found in this line"
- `| DSW1 | VLAN 20 | 192.168.20.1 | /24 | - | - |` -> same. The table parser does not take "VLAN 10" in the
  Interface column of an L3 switch row as the SVI.

## Question detect
Ticked by itself: both SW1 ranges (already set), R1 = DHCP server. No hints.

## Warnings
none

## Gaps
- GAP: VLAN names. The paper names VLAN 10 "Student" and VLAN 20 "Faculty"; the tool always prints `name VLAN10` /
  `name VLAN20` and has no field for a VLAN name.
- GAP: DHCP excluded ranges. Requirement 2 asks to exclude 192.168.10.250-192.168.10.254 and
  192.168.20.1-192.168.20.10; the tool only excludes the addresses it knows are used (192.168.10.254 and
  192.168.20.1) and has no field for an exclusion range.
- GAP: default route on DSW1 towards R1 (requirement 3). The engine writes a default route only when an ISP is
  cabled (`C.hasIsp`); with no ISP on the canvas there is no setting that makes it.

## Glance
- R1 excluded-address lines are narrower than requirement 2 (see gap above): 192.168.10.250-253 and
  192.168.20.2-10 can still be leased.
- DSW1 relay (helper-address 10.1.3.1 on Vlan10 and Vlan20), R1 static routes to both VLANs, DSW1 G1/0/1 routed:
  present. DSW1 has NO default route towards R1 (requirement 3 asks for one; see gap). Pings PC to R1 G0/0/1 still
  work because 10.1.3.0/30 is connected on DSW1.
