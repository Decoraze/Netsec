# v3-t2-q2-fw-slowloris-bcp38-6f: builder run notes

Rack 6F, ISP1. 3 device blocks (SW3, FW1, R2), 0 warnings. The question paste ticked: PC-B = web server,
FW1 Slowloris defence, R2 ANTI-SPOOF (IP spoofing out to the Internet). No access range on SW3 (factory default).

## By-hand steps (4)
- FW1 E1/6 = 192.168.62.94/27 typed in the grid: the table's "Suitable IP" gave 192.168.62.65, but PC-B's gateway
  in Table Q2 is .94.
- Appendix A typed by hand (raw): the formula puts the web server on the last usable address and the pool on
  first to fifth; the paper wants the web server on the FIRST usable (203.149.211.33) and the pool on the 4th to
  6th usable (203.149.211.36 - .38).
- FW1 Slowloris "Max per client" = 10 (the paper's number; the default is 5).
- FW1 Custom ACL `INSIDE-IN` on zone inside, in: PC-C may open www on PC-B, PC-C denied everything else, then
  `permit ip any any` (rule 2: PC-C has no Internet; PC-A keeps everything).

## BAD table rows
- none.

## Warnings
- none.

## Gaps
- GAP: "SW3 is left at its factory default settings": no setting to leave a plain switch unconfigured; the builder
  prints a SW3 block (hostname, ports in VLAN 1, portfast).
- GAP (soft): rule 2 (PC-C no Internet) has no tick; it needs a hand-typed firewall ACL.

## At a glance
- SW3 block is not empty although the paper says factory defaults (see gap).
- Slowloris line is `set connection conn-max 100 per-client-max 10`: the conn-max 100 is the builder's default,
  the paper gives only the per-client number.
- R2 NAT-INSIDE also permits 192.168.62.64/27 (dmz) and 192.168.60.0/29 (link); the paper's shared addresses are for
  "users of the inside network" (192.168.61.128/25).
- TEST STEPS still expect `PC-C :: ping 8.8.8.8 => Replies.`, which the PC-C rule now blocks (the test list does not
  read custom ACLs).
