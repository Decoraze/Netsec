# Grade: v3-t1-rogue-dhcp-legacy-router

**PASS by the brief's rule** (no TOOL-BUG, no HIGH HAND), with two MED hand edits, one of them a line the paper forbids. TOOL-BUG 0 | HAND 3 | PAPER 0 | FLUFF 1

Lab text used: `../lab-text` has Labs 1.1-1.7, SPAN, 2.x, 3.x. The ICT1013 labs (4a, 4b, 6a-6d, 7a, 7b, 8a, 10a) are **not available** there and I have no Projects tool, so base-network lines were judged from IOS-XE syntax I am sure of. Lab1.1Notes command boxes are images (blank in the text). Lab1.5Notes p17 gives `ip dhcp relay information trusted` as the per-interface fix.

## Findings

1. **HAND, MED. Rule 4/5: Option 82 fixed the way the paper forbids.** SW1 prints `no ip dhcp snooping information option`; R1 `interface GigabitEthernet0/0/0` has no trust line. The paper: "SW1 must go on adding its own information ... Make R1 accept such requests on the one interface where VLAN 10's requests arrive, not with a setting for the whole router". The printed form works on the rack (RACK-FACTS), but the paper names where, so it is a mark loss; DHCP and the rogue-server defence still work, hence MED. Same tool gap as in v3-t1-snoop-starve-relay-global and v3-t1-ipsg-binding-arp-static. Fix, easy: leave the `no` line out on SW1; on R1 `interface GigabitEthernet0/0/0` type `ip dhcp relay information trusted`.
2. **HAND, MED. Rule 2 missing: excluded ranges.** R1 prints `.254` only per VLAN; the question says .241 to .254. Type `ip dhcp excluded-address 192.168.10.241 192.168.10.254` and `ip dhcp excluded-address 192.168.20.241 192.168.20.254`.
3. **HAND, LOW.** VLAN boxes on the two access cables to R1 (they fall back to VLAN 1 otherwise), /24 on both VLAN grids, R1 "DHCP server" tick (warned).
4. **FLUFF.** Proof row says "only the uplinks are trusted" where the trusted port is the access port G1/0/23; PortFast on the PC ranges; VLAN names.

Correct as printed: snooping global + VLAN 10 only; `ip dhcp snooping trust` on G1/0/23 only (not G1/0/24, not the PC range); no rate limit, no errdisable recovery; G1/0/23 access VLAN 10 and G1/0/24 access VLAN 20, no trunk; R1 two plain routed ports, two pools, no route.

## HAND STEPS the student must repeat
- Cable VLAN boxes: G1/0/23 = VLAN 10, G1/0/24 = VLAN 20.
- VLAN 10 and 20: prefix 24. R1: tick DHCP server.
- After pasting: findings 1 and 2.
