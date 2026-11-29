# Rack test log, Sun 29 Nov 2026 (rack 1D, tool = ict2217-topology-config-builder.html)

Running log of what the real devices did with the tool's output. Tags: SEEN = in output Aurelius pasted; REPORTED = he said so; TO CHECK = not tested yet.

## Setup
- Arrived about 10:15. Two USB console cables, two Tera Term windows (paste delay 100 ms per line).
- PC plan: Kali VM (bridged to the laptop's one network port) = PC-B and web server; a second laptop = PC-A.

## Starting config of the lab devices (SEEN, `show running-config`)
- Switches SW1, SW2: IOS-XE **17.12**, C9200L-24T-4G, hostnames `RACK-1D-SW1` etc.
- **Not blank.** EEM applet `RESTORE_BASIC_CONFIG_ON_BOOT` runs 60 s after boot: `configure replace flash:default-config.txt force`, then `write memory`. Every reboot puts the lab's basic config back. Wait for "Config Replace is Done" before pasting after a boot. A powered-off device loses our config. **Never `write erase`**: it would delete the startup config that holds this applet.
- Basic config already has: `service password-encryption`, `ip domain name SSNL`, `spanning-tree mode rapid-pvst`, enable secret, two local lab users, vty `login local` + `transport input ssh`, `no aaa new-model`, console line with no login (exec timeout 10 min).
- **Lab management network 172.20.10.0/23, gateway 172.20.11.254**, on: switches `GigabitEthernet0/0` in `Mgmt-vrf` (SW1 .33, SW2 .34, route named `DO_NOT_DELETE_THIS_ROUTE`); routers **`GigabitEthernet0/1/1`** (R2 .30); firewall `Management1/1` (FW1 .28, `route management`). CDP on SW1 Gi0/0 sees the routers of many other racks, so it is one shared lab network.
- FW1: ASA 9.20(2)2 on FPR-1010. Starts with Vlan1 `nameif inside` 192.168.1.1/24, E1/1 `nameif outside` + `ip address dhcp setroute`, E1/2-8 switchports, `object network obj_any` + `nat (any,outside) dynamic interface`, dhcpd on inside, ssh on management, `aaa authentication ssh console LOCAL`, an enable password. No anonymous-reporting question at `configure terminal`.
- Rack panel: **ID009 = ISP1** (172.17.9.16/30, ISP .18; Lab 1.6 Appendix A: first left-most ID port). **ID010 = ISP2** (other link, 172.17.10.16/30 in the project notes).

## Results
| Time | Test | Result |
|---|---|---|
| 10:30-10:50 | Past Q1 pasted on SW2, SW1, DSW1, DSW2, R1 (tool output, real-rack mode) | SEEN: **zero rejected lines** on all five. Only Cisco's own warnings (STP mode, portfast). |
| 10:50 | PC-A DHCP on SW1 G1/0/2 (VLAN 10) | REPORTED works (192.168.10.5) |
| 10:55 | PC-A ping 192.168.30.81 failed | Cause: **Wi-Fi on** at the PC (ping left through Wi-Fi). Off: works. Not a tool fault. |
| 11:00 | PC-A on G1/0/13 (VLAN 20, DAI) | SEEN binding 192.168.20.4 |
| 11:03 | DSW1 cables pulled: PC got no address | Cause: SW1 G1/0/24 `notconnect` (cable from DSW2 G1/0/24 was in the wrong place). SEEN on DSW2: Active for groups 1, 10, 20; `ping 192.168.30.81` ok. |
| 11:06 | DSW1 down, after fixing the cable | REPORTED DHCP works. Uplink HSRP (routed ports, group 1, virtual .86) works on real kit. |
| 11:15 | DSW2 down | REPORTED works |
| 11:27 | FW1 and R2 starting configs read | Tool's FW1 lines do not clash. R2 G0/1/1 is the lab management port: firewall link moved to **R2 G0/0/1**. |
| 11:38 | Past Q2 pasted on FW1 and R2 | REPORTED/SEEN working: FW1 `ping 192.168.40.102` ok; R2 `ping 172.17.9.18` ok after moving the ISP cable from ID010 to ID009. |
| 11:40 | Internet through NAT | SEEN: R2 `ping 8.8.8.8 source GigabitEthernet0/0/1` 5/5; FW1 `ping 8.8.8.8` 5/5; `show ip nat translations` shows 192.168.40.x as 203.149.210.33 and the static line .38 = 192.168.50.202. A plain `ping 8.8.8.8` on R2 fails (source 172.17.9.17 is not translated): expected. |

## Afternoon results (all pasted from tool output unless noted)
| Time | Test | Result |
|---|---|---|
| 11:54-12:02 | Past Q3 join via "To update" on SW2, DSW1, DSW2, R1, FW1, R2 | Zero rejected lines. FW1 renamed its built-in `inside` (Vlan1 `no nameif`, E1/2 `nameif inside`) fine. PC-A to Internet works once the SW2-FW1 cable was actually plugged in. |
| 12:06-12:10 | Cable-pull tracking (`track 1 interface ... line-protocol`, `standby N track 1 decrement 20`) | Pull SW1 G1/0/1 and pull DSW1 G1/0/13: pings recover; DSW2 Active for 10, 20 and group 1. The Packet Tracer failure was Packet Tracer. |
| 12:30-12:45 | Topic 3 on R1, SW1, FW1 | Accepted: AAA, TACACS+ server, authz/acct, login block, privilege 5, parser view + superview, syslog, NTP auth, NetFlow on a router port and a switch port. Rejected and fixed in the tool: `ip domain-name` (17.12 wants `ip domain name`); switch `collect counter bytes/packets` (needs `long`); FW `username ... password Cisco123` (no 3 sequential/repeated chars: Cisco135 accepted); FW `ssh version 2` ("cannot be changed", dropped); FW `crypto key generate rsa` asks to replace the existing key (now typed by hand, answer no); FW `aaa authentication ssh console TACGRP LOCAL` needs `no aaa authentication ssh console LOCAL` first (now written). |
| 14:05 | IP + MAC spoofing (`switchport port-security` + `ip verify source mac-check`) on SW1 VLAN 10 | `ip-mac active` with the lease; Kali on G1/0/3 with static 192.168.10.50: 0/3 replies; back on DHCP: replies. |
| 14:21 | DHCP from a server behind FW1 (dnsmasq on the Kali VM 192.168.50.202, helper on DSW SVIs) | PC-A leased and reached 8.8.8.8. No FW rule needed (inside 100 to dmz 50). |
| 14:37 | Ping sweep / port scan version: R2 EDGE-IN + `no ip unreachables`, FW1 `icmp deny any outside` | From campus Wi-Fi: ping .38 fails (deny counter ~1k), web .38 200 OK; PC-A Internet still works. |
| 14:41 | Switch defences on spare SW2 ports (by hand, tool per-port lines): DTP nonegotiate, BPDU guard, root guard, port security max 3 shutdown, storm control, `vlan dot1q tag native` | All accepted on 17.12. |
| 14:45 | Topic 3 re-check on DSW1 (`ip domain name`, `collect counter ... long`); custom ACL on FW1 (permit/deny behaved as written, removed after) and R1 (accepted) | All pass. |

Tool bug found 14:38 and fixed: adding a PC range on a transit switch (SW2 between R1 and the DSWs) re-classified the whole segment and rewrote DSW uplinks, R1 and FW1 routes. Fixed in engine1 (transit rule), test `sw2bug.js`.

| 14:47 | SYN flood limits on FW1 (`embryonic-conn-max 50 per-client-embryonic-max 5` added to WEB-CLASS) | `show service-policy` lists all four limits together. |
| 14:51 | Senior's-layout risk: DSW1–DSW2 cable unplugged, then SW1–DSW1 pulled | Confirmed: DSW1 Vlan10/20 `Init` but still Active for uplink group 1 (.86), PC-A loses Internet. Fix typed on DSW1: `track 2 interface Vlan10 line-protocol`, `track 3 interface Vlan20 line-protocol`, `standby 1 track 2 decrement 20`, `standby 1 track 3 decrement 20` on Gi1/0/13 → priority 70, DSW2 Active, ping recovers. Now written by the tool with "Cable-pull tracking". |

## Mistakes made at the rack (useful for Wednesday)
- Wi-Fi left on at a test PC.
- One cable end in the wrong port (found with `show interfaces status` and `show cdp neighbors`).
- Typed the public block 203.149.210.32/29 as R2's ISP-link address (the tool warned in Checks). Correct: leave the box empty for "Refer Appendix A" = 172.17.9.17/30.
- Web server role and the defences not ticked at first.
- Ticked both spoofing boxes on R2; the question needs only ANTI-SPOOF. `EDGE-ANTISPOOF` denies 172.16.0.0/12, which includes the campus network 172.18.0.0/16.
- ISP cable in ID010 instead of ID009.

## Tool changes made today
- 10:15 PC and server setup card (Kali and Windows lines per host; `sudo systemctl start apache2` for a web server, Lab 2.6 step 1.6).
- 10:30 first / last usable shortcut in address boxes and the table box.
- 12:00 "Test steps, in this order" in Verify + demo (cables, links, Internet through NAT, PCs, one L3 switch down with the exact cables); hints for Wi-Fi, lab restore-on-boot, router G0/1/1; reset section no longer says `write erase` in real-rack mode.

## Still to check
- PC-B as Kali VM web server: ping, Internet, page from campus Wi-Fi at http://203.149.210.38; Slowloris limits.
- Past Q3 join with "To update"; uplink pull with tracking.
- This year's layout: DAI, `ip verify source mac-check` + port security, DHCP through the firewall, TACACS+ console.
- Topic 3: `show crypto key mypubkey rsa` first (existing keys make `crypto key generate rsa` ask a yes/no question that would swallow pasted lines); the SSH block's `ip domain-name` replaces the lab's `SSNL`; servers probably live on the 172.20.10.0/23 management network (needs the `vrf Mgmt-vrf` forms on switches).
- Tool bug to trace: R1 got `ip dhcp excluded-address 192.168.50.202` while PC-B was a static PC without the web role (harmless line, no pool for that subnet).
- Leave the "switch management port" option unticked unless the paper asks: it would replace the lab's Gi0/0 address.
