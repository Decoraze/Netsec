# v3-t3-ntp-peers-hsrp: builder notes

Rack: `null` (no ISP). Devices 4 configured (R1, DSW1, DSW2, SW1) + PC-A, PC-B.

## By-hand steps (10 BY HAND lines: 6 `s.hand` + 1 `s.address` + 3 `s.vlan`; the first hand step also re-applies the table)
- DSW2: removed the ranges G1/0/1-10 and G1/0/11-20 that the question paste put there, then pressed Apply on the table again. On the first Apply, the row `DSW2 | G1/0/1 | Suitable IP | /30` was read as a VLAN 10 port and R1 warned "10.0.2.1 is outside 192.168.10.0/24".
- Grid VLAN 10, 20, 99: typed the shared gateways .1/24 decided in part 3 (all VLAN rows BAD).
- SW1: Management VLAN 99, 192.168.99.11/24. Grid VLAN 99 set to Static.
- Grid SW1 Vlan99 = 192.168.99.11/24, typed after the warning "SW1 Vlan99 has no IP address yet".
- Names and secrets: NTP key text NTP-pa55w0rd.
- R1 NTP: master at stratum 4, authentication unticked (part 3: authentication on SW1 only).
- DSW1 and DSW2 NTP: client, server on auto (R1's link address), authentication kept on so they hold the key (part 3).
- SW1 NTP: client of 192.168.99.2 (there is only one server box), authentication on.
- HSRP redundancy was detected by itself (groups 10 and 20, DSW1 priority 110 and STP root).

## BAD table rows
- All seven `DSW1/DSW2/SW1 | VLAN n | ...` rows give "no interface name found in this line" (on both Applies).

## Warnings (final run)
- none

## GAPs
- GAP: no `clock timezone SGT 8` on R1.
- GAP: no `ntp peer` between DSW1 (192.168.99.3) and DSW2 (192.168.99.2).
- GAP: no `ntp logging` on DSW1 and DSW2.
- GAP: the NTP key number is fixed at 1; the paper asks for key 7.
- GAP: only one NTP server per client. SW1's second server 192.168.99.3 is missing.
- GAP: "hold the key and trust it" without `ntp authenticate` is not possible. Ticking Authenticated on DSW1/DSW2 also writes `ntp authenticate` and `ntp server <R1> key 1`.
- GAP (small): no pool exclusion range. Part 3 decided .1 to .10; the tool excludes .1 to .3.

## At a glance
- BROKEN: VLAN 99 has no SVI on DSW1 or DSW2: no 192.168.99.2 or .3 and no HSRP group 99 with .1. SW1 has no `ip default-gateway 192.168.99.1`. This is the same management-VLAN bug as in v3-t3-aaa-named-lists-sw. SW1's NTP server 192.168.99.2 does not exist, so SW1 can never sync. The final run shows 0 warnings.
- DSW1 and DSW2 use `ntp authenticate` with `ntp server ... key 1`, but R1 (auth unticked per part 3) has no key. They will not sync, and the tool does not warn. With R1's tick left on (the default), the chain would sync, but R1 would then hold a key the paper does not give it.
- DSW1 and DSW2 each get two static routes to the other R1 link (one through the peer's VLAN 10 address, one through R1). Part 3 says "DSW1, DSW2: none". They are extra, not asked.
- The question paste again put SW1's ranges on a distribution switch (DSW2 this time).
