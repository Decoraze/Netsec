# v3-t1-snoop-starve-relay-global — builder notes

Rack label: none (no ISP / Appendix A). The question's "Rack 1C" set Appendix A by itself (harmless).
The paste ticked these by itself: R1 = DHCP server, and SW1 / VLAN 10 -> DHCP starvation.

## By-hand steps (6)
1. VLAN 10 prefix 24 (grid). The warning said "no prefix typed, /24 assumed" because the DSW1 VLAN rows came back BAD.
2. VLAN 20 prefix 24 (grid). Same reason.
3. Ticked "Routing by OSPF" (st.opts.ospf). The paper says R1 and DSW1 use OSPF area 0 and no static route. Before this tick, R1 had two static routes.
4. SW1 starvation rate = 5 (item 1). The paste left the default 10.
5. SW1 Auto-recover after (s) = 30 (item 1). The paste did not catch "recovers by itself after 30 seconds".
6. SW1: ticked "verify MAC address" for snooping (item 2).

## BAD table rows
- `| DSW1 | VLAN 10 | 192.168.10.254 | 255.255.255.0 | - | - |` -> no interface name found in this line
- `| DSW1 | VLAN 20 | 192.168.20.254 | 255.255.255.0 | - | - |` -> no interface name found in this line

The addresses still came out right, from the PC rows' gateway column. Only the prefix was lost (steps 1 and 2).

## Warnings (final run)
none. The first run had 2: the VLAN 10 and VLAN 20 prefixes.

## GAPs
- GAP: item 3 cannot be set. There is no tick to keep Option 82 on, and none for `ip dhcp relay information trust-all` on DSW1. The tool always prints `no ip dhcp snooping information option` on a snooping switch, which is the exact opposite of "do not turn this off on SW1". DSW1 gets no trust-all line.
- GAP: there is no DHCP excluded-address range. .250-.254 should be excluded in each VLAN; the tool excludes only .254 (the gateway).

## At a glance in builder.txt
- SW1 prints `no ip dhcp snooping information option`, which the paper forbids. DSW1 has no relay trust line.
- R1 has `ip dhcp excluded-address 192.168.10.254` and `192.168.20.254` only, where .250-.254 was asked.
- OSPF: DSW1 has passive-interface Vlan10/Vlan20 and R1 has network 10.10.10.0/30. No static routes remain. That looks right.
- VLAN 20 is untouched (no snooping, no rate limit). That looks right.
