# Grade: v3-t1-ipsg-binding-arp-static

**FAIL** (1 TOOL-BUG in the question paste; the printed config has four MED hand edits). TOOL-BUG 1 | HAND 6 | PAPER 0 | FLUFF 1

Lab text used: `../lab-text` has Labs 1.1-1.7, SPAN, 2.x, 3.x. The ICT1013 labs (4a, 4b, 6a-6d, 7a, 7b, 8a, 10a) are **not available** there and I have no Projects tool, so base-network lines were judged from IOS-XE syntax I am sure of. Lab1.1Notes command boxes are images (blank in the text). Lab1.7Notes confirms `ip verify source`, `ip verify source mac-check` plus port security, and `ip source binding mac vlan ip interface`. Lab1.6Notes p11 confirms the optional `static` keyword on the filter.

## Findings

1. **TOOL-BUG, MED (HIGH if the student misses it). Rule 5 placement: the question paste adds a wrong range, no warning.** "VLAN 10 (SW1 ports G1/0/1 - 10) and VLAN 20 (SW1 ports G1/0/11 - 20)" was read as `SW1: ports G1/0/1-10 = VLAN 20`: the paste pairs a port range with the VLAN named after it, and the paper names the VLAN before. Before the hand deletion this printed a second block putting G1/0/1-10 in VLAN 20 (test step "G1/0/1 = VLAN 20 (PC-A)"). Same root as the wrong-switch ranges in the dtp and tagnative scenarios: ranges are bound to a neighbouring word by position. The same paste also ticked both IPSG forms on every SW1 range.
2. **HAND, MED. Rule 4/5: Option 82 fixed the way the paper forbids.** SW1 prints `no ip dhcp snooping information option`; DSW1 Vlan10/Vlan20 have no trust line. The paper: "SW1 must go on adding its own information ... Make DSW1 accept such requests only on the two interfaces". Works on the rack (RACK-FACTS) but the paper names where, so mark loss. Fix: drop the `no` line on SW1; on DSW1 `interface Vlan10` and `interface Vlan20` type `ip dhcp relay information trusted`. Easy.
3. **HAND, MED. Rule 2 missing: default route on DSW1.** Missing: `ip route 0.0.0.0 0.0.0.0 172.16.0.1` on DSW1. The question asks for it by name. Pings still work without it (every network is connected to DSW1), so MED. The tool writes no DSW1 route when no ISP is cabled.
4. **HAND, MED. Rule 5/6: DAI in a VLAN with no DHCP.** SW2 prints `ip arp inspection filter STATIC-HOSTS vlan 30` without `static`, plus `ip dhcp snooping`, `ip dhcp snooping vlan 30`, `no ip dhcp snooping information option` and `ip dhcp snooping trust`. Item 3: "nothing learnt from DHCP is to be used for the check"; part 7: "No DHCP snooping on SW2". The behaviour is the same (the table is empty), but the form asked is the other one. Fix: add `static` to the filter line and leave the four snooping lines out on SW2. Easy.
5. **HAND, MED. Rule 2 missing: excluded ranges.** R1 prints .1 for VLAN 10 and .1, .5 for VLAN 20; the question says .1 to .10 in each. Type `ip dhcp excluded-address 192.168.10.1 192.168.10.10` and `ip dhcp excluded-address 192.168.20.1 192.168.20.10`.
6. **HAND, LOW. Grid corrections.** The PC-B row set VLAN 20 to static (no pool, no relay) although the VLAN is on DHCP: the row's own message says so. The SRV1 row did not set VLAN 30 to static, so a VLAN30 pool and a helper on Vlan30 were printed until fixed. Three `DSW1 | VLAN nn` rows refused; VLAN 10 prefix typed.
7. **HAND, LOW.** Untick IP+MAC on 1-10 and plain IP on 11-20; add PC-B and SRV1 to "Hosts with a static IP" (both warned). At the demo the shut port on G1/0/11-20 is brought back with `shutdown` / `no shutdown` (no errdisable recovery is printed, which is right).
8. **FLUFF.** All three VLANs created on both access switches and allowed on both trunks; PortFast; VLAN names.

Correct as printed: `ip verify source` on G1/0/1-10 with no port security; `switchport port-security` + `ip verify source mac-check` on G1/0/11-20; `ip source binding 00e0.4c68.0b22 vlan 20 192.168.20.5 interface GigabitEthernet1/0/20`; snooping for VLANs 10,20 with trust on G1/0/24 and no rate limit; SW2 DAI VLAN 30 with ARP ACL 192.168.30.10 / 00e0.4c68.0c33 and ARP trust on the uplink; R1 three routes, two pools; helpers on Vlan10/Vlan20 only.

## HAND STEPS the student must repeat
- Delete the pasted range SW1 G1/0/1-10 = VLAN 20.
- SW1 1-10: IP spoofing only. SW1 11-20: IP + MAC only.
- VLAN 10 prefix 24; VLAN 20 back to DHCP; VLAN 30 static.
- Static hosts: PC-B on SW1 G1/0/20, SRV1 on SW2 G1/0/1.
- After pasting: findings 2, 3, 4, 5.
