# v3-t2-q1-smurf-svi-relay-1c: builder run notes

Rack 1C, ISP1. 3 device blocks (SW1, DSW1, R2), 1 warning. The question paste ticked R2 "Smurf defence (no ip
directed-broadcast)" (three times: "Smurf", "amplification", "Smurf" in item 2).

## By-hand steps (6)
- VLAN 10 (192.168.10.126/25) and VLAN 20 (192.168.20.1/24) typed in the grid, each with DNS 8.8.8.8: the SVI rows
  were BAD, and the paper hands out DNS 8.8.8.8 by DHCP.
- R2 "DHCP server" ticked: "R2 is the DHCP server for both VLANs" was not read by the paste.
- R2 "PAT on the ISP interface address" ticked: the paper says users share R2 G0/0/0's address.
- R2 "Spoofed source addresses arriving from the Internet" ticked (defence 3): not detected by the paste.
- DSW1 Custom ACL `102`, extended, Vlan10 in (defence 1): DHCP from 0.0.0.0 permitted first, then
  192.168.10.0/25, then `deny ip any any log`. The L3 switch has no anti-spoofing tick, so it is typed.

## BAD table rows (2)
- `| DSW1 | VLAN 10 | ...` and `| DSW1 | VLAN 20 | ...`: "no interface name found in this line".

## Warnings (1)
- [R2] PAT on the ISP interface is accepted but on the SSNL racks the ISP only carries the public block (the paper
  asks for interface PAT, so the tick stays; RACK-FACTS says this warning is expected).

## Gaps
- GAP: defence 2 on DSW1: an L3 switch has no "no ip directed-broadcast" (Smurf) tick. The paste ticked it on R2
  instead, so `no ip directed-broadcast` lands on R2 G0/0/1 (a /30 link), not on DSW1 Vlan10 / Vlan20.
- GAP: defence 3 filter number: the bogon tick always writes `EDGE-ANTISPOOF`; the paper asks for number 110 and
  there is no setting for the name.
- GAP: "first ten addresses not handed out": no setting. R2 excludes only 192.168.10.126 and 192.168.20.1.
- GAP (soft): defence 1 needs a hand-typed ACL; no tick for an ingress anti-spoof filter on an L3 switch SVI.

## At a glance
- TEST STEPS say `show ip nat translations` => "inside addresses shown as 203.149.210.25 to 203.149.210.29", but
  with interface PAT they show 172.17.9.13 (the text follows the pool, not the tick).
- TEST STEPS still expect `ping 8.8.8.8 source G0/0/1` => !!!!! although the builder's own warning says interface
  PAT does not reach 8.8.8.8 on these racks.
- EDGE-ANTISPOOF content itself (ISP host first, special-use, private, own block 203.149.210.24/29, permit any) matches
  the paper's list.
