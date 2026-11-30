# v3-t1-tagnative-span-l3-bundle — builder notes

Rack label: none (no ISP / Appendix A). The question's "Rack 1C" set Appendix A by itself (harmless).
The DSW2-DSW1 cables were drawn with mode `routed`, as part 4 says. Otherwise the builder would have guessed trunk.

## By-hand steps (11)
1. Deleted the two ranges the question paste put on the wrong switch: DSW2 G1/0/1-10 = VLAN 10 and SW1 G1/0/1-10 = VLAN 20. It takes the switch named before the port text. My own SW1 = 10 and SW2 = 20 stay.
2. Removed the PC-C cable from the canvas. PC-C has no address and only listens on the mirror port. The cable made G1/0/23 a VLAN 1 PC port, which gave the warning "No subnet yet for VLAN 1", put VLAN 1 on the trunks and added interface Vlan1 on DSW1. The PC-C device stays on the canvas.
3. Grid DSW2 G1/0/11 = 10.255.0.1/30.
4. Grid DSW1 G1/0/11 = 10.255.0.2/30.
   Steps 3 and 4: both Port-channel 5 rows came back BAD, and the page has no routed bundle, so the bundle addresses went on the first cable of the pair.
5. VLAN 10 prefix 24 (grid). There was a warning, because the DSW1 VLAN rows came back BAD.
6. VLAN 20 prefix 24 (grid). Same reason.
7. DSW2: ticked "DHCP server". The paste missed "functions as DHCP server".
8. Ticked "Routing by OSPF" (the paper says OSPF area 0, no static route).
9. SW1: ticked Double tagging. The paste hint said "tick it on a switch by hand"; the tick then applies to DSW1, SW1 and SW2.
10. DSW1: ticked root primary. Nothing printed a root line before this, because there is no loop.
11. SW1: SPAN source G1/0/24, destination G1/0/23 (item 2).

## BAD table rows
- `| DSW2 | Port-channel 5 | 10.255.0.1 | 255.255.255.252 | - | - |` -> no interface name found in this line
- `| DSW1 | Port-channel 5 | 10.255.0.2 | 255.255.255.252 | - | - |` -> no interface name found in this line
- `| DSW1 | VLAN 10 | 192.168.10.254 | 255.255.255.0 | - | - |` -> no interface name found in this line
- `| DSW1 | VLAN 20 | 192.168.20.254 | 255.255.255.0 | - | - |` -> no interface name found in this line
- `| PC-C | NIC | none | - | - | - |` -> no IP address found in this line (expected: PC-C has no address)

## Warnings (final run)
- No subnet yet for DSW1 G1/0/12 – DSW2 G1/0/12. Left as is: that cable should be the second member of the routed bundle, and the page cannot build one. The first run had 7 warnings.

## GAPs
- GAP: there is no layer 3 (routed) EtherChannel. Bundles form only between L2 trunks, the group number is automatic (1, 2, ...) and there is no address on a Port-channel. Group 5, mode on, `no switchport` on Port-channel5 with 10.255.0.x/30 cannot be built. Output: two separate routed ports, only G1/0/11 addressed, and G1/0/12 with no IP.
- GAP: there is no double tagging defence that leaves the native VLAN unchanged. Item 1 asks only for `vlan dot1q tag native` on every switch with a trunk. The tool always moves the native VLAN to 999 (or a typed number) and creates that VLAN.
- GAP: VLAN 1 cannot be added to the root line. The paper asks for VLAN 1, 10 and 20; the tool prints `spanning-tree vlan 10,20 root primary`.
- GAP: there is no DHCP excluded-address range. The paper asks for .1-.9 plus the gateway; the tool excludes only .254.
- GAP: a mirror-destination PC with no address cannot sit on the canvas cabled without becoming a VLAN 1 access port (step 2).

## At a glance in builder.txt
- DSW1 and DSW2 have no `interface Port-channel5` and no `channel-group 5 mode on`. G1/0/12 on both is `no switchport` with no IP. OSPF runs only over G1/0/11.
- SW1, SW2 and DSW1 have `vlan 999 / name NATIVE-UNUSED`, `switchport trunk native vlan 999` and 999 in the allowed list. Item 1 says the native VLAN must not change.
- DSW1 has `spanning-tree vlan 10,20 root primary`, with no VLAN 1.
- `ip dhcp excluded-address 192.168.10.254` and `192.168.20.254` only.
- SPAN `monitor session 1 source interface G1/0/24` / `destination interface G1/0/23`. It looks right; no direction is given, so the default is both.
