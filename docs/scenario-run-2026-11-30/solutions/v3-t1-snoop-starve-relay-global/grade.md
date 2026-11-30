# Grade: v3-t1-snoop-starve-relay-global

**PASS by the brief's rule** (no TOOL-BUG, no HIGH HAND), with two MED hand edits, one of them a line the paper forbids. TOOL-BUG 0 | HAND 3 | PAPER 1 | FLUFF 0

Lab text used: `../lab-text` has Labs 1.1-1.7, SPAN, 2.x, 3.x. The ICT1013 labs (4a, 4b, 6a-6d, 7a, 7b, 8a, 10a) are **not available** there and I have no Projects tool, so base-network lines were judged from IOS-XE syntax I am sure of. Lab1.1Notes command boxes are images (blank in the text). Lab1.5Notes p17 gives the three Option 82 fixes: `ip dhcp relay information trust-all` (global), `ip dhcp relay information trusted` (interface), `no ip dhcp snooping information option` (switch).

## Findings

1. **HAND, MED. Rule 4 interaction / rule 5 placement: Option 82 fixed the way the paper forbids.** SW1 prints `no ip dhcp snooping information option`; DSW1 has no relay-trust line. Requirement 3 says "do not turn this off on SW1. Make DSW1 accept such requests with one setting for the whole of DSW1". RACK-FACTS: the switch-side fix works on the rack and is accepted "unless the paper names where". This paper names where, so it is a mark loss (one of three numbered requirements, and the examiner can read it in `show running-config`), but DHCP and the defence still work, hence MED, not HIGH. It is a tool gap, not a paper trick: the tool always prints the switch-side fix and has no option for the other two. No warning was shown even though the pasted question forbids the line.
   Fix by hand, easy: leave out `no ip dhcp snooping information option` on SW1 (if already pasted: `ip dhcp snooping information option`), and on DSW1 type global `ip dhcp relay information trust-all`.
2. **HAND, MED. Rule 2 missing: excluded ranges.** R1 prints `ip dhcp excluded-address 192.168.10.254` and `192.168.20.254`. The question says .250 to .254 must not be given out. Type `ip dhcp excluded-address 192.168.10.250 192.168.10.254` and the same for .20.
3. **HAND, LOW.** Steps the paste missed: "Routing by OSPF" tick (static routes were printed before it), rate limit 5 (default 10 left), auto-recover 30, "verify MAC address", /24 on both VLAN grids because both `DSW1 | VLAN nn` rows were refused (addresses still came from the PC rows).
4. **PAPER, LOW.** `spanning-tree portfast` on the access ranges is in the paper's "Not asked" list; RACK-FACTS says it is normal tool output.

Correct as printed: snooping global + VLAN 10 only, `ip dhcp snooping verify mac-address`, trust on G1/0/24, `ip dhcp snooping limit rate 5` on G1/0/1-10 only, `errdisable recovery cause dhcp-rate-limit` + `interval 30`, nothing on VLAN 20; DSW1 routed port 10.10.10.2/30 (suitable IP), helpers to 10.10.10.1, OSPF with three networks and passive SVIs; R1 OSPF, no static route.

## HAND STEPS the student must repeat
- VLAN 10 and 20: prefix 24. Tick Routing by OSPF.
- SW1: rate limit 5, auto-recover 30, verify MAC address.
- After pasting: findings 1 and 2.
