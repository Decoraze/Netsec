# a-q3: builder notes

Paper layout: old format. Driver built from "## Question" only. Question 3 joins Questions 1 and 2, so the driver
repeats solutions/a-q1 and solutions/a-q2 step for step (devices, cables, ranges, both pastes, both tables, all
their by-hand steps), then `s.baseline()`, then Question 3. Pasted for Q3: "Rack 7E" through "When ready, inform
the examiner for demo." (not the "Demo" note under it).

Rack: `session('a-q3', '7E', 1)` (Appendix A comes from Question 2).
Devices: 7 configured (SW1, SW2, DSW1, DSW2, R1, FW1, R2) + PC-A, PC-B, ISP.
Full device blocks for the Q1 and Q2 devices are identical to solutions/a-q1 and solutions/a-q2 apart from the
Q3 additions (checked with diff).

## By-hand steps (8 in the driver: 3 from Q1, 3 from Q2, 2 new)
Repeated from a-q1: delete the ranges the paste put on DSW2; VLAN 10 grid; VLAN 20 grid (see a-q1/notes.md).
Repeated from a-q2: typed Appendix A with static .73; FW1 per-client max 10; pool .74-.78 (see a-q2/notes.md).
New in Q3:
- Grid FW1 E1/2 = 192.168.30.84/29 ("Decided": the address kept free on the transit segment in Q1).
- Appendix A box typed again. Pasting Question 3 (it starts "Rack 7E") put Appendix A back on the formula; the
  first run's update then changed R2's static NAT to .78 and the pool to .73-.77, and printed "no longer in the
  full config: ip nat pool PUBLIC ...74 ...78 | ip nat inside source static 192.168.50.202 203.149.211.73".
  After re-typing, the update holds only new lines.

## BAD table rows
none (Q3 has no table)

## Question detect (Q3 paste)
Ticked: "Rack 7E -> Appendix A set" only, which silently overrode the typed Appendix A (see above).

## Warnings (1)
- [R2] G0/1/1 is the lab management port (same as a-q2; kept because the paper prints G0/1/1).

## Gaps
- GAP (carried from Q1): shared transit address 192.168.30.85 / group 30. The tool uses 192.168.30.86 / group 1,
  so FW1's routes back to the VLANs point to .86, not the decided .85.

## Glance (TO UPDATE part)
- UPDATE FW1: Vlan1 cleared, E1/2 inside/100 192.168.30.84/29, routes to 192.168.10.0/24 and 192.168.20.0/24
  via 192.168.30.86 (decided .85).
- UPDATE DSW1, DSW2: default route to 192.168.30.84 (as decided).
- UPDATE R1: a default route to 192.168.30.84, though "Decided" says nothing changes on R1.
- UPDATE SW2: G1/0/2 access VLAN 1 + no shutdown, though "Decided" says nothing changes on SW2. Harmless.
- UPDATE R2: routes to both VLANs via 192.168.40.101 and both VLANs added to NAT-INSIDE and ANTI-SPOOF (as
  decided); also 192.168.30.80/29 added to all three (route, NAT, anti-spoof), which "Decided" does not mention.
- No FW1 ACL for VLAN traffic out (inside 100 to outside 0 needs none; ping replies come back via inspect icmp).
