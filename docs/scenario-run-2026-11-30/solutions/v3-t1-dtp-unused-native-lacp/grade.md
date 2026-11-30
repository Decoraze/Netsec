# Grade: v3-t1-dtp-unused-native-lacp

**FAIL** (1 TOOL-BUG in the question paste; the printed config itself has no HIGH fault). TOOL-BUG 1 | HAND 3 | PAPER 1 | FLUFF 1

Lab text used: `../lab-text` has Labs 1.1-1.7, SPAN, 2.x, 3.x. The ICT1013 labs (4a, 4b, 6a-6d, 7a, 7b, 8a, 10a) are **not available** there and I have no Projects tool, so base-network lines were judged from IOS-XE syntax I am sure of. Lab1.1Notes command boxes are images (blank in the text).

## Findings

1. **TOOL-BUG, MED (HIGH if the student misses it). Rule 5 placement: the question paste puts port ranges on the wrong switch, with no warning.** The sentence "any port G1/0/1 - 10 on SW1 (VLAN 30) or any port G1/0/1 - 12 on SW2 (VLAN 40)" was read as `SW2: ports G1/0/1-10 = VLAN 30` and `SW1: ports G1/0/1-12 = VLAN 40`: the paste takes the switch named before the port text, and the paper names it after. It also put the DTP tick on the wrong SW1 range. The Checks tab showed nothing. builder.txt is right only because the builder deleted both ranges by hand. A student who trusts the paste gets PC-A in VLAN 40 and PC-B in VLAN 30. Fix: bind "ports X on SWn (VLAN v)" to the switch that follows the port text, and warn when a pasted range overlaps an existing range with a different VLAN.
2. **HAND, MED. Rule 2 missing: excluded ranges.** DSW1 prints `ip dhcp excluded-address 172.16.30.254` and `172.16.40.254` only. The question says .1 to .20 "must not be given out" in each VLAN. Type `ip dhcp excluded-address 172.16.30.1 172.16.30.20` and `ip dhcp excluded-address 172.16.40.1 172.16.40.20`. Easy.
3. **HAND, MED. Rule 6 scope: defence spills onto SW2 and DSW1 G1/0/3.** SW2 prints `vlan 500`, `vlan dot1q tag native`, `switchport trunk native vlan 500`; DSW1 `interface GigabitEthernet1/0/3` prints `switchport trunk native vlan 500`. The paper says "SW2 and its link to DSW1 are not part of the security task: leave them as they are" and its check 8.6 looks for VLAN 1 still untagged on that link. The tool applies double tagging to every trunk of the group and cannot leave one link out. Nothing breaks (both ends match), but it is a named "Not asked" item. To follow the paper: drop those three lines on SW2 and the native line on DSW1 G1/0/3, and drop `vlan dot1q tag native` on DSW1 too (it is switch-wide and would tag VLAN 1 towards SW2). Medium effort; judgement needed.
4. **HAND, LOW. Steps the paste missed:** DSW1 "DHCP server" tick (warned), native VLAN 500 instead of the default 999, "Shut unused ports" with VLAN 99, LACP SW1 active / DSW1 passive (default is active/active), /24 on both VLAN grids because both `DSW1 | VLAN nn` rows were refused ("no interface name found"; the SVI addresses still came from the PC rows' gateway column).
5. **PAPER, LOW.** `vlan dot1q tag native` printed together with native VLAN 500, and an explicit `switchport trunk allowed vlan 30,40,500` instead of "remove VLAN 99 from the list". The paper lists both as "Not asked". RACK-FACTS lists tag native + native VLAN on both ends and explicit allowed lists as accepted tool output; VLAN 99 is off the trunk and VLAN 30 crosses it, so the requirement is met another way.
6. **FLUFF.** `spanning-tree mode rapid-pvst`, `spanning-tree vlan 30,40 root primary` on DSW1, `spanning-tree portfast`, VLAN 40 created on SW1 and VLAN 30 on SW2, VLAN 500 named NATIVE-UNUSED.

Correct as printed: LACP active on SW1 G1/0/23-24, passive on DSW1 G1/0/1-2, same trunk lines on members and `Port-channel1`; `switchport nonegotiate` on SW1 G1/0/1-10, both members and Po1; G1/0/11-22 access VLAN 99 + `shutdown`; VLAN 99 not on the trunk; native 500 on both ends of the bundle; `ip routing`, SVIs, pools.

## HAND STEPS the student must repeat
- Delete the two ranges the paste put on the wrong switch.
- DSW1: tick DHCP server. VLAN 30 and 40: prefix 24.
- SW1: native VLAN 500; tick Shut unused ports, VLAN 99.
- EtherChannel: SW1 active, DSW1 passive.
- After pasting: add the two excluded ranges (finding 2); decide on finding 3.
