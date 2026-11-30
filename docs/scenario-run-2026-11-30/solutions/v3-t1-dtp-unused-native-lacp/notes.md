# v3-t1-dtp-unused-native-lacp — builder notes

Rack label: none (no ISP / Appendix A). The question's "Rack 1C" set Appendix A by itself (harmless).

## By-hand steps (7)
1. Deleted the two ranges the question paste put on the wrong switch. The paste read "G1/0/1 - 10 on SW1 (VLAN 30)" as SW2 and "G1/0/1 - 12 on SW2 (VLAN 40)" as SW1, because it takes the switch named *before* the port text. My own ranges (SW1 G1/0/1-10 = 30, SW2 G1/0/1-12 = 40) stay. This also dropped the DTP tick the paste had put on the wrong SW1 range.
2. VLAN 30 prefix 24 (grid). The warning said "no prefix typed, /24 assumed", because both DSW1 rows came back BAD.
3. VLAN 40 prefix 24 (grid). Same reason.
4. DSW1: ticked "DHCP server". The paste did not catch "the DHCP server for both VLANs", and the warning said "No DHCP server for VLAN 30, VLAN 40".
5. SW1: native VLAN = 500. The paste ticked double tagging with 999; the paper says to use VLAN 500.
6. SW1: ticked "Shut unused ports", unused VLAN = 99. The paste ticks nothing for "not in use ... must get no link".
7. EtherChannel mode: SW1 active, DSW1 passive (the default is active on both).

## BAD table rows
- `| DSW1 | VLAN 30 | 172.16.30.254 | 255.255.255.0 | - | - |` -> no interface name found in this line
- `| DSW1 | VLAN 40 | 172.16.40.254 | 255.255.255.0 | - | - |` -> no interface name found in this line

The tool does not read "VLAN 30" as the SVI Vlan30 of an L3 switch row. The SVI addresses still came out right, from the PC rows' gateway column, but the prefix was lost (step 2).

## Warnings (final run)
none. The first run had 3: the VLAN 30 and VLAN 40 prefixes, and no DHCP server.

## GAPs
- GAP: there is no DHCP excluded-address range. The paper says .1-.20 must not be given out in each VLAN; the tool excludes only the gateway (.254).
- GAP: there is no way to keep SW2 and DSW1 G1/0/3 out of the double tagging defence. Native VLAN 500 and `vlan dot1q tag native` go to every switch in the trunk group, but the paper says SW2 and its link are not part of the task and should be left as they are.

## At a glance in builder.txt
- SW2 gets `vlan 500 / vlan dot1q tag native / switchport trunk native vlan 500`, and DSW1 G1/0/3 gets native VLAN 500. The paper asked to leave SW2 and its link as they are.
- `ip dhcp excluded-address 172.16.30.254` and `172.16.40.254` only. The printer ranges .1-.20 are missing.
- The SW1 and SW2 trunks allow 30,40,500 (both PC VLANs on both access switches). VLAN 99 is correctly kept off the trunk.
- The DSW1 end of Po1 has no `switchport nonegotiate`. Only SW1 was asked.
