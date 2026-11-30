# t1-dtp-dbltag notes (builder run)

Rack: none (session null).

## By-hand steps (3)
1. Options: OSPF ticked (part 1 asks for OSPF area 0; the paste does not detect it).
2. SW1 native VLAN box = 999 (given; the builder default is also 999).
3. SW1 "Shut unused ports" ticked, unused VLAN = 99 (part 1: shut unused ports, place them in VLAN 99).

The paste ticked switch spoofing on both SW1 ranges and double tagging on SW1. DSW1 G1/0/13 was filled as 10.30.0.2/30.

## BAD table rows (2)
- `| VLAN 30 | 192.168.30.1 | /24` and `| VLAN 40 | 192.168.40.1 | /24` -> "no interface name found in this line".
  Nothing typed by hand: the PC-A / PC-B rows had already set the same gateways and prefixes (DSW1 Vlan30/Vlan40 carry them).

## Warnings
none

## Gaps
- GAP: DHCP exclusions: only the gateway .1 is excluded; "the first 20 addresses of each VLAN are reserved" has no setting.

## At a glance
- Trunk allowed list is 30,40,999 on both ends: VLAN 99 is kept off the trunk as asked.
- Unused ports G1/0/17-23 go to VLAN 99 and shut; native 999 and `vlan dot1q tag native` on both switches.
- Nothing else looks plainly wrong.
