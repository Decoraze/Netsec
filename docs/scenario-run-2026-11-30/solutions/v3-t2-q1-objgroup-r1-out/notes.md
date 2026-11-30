# v3-t2-q1-objgroup-r1-out: builder run notes

Rack: `null` (no ISP). 3 device blocks (SW1, DSW1, R1), 0 warnings after the by-hand steps (1 before:
"No subnet yet for VLAN 10").

## By-hand steps (5)
- VLAN 10 (10.0.0.254/24) and VLAN 20 (10.0.1.254/24) typed in the grid: their SVI rows were BAD.
- VLAN 20 set back to DHCP: the PC-B / PC-C rows made it static; the paper wants DHCP on G1/0/9-16.
- R1 "DHCP server" ticked: the question paste did not tick it.
- Filter 100 typed in R1's Custom ACLs panel, applied to G0/0/0 out, as 9 flat lines (ENG 10.0.0.0/24, PC-B, PC-C
  x www / 443 / ftp), because the builder cannot write object groups.

## BAD table rows (2)
- `| DSW1 | VLAN 10 | ...` and `| DSW1 | VLAN 20 | ...`: "no interface name found in this line".

## Warnings
- none (after the steps above).

## Gaps
- GAP: object groups: no setting for network groups ENG / MKTG, the nested group USERS (group-object), the service
  group SERVICES, or a rule written with groups. The paper's "one single rule line" cannot be produced; filter 100
  has 9 lines instead.
- GAP: "DSW1 uses a default route to R1": the builder writes only `ip route 10.0.100.0 255.255.255.0 10.0.255.1`
  (a default route is written only when an ISP is on the canvas); no setting for it.
- GAP: ".1 to .20 not handed out": no setting. R1 excludes only 10.0.0.254, 10.0.1.1-10.0.1.2 and 10.0.1.254.

## At a glance
- R1 filter is flat, not grouped (see gap). Behaviour of the flat list matches the rule as written.
- DSW1 has a specific static route, not a default route (see gap).
- Question paste ticked only "SW1: ports G1/0/1 - 8 = VLAN 10 (already set)".
