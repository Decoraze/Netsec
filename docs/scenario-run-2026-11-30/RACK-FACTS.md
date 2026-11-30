# Facts proven on the real rack (1D, 29-30 Nov 2026). Graders: do NOT report these forms as bugs.

Hardware: IOS-XE 17.12 switches (C9200L/C9300L), C8200L routers, ASA 9.20 on FPR-1010. Not Packet Tracer.

- `no ip dhcp snooping information option` on the snooping switch with a relay (DSW1 ip helper-address) and an IOS DHCP server: works (DHCP leases seen). It is one accepted Option 82 fix; the lab's other fix is on the relay. Either is fine unless the paper names where.
- DAI with a static host: `arp access-list <NAME>` / ` permit ip host <PC IP> mac host <PC MAC>` / `ip arp inspection filter <NAME> vlan N`: works.
- `errdisable recovery cause psecure-violation`, `errdisable recovery cause dhcp-rate-limit`, `errdisable recovery interval N`: full shut-and-recover cycle seen.
- Native VLAN 999 (`vlan dot1q tag native` + `switchport trunk native vlan 999` on both ends), unused ports into a dead VLAN + `shutdown`, sticky MAC, `ip arp inspection limit rate 15`, SPAN (`monitor session 1 source/destination interface`), `no ip directed-broadcast`, ingress bogon ACL on the ISP port with the ISP host permitted first: all accepted.
- FW1 ACLs with `eq tacacs`, `eq syslog`: accepted. DHCP relayed from a higher to a lower security level through FW1 needs NO firewall rule.
- ASA: the lab default has `nameif outside` on Ethernet1/1 and `nat (any,outside) dynamic interface`. A second `nameif outside` is refused until E1/1 is cleared (`no nameif`, `no security-level`, `no ip address`). `clear configure nat` removes the default NAT. E1/2-E1/8 are switch ports by default (need `no switchport`).
- `icmp deny any outside` on FW1: FW1's own pings out of outside then fail (by design). nmap from outside: 0 hosts up, only the permitted port open.
- FW1 `set connection embryonic-conn-max 50 per-client-embryonic-max 5` on a class matching the web ACL, `service-policy <P> interface outside`: hping3 SYN flood dropped, page stayed up.
- NAT: pool on the public block (first usable to fifth) + static for the web server (last usable): works to the Internet. PAT on the ISP interface (`ip nat inside source list X interface G0/0/0 overload`) is accepted and reaches the ISP, but NOT the Internet on these racks (the ISP only carries the public block). If a paper asks for interface PAT, the tool prints it with a warning: not a bug.
- No NAT with the public block on the DMZ link: works end to end.
- NTP: edge router `ntp source <inside port>` + `ntp server <Internet IP>` with NO `ntp authenticate` (its upstream has no key) syncs; FW1 `ntp authentication-key 1 md5 K`, `ntp trusted-key 1`, `ntp authenticate`, `ntp server <R2> key 1 source <nameif>` syncs (stratum 3). The ISP link address does not serve NTP.
- With an inbound ACL on the ISP port, `ping <ISP>` from the edge router fails by design. With no NAT, `ping 8.8.8.8` from a private link address fails by design.
- Router-on-a-stick (`interface G0/0/1.10`, `encapsulation dot1Q 10`, IP) with the parent port `no ip address` + `no shutdown`: works.
- OSPF (`router ospf 1`, `network ... area 0`, `passive-interface` on VLAN SVIs): FULL, routes learnt, DHCP relay works without statics.
- L2 EtherChannel LACP (`channel-group 1 mode active|passive` on members; trunk lines, `ip dhcp snooping trust`, `ip arp inspection trust` on `interface Port-channel1`): Po1(SU), both (P), trust accepted on Port-channel1.
- `spanning-tree portfast` on access ranges, `switchport trunk allowed vlan` lists, `no shutdown` everywhere: normal tool output, not scope creep.
- The router port G0/1/1 is the lab management port; never used for the paper.
