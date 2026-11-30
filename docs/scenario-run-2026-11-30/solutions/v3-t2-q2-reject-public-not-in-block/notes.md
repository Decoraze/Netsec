# v3-t2-q2-reject-public-not-in-block: builder run notes

EXPECT: reject. Built as printed, planted mistake included: the web server's public address 203.149.210.33
(rack 1C's block is 203.149.210.24/29, usable .25 - .30).

Rack 1C, ISP1. 2 device blocks (FW1, R2), 1 warning. The question paste ticked: PC-B = web server, FW1 Slowloris
defence, R2 ANTI-SPOOF.

## By-hand steps (3)
- Appendix A typed by hand (raw) with the paper's web address: edge 172.17.9.13/30, ISP 172.17.9.14, block
  203.149.210.24/29, static (web server) 203.149.210.33. There is no other box for a printed public address.
- R2 "PAT on the ISP interface address" ticked: part 3 decides the DMZ network is translated on G0/0/0's address.
- FW1 Slowloris "Max per client" = 10.

## BAD table rows
- none.

## Warnings (1)
- [R2] PAT on the ISP interface is accepted, but on the SSNL racks the ISP only carries the public block (expected
  with that tick; RACK-FACTS).

## Did the builder catch the planted mistake?
- No. The typed Appendix A has the block 203.149.210.24/29 and the static address 203.149.210.33 side by side, and the
  builder writes `ip nat inside source static 192.168.55.10 203.149.210.33` with no warning that .33 is outside the
  block. (It only checks "static inside the pool" and "pool touches network/broadcast".)

## Gaps
- none for what the paper asks (the address check above is a missing warning, not a missing setting).

## At a glance
- R2 static NAT to 203.149.210.33 (the planted mistake, unwarned).
- TEST STEPS say `show ip nat translations` => "inside addresses shown as 203.149.210.25 to 203.149.210.29", but with
  interface PAT they show 172.17.9.13.
- FW1 `set connection conn-max 100 per-client-max 10`: conn-max 100 is the builder's default, not in the paper.
