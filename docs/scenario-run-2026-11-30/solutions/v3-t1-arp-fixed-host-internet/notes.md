# v3-t1-arp-fixed-host-internet — builder notes

Rack label: 1C, ISP1. Appendix A gives R1 G0/0/0 = 172.17.9.13/30 and ISP 172.17.9.14, which match part 3.
The paste ticked these by itself: Rack 1C, and SW1 / VLAN 10 -> ARP poisoning (DAI) on both VLAN 10 ranges (G1/0/1-11 and G1/0/12).

## By-hand steps (6)
1. VLAN 20 prefix 24 (grid). There was a warning, because the DSW1 VLAN rows came back BAD. VLAN 10 got /24 from the SRV1 row.
2. R1: ticked "DHCP server". The paste did not catch "functions as DHCP server", and there was a warning "No DHCP server for VLAN 10, VLAN 20".
3. R1: ticked "PAT on the ISP interface". The paper says R1 translates VLAN 10 and 20 to its own address on the ISP link. Before the tick, the tool printed the public-block pool.
4. SW1 "Hosts with a static IP": SRV1 192.168.10.5 / 00e0.4c36.0a1d / VLAN 10 / G1/0/12. This is item 1, and the SW1 warning asked for it.
5. SW1 ARP inspection rate = 10 (item 2).
6. SW1 Auto-recover after (s) = 120 (item 2). The paste did not catch "recovers by itself after 120 seconds".

## BAD table rows
- `| DSW1 | VLAN 10 | 192.168.10.1 | 255.255.255.0 | - | - |` -> no interface name found in this line
- `| DSW1 | VLAN 20 | 192.168.20.1 | 255.255.255.0 | - | - |` -> no interface name found in this line

## Warnings (final run)
- [R1] PAT on the ISP interface address is accepted, but the racks' ISP only carries the public block, so it reaches the ISP but not 8.8.8.8. RACK-FACTS lists this as an expected warning for interface PAT, not a bug.

## GAPs
- GAP: there is no DHCP excluded-address range. The paper asks for .1-.10 in each VLAN; the tool excludes only 192.168.10.1, 192.168.10.5 (SRV1) and 192.168.20.1.

## At a glance in builder.txt
- `ip dhcp excluded-address` only covers .1 and .5 in VLAN 10 and .1 in VLAN 20, where the asked range is .1-.10.
- The test step "R1 show ip nat translations => inside addresses shown as 203.149.210.25 to 203.149.210.29" is stale. With interface PAT the inside addresses become 172.17.9.13.
- The ARP ACL is named STATIC-HOSTS. Part 3 says any name is right.
- NAT-INSIDE also permits the R1-DSW1 link 192.168.100.0/30. This was not asked; it is harmless.
- The DAI proof line `show ip arp inspection vlan 10` is printed twice (one per VLAN 10 range).
- Nothing for the defence is on DSW1 or R1. The ip helper-address on DSW1 is base network. That looks right for item 3.
