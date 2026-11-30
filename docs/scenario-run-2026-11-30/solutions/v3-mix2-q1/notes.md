# v3-mix2-q1: builder notes

Run: `node solutions/v3-mix2-q1/driver.js`. 3 device blocks (SW1, DSW1, R1), 1 warning. Rack: `null` (no ISP in this question).

## By-hand steps (5)
1. VLAN 40 mode back to DHCP. The PC-B row set it to static, but part 1 says any PC on G1/0/13-22 gets an address.
2. Ticked "Routing by OSPF area 0" (part 1). The output has passive-interface on Vlan30/Vlan40 and no static route.
3. SW1 range G1/0/13-22 (VLAN 40): unticked "MAC flooding". The paste ticked it on both ranges because the attack line names no VLAN. The paper asks only for G1/0/2-12.
4. SW1 "Port-security max" = 2 (part 1). Violation stays at the default shutdown. The paste set "Auto-recover after" 30 by itself.
5. SW1 "Hosts with a static IP": PC-B 192.168.40.200, 3C52.82AA.40C8, VLAN 40, G1/0/20 (part 3). This prints the ARP ACL and `ip arp inspection filter`.

## BAD table rows
- `| DSW1 | VLAN 30 | 192.168.30.1 | 255.255.255.0 | - | - |` and `| DSW1 | VLAN 40 | 192.168.40.129 | 255.255.255.128 | - | - |`: "no interface name found in this line". Nothing was typed by hand: the PC-A and PC-B rows had already put the same gateway and prefix in the grid, and the SVIs come out as printed.

## Warnings
- "More than one device is ticked as DHCP server. R1 is used." The paste ticked both DSW1 and R1, as the paper says.

## Gaps
- GAP: two DHCP servers split by VLAN (DSW1 for VLAN 30, R1 for VLAN 40). The tool uses one server: R1 holds both pools, and DSW1 Vlan30 relays to R1 (`ip helper-address 172.16.0.1`) instead of serving the pool itself.
- GAP: "the first 10 usable IP addresses of each VLAN must not be handed out". There is no exclusion-range setting. Only 192.168.30.1, 192.168.40.129 and 192.168.40.200 (PC-B) are excluded.
- GAP: VLAN names STAFF and LAB. The tool always writes `name VLAN30` / `name VLAN40`.

## At a glance
- SW1 snoops only VLAN 40 (needed by DAI). VLAN 30 has no snooping, which the paper does not ask for. Trust and `no ip dhcp snooping information option` are on the uplink.
- R1's OSPF has only 172.16.0.0/30 and no passive line. That is fine: its only port faces DSW1.
