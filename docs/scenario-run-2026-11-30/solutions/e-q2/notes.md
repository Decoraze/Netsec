# e-q2 notes (builder run)

One driver: e-q1's steps (devices, cables, ranges, question, table) repeated, then `s.baseline()`, then e-q2's steps.
Rack: session 7E / ISP1, and Appendix A typed by hand from the older table after the baseline.

## By-hand steps (1, all after the baseline)
1. Appendix A typed: edge 172.17.9.245/30, ISP 172.17.9.246 (Decided: rack 7E, older table). No public block typed: the
   question uses none and the decided plan does not list one.

Not needed by hand: DSW2 /30 masks (the "Suitable Mask" rule gave /30), R2 G0/0/1 10.1.2.1, DSW1 G1/0/14 10.1.2.6.

## BAD table rows
none (both pastes)

## Warnings (1)
- DSW1 G1/0/14 - DSW2 G1/0/14 is a routed link because an address is typed on it. Left as is: the paper gives addresses on
  that link.

## Gaps
none found

## At a glance
- R2 NAT is `interface GigabitEthernet0/0/0 overload` (the decided many-to-one), printed because no public block is known.
  The builder's rack warning about interface PAT (reaches the ISP, not the Internet on SSNL racks) does not fire on this
  path; it fires only when "PAT on the ISP interface" is ticked.
- NAT-INSIDE permits every inside subnet (both /30 links, R1's /29, VLAN 10, VLAN 20); the decided list is VLAN 20 only.
- UPDATE R1 removes its two static routes (`no ip route ...`) and adds a default route to DSW1: consistent, but it changes
  Question 1 lines.
