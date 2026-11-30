# v3-t1-portsec-sticky-fixed-modes — builder notes

Rack label: none (no ISP / Appendix A in the paper). The question text says "Rack 1C", so the paste set Appendix A to 1C by itself (harmless: no ISP device).

## By-hand steps (7)
1. SW1: deleted the range G1/0/1-12 = VLAN 10 that the question paste added from "any port G1/0/1 - 12 on SW1 (VLAN 10)". It overlapped my G1/0/1-8 and G1/0/9-12 ranges and printed a third interface block for the same ports.
2. SW1: unticked MAC flooding on G1/0/13-19. The paste ticked it on every range, but the paper says to leave these as plain VLAN 20 ports.
3. R1: ticked "DHCP server". The paste did not match "R1 ... functions as DHCP server for VLAN 10", and the warning said "No DHCP server for VLAN 10, VLAN 20".
4. VLAN 10 grid: gateway 192.168.10.1 /24, DNS 8.8.8.8, mode DHCP. The PC-A row (DHCP | DHCP | DHCP | 8.8.8.8) put 8.8.8.8 into the VLAN 10 gateway box. That caused the warning "R1 G0/0/1.10: 192.168.10.1 is outside 8.8.8.0/24" and the test step "gateway 8.8.8.8".
5. VLAN 20 grid: mode static. Part 3 says VLAN 20 has no pool, but the SRV1 server row had left VLAN 20 on DHCP.
6. SW1 switch-wide port security: maximum 2, violation shutdown, sticky (item 1).
7. SW1: Auto-recover after (s) = 60. The paste did not match "recovers by itself after 60 seconds" because of the words "by itself".

## BAD table rows
none. Every row came back "ok", but the PC DHCP rows were read wrongly (see step 4).

## Warnings (final run)
none. The first run had 2 warnings, both fixed by steps 3 and 4.

## GAPs
- GAP: port security has one maximum, one violation mode and one sticky tick per switch, not per range. Item 2 (G1/0/9-12: maximum 3, restrict, no sticky) and item 3 (G1/0/20: maximum 1, protect) cannot be set. These ports print maximum 2, shutdown and sticky.
- GAP: there is no box for a static secure MAC address on a port (SRV1 00e0.4c68.01a5 on G1/0/20). The "Hosts with a static IP" list feeds only DAI and IPSG.
- GAP: there is no DHCP excluded-address range. Part 3 decides to exclude .1-.10, but the tool excludes only the gateway, 192.168.10.1.

## At a glance in builder.txt
- G1/0/9-12 and G1/0/20 carry `maximum 2 / violation shutdown / mac-address sticky`, the same as the staff desks. That is wrong for items 2 and 3.
- `ip dhcp excluded-address 192.168.10.1` only. The decided range was .1-.10.
- The proof lines expect "maximum 2, violation shutdown" on G1/0/9 and G1/0/20.
- The config is not saved (`copy run start` is not printed). The paper mentions saving only as the condition for sticky addresses to survive a restart.
