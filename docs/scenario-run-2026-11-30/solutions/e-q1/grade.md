# e-q1 grade

**PASS** | TOOL-BUG 0 | HAND 0 | PAPER 1 | FLUFF 2

All asked items are printed and correct: VLAN 10 as 192.168.10.192/26 with gateway .254 (pool network, mask,
default-router, DNS 8.8.8.8, .254 excluded), VLAN 20 /24 with no pool and no relay, DSW1 G1/0/1 routed 10.1.3.1/29 with
`ip routing`, helper 10.1.3.3 on Vlan10 only, R1 route back to 192.168.10.192/26, SW2 creates VLAN 10 and carries it on
both trunks, SW1 range 2-24 and SW2 range 3-24 leave the uplinks out. No defence of any kind is printed (the main
scoping test): pass.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 6 scope | SW1, SW2, DSW1 | ` spanning-tree portfast` on access ranges; ` switchport trunk allowed vlan 10,20` on trunks | Paper lists both as not asked; RACK-FACTS calls both normal tool output. The list holds both VLANs on every trunk, so nothing is cut. | PAPER | LOW |
| 2 | 6 scope | SW1 | `vlan 20` / ` name VLAN20` | SW1 has no VLAN 20 port and passes it nowhere. Harmless. | FLUFF | LOW |
| 3 | 6 scope | R1 | `ip route 192.168.20.0 255.255.255.0 10.1.3.1` | R1 only answers the VLAN 10 relay; the route is unused but harmless. | FLUFF | LOW |

## HAND STEPS the student must repeat

None.
