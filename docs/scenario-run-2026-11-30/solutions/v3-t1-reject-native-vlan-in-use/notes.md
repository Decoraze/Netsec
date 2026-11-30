# v3-t1-reject-native-vlan-in-use — builder notes

EXPECT: reject. I built it as printed, planted mistake included: native VLAN 20, which is the VLAN of SW1 G1/0/11-20.
Rack label: none (no ISP / Appendix A). The question's "Rack 1C" set Appendix A by itself (harmless).
The paste ticked "SW1 → Double tagging (native VLAN 999 on all trunks)" by itself.

## By-hand steps (4)
1. VLAN 10 prefix 24 (grid). There was a warning, because the DSW1 VLAN rows came back BAD.
2. VLAN 20 prefix 24 (grid). Same reason.
3. DSW1: ticked "DHCP server". The paste missed "the DHCP server for both VLANs", and there was a warning.
4. SW1: native VLAN = 20, typed as the paper prints it ("use VLAN 20"). This is the planted mistake.

## BAD table rows
- `| DSW1 | VLAN 10 | 10.1.10.1 | 255.255.255.0 | - | - |` -> no interface name found in this line
- `| DSW1 | VLAN 20 | 10.1.20.1 | 255.255.255.0 | - | - |` -> no interface name found in this line

## Warnings (final run)
none. **The builder did not warn about the planted mistake.** It accepted native VLAN 20 even though SW1 G1/0/11-20 are access ports in VLAN 20. The first run had 3 warnings (two prefixes and the DHCP server), all fixed by steps 1-3.

## GAPs
- GAP: there is no DHCP excluded-address range. The paper asks for .1-.10 in each VLAN; the tool excludes only .1.

## At a glance in builder.txt
- SW1 and DSW1 both print `vlan 20 / name VLAN20` and then `vlan 20 / name NATIVE-UNUSED`. The PC VLAN is renamed "unused".
- `switchport trunk allowed vlan 10,20,20` has a duplicated VLAN.
- `switchport trunk native vlan 20` on both ends, with PC-B's ports in VLAN 20. This is the planted mistake, printed with no warning.
- The proof line says "Native vlan 20 on every trunk, and that VLAN has no PC ports", which contradicts SW1's own G1/0/11-20 block.
- The unused-ports VLAN check (warn when the unused VLAN equals the native VLAN) exists in the code, but nothing compares the native VLAN with the VLANs of the access ranges.
