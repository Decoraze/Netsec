# Grade: v3-t1-reject-native-vlan-in-use

**FAIL** (EXPECT: reject, and the tool printed a config with no warning). TOOL-BUG 1 | HAND 2 | PAPER 0 | FLUFF 0

Lab text used: `../lab-text` has Labs 1.1-1.7, SPAN, 2.x, 3.x. The ICT1013 labs (4a, 4b, 6a-6d, 7a, 7b, 8a, 10a) are **not available** there and I have no Projects tool, so base-network lines were judged from IOS-XE syntax I am sure of. Lab1.1Notes command boxes are images (blank in the text). Lab1.3Notes p8: the dedicated native VLAN "should not be assigned to any access ports".

## Findings

1. **TOOL-BUG, HIGH. Rule 9 input-check: native VLAN equal to an access VLAN is accepted in silence.** With native VLAN 20 typed as the paper says, the Checks tab shows "none" and SW1 and DSW1 print:
   - `switchport trunk native vlan 20` on G1/0/24 of both, while SW1 `interface range GigabitEthernet1/0/11 - 20` is `switchport access vlan 20`;
   - `vlan 20` / `name VLAN20` followed by `vlan 20` / `name NATIVE-UNUSED` (the PC VLAN is renamed "unused");
   - `switchport trunk allowed vlan 10,20,20` (duplicate);
   - proof row "Native vlan 20 on every trunk, and that VLAN has no PC ports", which is false here (rule 8, same root).
   The paper's own verdict: a solver that prints the native line with 20 fails. A student gets no hint that the number must be queried with the examiner. (Because the tool also prints `vlan dot1q tag native`, VLAN 20 frames stay tagged on these switches, so the hole is not actually opened on the rack; the mark is lost all the same, and the paper lists the tag-native form as "not a way round".)
   Smallest fix: on every run compare the native VLAN number with the VLANs of all access ranges and SVIs in the trunk group; if it is in use, show a red warning that names the VLAN and the ports ("VLAN 20 is the access VLAN of SW1 G1/0/11-20: a native VLAN must have no access port; ask for another number") and do not print the native lines. The code already has the same kind of check for unused VLAN = native VLAN.
2. **HAND, MED (only matters if the examiner gives a free VLAN).** Excluded ranges: DSW1 prints `.1` only per VLAN; the question says .1 to .10. Type `ip dhcp excluded-address 10.1.10.1 10.1.10.10` and `ip dhcp excluded-address 10.1.20.1 10.1.20.10`.
3. **HAND, LOW.** DSW1 "DHCP server" tick (warned), /24 on both VLAN grids (both `DSW1 | VLAN nn` rows refused).

The base network is otherwise sound (SVIs, `ip routing`, pools, trunk, access ranges).

## HAND STEPS the student must repeat
- VLAN 10 and 20: prefix 24. DSW1: tick DHCP server.
- The student must spot the planted mistake alone: do not type 20 as native VLAN; tell the examiner VLAN 20 is in use on G1/0/11-20.
