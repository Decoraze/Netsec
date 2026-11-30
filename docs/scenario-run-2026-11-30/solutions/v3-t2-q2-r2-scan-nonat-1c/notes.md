# v3-t2-q2-r2-scan-nonat-1c: builder run notes

Rack 1C, ISP1. 2 device blocks (DSW2, R2), 0 warnings after the by-hand steps (2, then 1, before them). The
question paste ticked: PC-B = web server, R2 No NAT, R2 EDGE-IN (ping sweep / port scan), R2 ANTI-SPOOF.

## By-hand steps (6)
- VLAN 20 gateway 203.149.210.25/30 and VLAN 10 gateway 203.149.210.29/30 (DNS 8.8.8.8) typed in the grid, PC-B =
  203.149.210.26/30 and PC-A = 203.149.210.30/30 typed in the grid: all four "first / last usable of the lower /
  upper subnet" rows were BAD. Values worked out from Appendix A 203.149.210.24/29 split into two /30.
- VLAN 10 and VLAN 20 set to static: otherwise "No DHCP server for VLAN 10, VLAN 20" (the paper asks no DHCP).

## BAD table rows (4)
- `| DSW2 | VLAN 20 | First usable IP of the lower subnet | ...`, `| DSW2 | VLAN 10 | First usable IP of the upper
  subnet | ...`, `| PC-B | NIC | Last usable IP of the lower subnet | ...`, `| PC-A | NIC | Last usable IP of the upper
  subnet | ...`: '"first/last usable" needs the network and prefix on the same line'. The table box does not know
  "lower / upper subnet" of a split public block.

## Warnings
- none (after the steps above).

## Gaps
- GAP: filter name INTERNET-IN: the scan tick always writes `EDGE-IN`; no name box.
- GAP: returning TCP for PC-B "by its TCP flags, one line each for ACK, RST, SYN+ACK, FIN": no setting. EDGE-IN has
  one `established` line for the whole /29 (so VLAN 10 also has no line of its own).
- GAP: "R2 is still able to ping the ISP router": EDGE-IN has no permit for the ISP's replies (172.17.9.14 to
  172.17.9.13); the TEST STEPS even say this ping fails "and that is normal".
- GAP: filter number 121 for the outbound anti-spoofing: the tick always writes `ANTI-SPOOF`.
- GAP: VLAN names USERS / DMZ: no setting; the builder names them VLAN10 / VLAN20.

## At a glance
- ANTI-SPOOF also permits 192.168.99.0/30 (the R2-DSW2 link); the paper says only the own public block may leave.
- R2 routes the public block as two /30 routes (the paper accepts this).
- EDGE-IN otherwise has www to PC-B, DNS replies, echo-reply, `deny ip any any`, and `no ip unreachables` on G0/0/0.
