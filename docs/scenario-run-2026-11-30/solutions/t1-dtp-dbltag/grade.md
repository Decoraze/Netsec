# t1-dtp-dbltag grade

**PASS** | TOOL-BUG 0 | HAND 4 | PAPER 3 | FLUFF 1

The defences are complete and consistent: `switchport nonegotiate` with fixed modes on G1/0/1-16 and on the trunk
G1/0/24 of SW1 only (DSW1's end is a fixed trunk without it, as the paper wants); native VLAN 999 on both ends of the
trunk; G1/0/17-23 access, VLAN 99, shutdown; VLAN 99 is not on the trunk and 999 is not used for the unused ports.
Base network: DSW1 G1/0/13 = 10.30.0.2/30, both SVIs with helper 10.30.0.1, OSPF area 0 with all three networks on
DSW1 and the link on R1, no static routes. No STP, port-security, snooping or recovery lines.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 2 missing / 7 values | R1 | printed `ip dhcp excluded-address 192.168.30.1` / `...40.1`; missing: `ip dhcp excluded-address 192.168.30.1 192.168.30.20` and `ip dhcp excluded-address 192.168.40.1 192.168.40.20` | "The first 20 addresses of each VLAN are reserved"; the demo expects .21 or higher. No setting for an exclusion range (same gap as t1-macflood-stp). | HAND | MED |
| 2 | 7 values | SW1, DSW1 | ` name VLAN30`, ` name VLAN40` | The paper names them STAFF and STUDENT. The name is hard-coded as VLAN<n> (engine line 645). | HAND | LOW |
| 3 | 6 scope | SW1, DSW1 | `vlan dot1q tag native` | Paper lists the global tagging form as not asked (it names the native VLAN instead). RACK-FACTS: this line together with native 999 on both ends is proven and accepted. Both switches have it, so the ends agree. | PAPER | LOW |
| 4 | 1 syntax (form) | SW1, DSW1 | ` switchport trunk allowed vlan 30,40,999` | Paper wants the lab's `remove 99` form and lists the replacing form as not asked. The printed list keeps 30, 40 and the native 999 and leaves 99 out, so the asked result (VLAN 99 not carried) is met; RACK-FACTS calls allowed lists normal. Two valid ways. | PAPER | LOW |
| 5 | 6 scope | SW1 | ` spanning-tree portfast` on G1/0/1-16 | Not asked by the paper; normal per RACK-FACTS. | PAPER | LOW |
| 6 | cosmetic | SW1, DSW1 | `vlan 999` / ` name NATIVE-UNUSED` | Odd name when the unused VLAN is 99 (`name UNUSED`); creating 999 is Neutral. | FLUFF | LOW |

Not a finding: no `nonegotiate` on the shut ports G1/0/17-23 (the paper lists it as Neutral; a shut port sends no DTP).
The two BAD table rows (`| VLAN 30 |`, `| VLAN 40 |`) changed nothing: the PC rows already set the same gateways.

## HAND STEPS the student must repeat

1. (MED, one tick) Options: OSPF (area 0). The paste does not detect "Use OSPF".
2. (MED, one tick + one box) SW1: "Shut unused ports", unused VLAN = 99. The paste does not detect it.
3. (LOW) SW1 native VLAN box = 999 (already the default).
4. (MED, type by hand) R1: the two exclusion ranges .1-.20 (finding 1).
5. (LOW, type by hand) `vlan 30` / `name STAFF`, `vlan 40` / `name STUDENT` on SW1 and DSW1 (finding 2).
