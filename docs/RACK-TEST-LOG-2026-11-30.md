# Rack test log, Mon 30 Nov 2026 (rack 1D, tool = ict2217-topology-config-builder.html)

Three timed runs from an empty canvas, then a mop-up of features not yet run on hardware. Tags: SEEN = in output Aurelius pasted; REPORTED = he said so.

## Runs
| Run | Paper | Time | Result |
|---|---|---|---|
| 1 | Practice Paper D (this year's layout: PC-C DHCP server behind FW1, triangle SW1-SW2-DSW1, DAI on SW1, IP+MAC spoofing on SW2, FW1+R1+web, TACACS+ console) | 09:47-11:15, about 90 min (about 65 without setup problems) | All tests REPORTED passing. FW1 accepted `eq tacacs`. |
| 2 | Set 1 (R1 DHCP server behind FW1, SW1 starvation + ARP poisoning; R2 ISP1 NAT, web server, ping sweep / port scan) | 13:00-14:27, about 75 min net | All passing, SEEN. DHCP from a router through FW1 (inside 100 to level 50) needs no firewall rule. |
| 3 | Set 4 (R1 two pools, SW2 starvation + MAC flooding + 60 s recovery; R2 ISP2 without NAT, SYN flood, spoofing out) | 15:20-16:55 | Q1 SEEN passing. Q2 fully proven once Set 1's leftover EDGE-IN was gone: R2 pings ISP2 5/5 (SEEN), PC-C 129.126.142.38 pings 8.8.8.8 with no NAT (SEEN), web page opens from a phone on campus Wi-Fi (REPORTED). |

## Mop-up (tool's exact lines, pasted on spare ports)
| Feature | Result |
|---|---|
| Trunk native VLAN 999 (`switchport trunk native vlan 999`, allowed list) | accepted (SEEN) |
| Unused port into VLAN 100 + `shutdown` | accepted, `disabled 100` (SEEN) |
| Sticky MAC (`switchport port-security mac-address sticky`) | accepted (SEEN) |
| DAI rate limit (`ip arp inspection limit rate 15`) | accepted, 15 pps (SEEN) |
| SPAN (`monitor session 1 source/destination interface`) | accepted, `show monitor session 1` (SEEN) |
| Smurf (`no ip directed-broadcast`) | accepted (SEEN) |
| EDGE-ANTISPOOF (bogon list in on the ISP port, ISP host permitted first) | accepted, ISP ping still works (SEEN) |
| FW1 ACL `eq syslog` | accepted (SEEN) |
| DAI with a static host (`arp access-list` + `ip arp inspection filter`) | works (Run 1) |
| `errdisable recovery cause psecure-violation` / `dhcp-rate-limit`, `interval 60` | both Enabled; full cycle SEEN on SW2 G1/0/5: second MAC (laptop + its bridged VM) at 09:07:00 UTC, `err-disabled psecure-violation`, `%PM-4-ERR_RECOVER` at 09:07:59, port `connected` again |
| NTP against the ISP link address 172.17.9.18 | ISP does not serve NTP (reach 0, stratum 16) |
| NTP against an Internet server: `ntp source GigabitEthernet0/0/1` + `ntp server 216.239.35.0`, through NAT, no `ntp authenticate` | synced: `*~216.239.35.0 .GOOG. st 1` (SEEN). The tool's form for an edge router is proven. |
| PAT on the ISP interface (`ip nat inside source list NAT-INSIDE interface GigabitEthernet0/0/0 overload`) | accepted; ping to the ISP from the inside port 5/5; table shows 10.4.4.1 as 172.17.9.17 (SEEN) |
| NTP with authentication, FW1 from R2 (`ntp authentication-key 1 md5`, `ntp trusted-key 1`, `ntp authenticate`, `ntp server 10.4.4.1 key 1 source outside`) | all four lines accepted; `Clock is synchronized, stratum 3, reference is 10.4.4.1` at 17:20 (SEEN). The `*` on the association line lags: the ASA first steps its clock (2.58 s here) and restarts counting. |
| PAT on the ISP interface: Internet reach | none. R2 lost NTP (reach 0) while on interface PAT and synced again within a minute of going back to the public pool: the ISP carries only the public block to the Internet. |
| ASA `nameif outside` on a second port | refused: `ERROR: Name "outside" has been assigned to interface Ethernet1/1` (SEEN). After `interface Ethernet1/1` / `no nameif` / `no security-level` / `no ip address`, `nameif outside` on Ethernet1/8 is accepted (SEEN). The tool now writes that block when outside is not on E1/1. Set 1 (outside on E1/8) only worked because FW1's block was pasted more than once. |
Not run: RADIUS, ASA scan shun, routed link between two L3 switches.

## Mistakes at the rack (useful for Wednesday)
- Static host for DAI typed as the gateway (10.1.2.30) instead of the PC (10.1.2.10): SW1 dropped every ARP from PC-A.
- A gateway box left empty: the tool chose 192.168.40.25 where the paper said .254.
- FW1's block pasted into R2's console (R2 became hostname FW1, ASA lines rejected). Check the device before pasting.
- SW1 lost the lines for ports 2-24 in a paste: PC-A's port stayed in VLAN 1. Check the Vlan column of `show interfaces status | include connected`.
- R2 not reloaded between Set 1 and Set 4: Set 1's EDGE-IN stayed on G0/0/0 and dropped every reply on ISP2. It looked like a faulty ISP2 port (ping to the ISP failed, ARP worked). It was not: with the old list gone, `ping 172.17.10.18` is 5/5. Pasting a new block never removes old lines; reload every device before a new paper.
- A link that is up/up but silent (FW1 E1/2 to a Kali PC): unplug and replug.
- Kali live USB "Input/output error" on dnsmasq / apache2: the USB stick, not the config.
- With EDGE-IN on the ISP port, `ping <ISP>` from the edge router fails by design. With no NAT, `ping 8.8.8.8` from the router's or firewall's private link address fails by design: test from the PC with the public address.

## Tool changes today (all pushed to Decoraze/Netsec main)
- PC setup card: Wi-Fi off first (Kali and Windows), `ping` to the gateway, full `sudo dnsmasq` line for a DHCP-server PC.
- Checks: warning when a DAI / IPSG static host IP is a VLAN gateway; warning when a router is cabled on G0/1/1; past Q2 preset on G0/0/1.
- Addressing grid: attacker cabled to the ISP shows "Outside the rack", not red.
- NAT: an inside subnet already on public addresses stays out of NAT-INSIDE and the pool; a web server on another question's devices no longer leaks into the edge NAT or firewall lists.
- Test steps: ISP ping expected to fail with EDGE-IN; no-NAT papers test from the public-addressed PC, no NAT-translation row, ISP2 wording; step 1 names the VLAN each PC port must show.
- Table box: "Suitable Mask", "Suitable IP / Mask", "Last usable IP of the public block", PC row gateway into its VLAN, switch range rows set the gateway and keep the VLAN on DHCP.
- Hints: replug a silent link; live-USB read errors; static host = the PC's own IP.
- Firewall: clears the lab default `nameif outside` on Ethernet1/1 when the paper puts outside on another port (found by Jin Yong's PY8 check, proven on FW1).
- No NAT: warning when the web server is private; Assume gives the web server's link the public block (firewall first usable, server last usable); browse address in the tests is the server's own public address.
- Proof table: for each ticked defence, the Kali attack, the Wireshark filter and what the device then shows; rows for auto-recovery, NTP, SPAN, double tagging, unused ports, ARP rate limit, smurf, spoofed sources from the Internet.
- Checks: PAT on the ISP interface warns that it does not reach the Internet on these racks.

## Reviews
- Other session's PY1-PY10 report (rack 1C rules): real faults fixed (see NAT, test steps, table box above). "No ping 8.8.8.8 on R2/FW1" is that rack's rule, not a fault on 1D.
- Friend's ICT2217_Practical_Guide.html: agrees on Appendix A and switch defences. Wrong for the lab: ASA `write erase`; one `ip domain-name`; NetFlow `collect counter` without `long` on switches; G0/1/1 used for the firewall link and for a VRF.
- Friend's rack guide v3 (1C): agrees on command forms. No HSRP tracking lines; ping sweep on FW1 answered with "no extra commands"; NTP untested there.
- Independent review of Runs 1 and 2: no config faults; warned about hand-typed addresses.

## Evening (18:15-19:30), run sheet blocks and new features
| Test | Result |
|---|---|
| Block 1 (router-on-a-stick R1 with two VLANs, SW1 snooping + DAI, FW1 + R2 + web server PC-C, NTP) | all SEEN: DHCP in both VLANs through the trunk, DAI Active, PC-C page from outside, FW1 `Clock is synchronized` from R2 |
| Block 1c join (R1 G0/0/0 - FW1 E1/2, "only the new lines") | SEEN: only new lines pasted, firewall names unchanged, Internet from the VLANs |
| Renaming the port that holds `outside` (`nameif r1` on E1/1) frees the name for another port | SEEN |
| DHCP starvation (scapy) on SW1 | `err-disabled dhcp-rate-limit`, recovered after the interval (SEEN) |
| arpspoof on SW1 | `%SW_DAI-4-DHCP_SNOOPING_DENY`, 40 dropped (SEEN) |
| nmap sweep / scan from outside against FW1 | 0 hosts up; only 80/tcp open (SEEN) |
| hping3 SYN flood against the web server | `current conns 5, drop 12836`, page stayed up (SEEN) |
| OSPF (tool's new tick): R1 G0/1/0 - DSW1 G1/0/24, DSW1 - SW2 | `FULL/DR` both sides, `O 192.168.30.0/24`, `O 192.168.40.0/24`, DHCP relay with no static routes (SEEN) |
| L2 EtherChannel (tool's new feature): DSW1 G1/0/1-2 passive, SW2 G1/0/23-24 active | `Po1(SU)` LACP, both ports `(P)` on both switches; SW2 `Port-channel1` trusted for snooping; OSPF FULL through it; PC-B DHCP (SEEN) |
Mistakes: EtherChannel first tried on SW2 still holding Set 4's port security (a secured port will not bundle): reload both switches first.

## Scenario run (22:00)
46 practice scenarios were driven through the tool by agents and graded by other agents; see `docs/scenario-run-2026-11-30/FIXES.md`. Fixes are in the paste and table readers, warnings and test text; no rack-proven command form changed.
