# Grade: v3-t1-tagnative-span-l3-bundle

**FAIL** (1 TOOL-BUG in the question paste, 1 HIGH HAND item). TOOL-BUG 1 | HAND 5 | PAPER 1 | FLUFF 1

Lab text used: `../lab-text` has Labs 1.1-1.7, SPAN, 2.x, 3.x. The ICT1013 labs (4a, 4b, 6a-6d, 7a, 7b, 8a, 10a) are **not available** there and I have no Projects tool, so base-network lines were judged from IOS-XE syntax I am sure of. Lab1.1Notes command boxes are images (blank in the text). The SPAN lab confirms `monitor session 1 source interface` / `destination interface`. Lab1.3Notes p8 confirms the switch-wide "tag native" alternative.

## Findings

1. **HAND, HIGH. Rule 2 missing: no layer 3 EtherChannel.** DSW1 and DSW2 print two separate routed ports: `interface GigabitEthernet1/0/11` with the /30 address and `interface GigabitEthernet1/0/12` with `no switchport` and no address. Missing on both: `channel-group 5 mode on` and `interface Port-channel5` with the address. The question asks "one routed link (layer 3 EtherChannel, group 5, a fixed bundle)" and its check 6.5 pulls one cable: with G1/0/11 pulled, OSPF, DHCP relay and all routing between the two switches stop. The tool has no routed bundle; its only sign is the warning "No subnet yet for DSW1 G1/0/12 – DSW2 G1/0/12".
   Fix by hand on both switches (about 8 lines each, medium; Lab 6b text not available here, this is the IOS-XE form): remove the address from G1/0/11; `interface range GigabitEthernet1/0/11 - 12` / `no switchport` / `channel-group 5 mode on` / `no shutdown`; `interface Port-channel5` / `no switchport` / `ip address 10.255.0.2 255.255.255.252` (.1 on DSW2).
2. **TOOL-BUG, MED (HIGH if missed). Rule 5 placement: paste puts ranges on the wrong switch, no warning.** "any port G1/0/1 - 10 on SW1 (VLAN 10) or any port G1/0/1 - 10 on SW2 (VLAN 20)" became `DSW2: ports G1/0/1-10 = VLAN 10` and `SW1: ports G1/0/1-10 = VLAN 20`. Same root as in v3-t1-dtp-unused-native-lacp. Corrected by hand; builder.txt is not affected.
3. **HAND, MED. Rule 6 scope / rule 7 values: native VLAN changed although the paper forbids it.** SW1, SW2, DSW1 print `vlan 999` / `name NATIVE-UNUSED`, `switchport trunk native vlan 999` and 999 in the allowed list, next to the asked `vlan dot1q tag native`. Item 1: "Do not change which VLAN crosses a trunk without a tag"; check 8.2 looks for it. RACK-FACTS accepts the two forms together in general, but this paper rules one out, so mark loss. The tool cannot print the switch-wide form alone. Fix: leave out the `vlan 999` block and the native line on the three switches, and print the allowed list as 10,20. Easy but on three devices. The proof row "Native vlan 999 on every trunk" then no longer applies.
4. **HAND, MED. Rule 2 missing: excluded ranges.** DSW2 prints only `.254` per VLAN; the question says .1 to .9 and the gateway. Type `ip dhcp excluded-address 192.168.10.1 192.168.10.9` and `ip dhcp excluded-address 192.168.20.1 192.168.20.9`.
5. **HAND, LOW. Rule 2 missing: VLAN 1 in the root line.** DSW1 prints `spanning-tree vlan 10,20 root primary`; the question names VLAN 1, 10 and 20. Type `spanning-tree vlan 1,10,20 root primary`. Same gap as in v3-t1-stp-guards-root-hsrp.
6. **HAND, LOW.** Many set-up steps: remove the PC-C cable from the canvas (it turns G1/0/23 into a VLAN 1 PC port, adds Vlan1 and VLAN 1 on the trunks); bundle addresses typed on G1/0/11 because both `Port-channel 5` rows were refused; both `DSW1 | VLAN nn` rows refused; ticks for DHCP server on DSW2, OSPF, double tagging, root primary, SPAN.
7. **PAPER, LOW.** `passive-interface Vlan10` / `Vlan20` on DSW1: the paper's "Not asked" list names it, RACK-FACTS lists it as the proven OSPF form. Both networks are still announced.
8. **FLUFF.** PortFast, VLAN 10 on SW2 (Neutral), VLAN names.

Correct as printed: `vlan dot1q tag native` on the three switches with a trunk and not on DSW2; SW1 two trunks, VLAN 20 present on SW1; SPAN session 1 source G1/0/24 (both directions by default), destination G1/0/23, with no VLAN or address on G1/0/23; helpers to 10.255.0.1; OSPF on both; pools on DSW2; no static route.

## HAND STEPS the student must repeat
- Delete the two ranges the paste put on the wrong switch. Remove the PC-C cable.
- Grid: 10.255.0.1/30 and .2/30; VLAN 10 and 20 prefix 24.
- Tick: DSW2 DHCP server, Routing by OSPF, SW1 double tagging, DSW1 root primary, SW1 SPAN G1/0/24 to G1/0/23.
- After pasting: findings 1 (must), 3, 4, 5.
