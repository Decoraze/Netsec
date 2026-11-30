# v3-t1-ipsg-binding-arp-static — builder notes

Rack label: none (no ISP / Appendix A). The question's "Rack 1C" set Appendix A by itself (harmless).

The paste ticked these by itself:
- R1 = DHCP server
- IP spoofing and IP + MAC spoofing on every SW1 range
- SW2 / VLAN 30 -> DAI

It also added a wrong range, SW1 G1/0/1-10 = VLAN 20.

## By-hand steps (8)
1. SW1: deleted the range G1/0/1-10 = VLAN 20. The paste read "VLAN 10 (SW1 ports G1/0/1 - 10) and VLAN 20" as one range for VLAN 20. It printed a second block for G1/0/1-10 in VLAN 20, and the test step showed "G1/0/1 = VLAN 20 (PC-A)".
2. SW1 G1/0/1-10: unticked IP + MAC spoofing and kept IP spoofing (item 1: only the IP address is checked). Before this, the range printed port-security and mac-check.
3. SW1 G1/0/11-20: kept IP + MAC spoofing and unticked plain IP spoofing (item 2).
4. VLAN 10 prefix 24 (grid). The warning said "no prefix typed", because the DSW1 VLAN rows came back BAD.
5. VLAN 20 mode = DHCP (grid). The PC-B row set VLAN 20 to static, and the TABLE message itself said to set it back if other PCs use DHCP. The paper says VLAN 20 gets its addresses from R1. Before this, there was no VLAN 20 pool or relay.
6. VLAN 30 mode = static (grid). The paper says VLAN 30 has no DHCP. Before this, R1 printed a VLAN30-POOL and DSW1 Vlan30 had a helper.
7. SW1 "Hosts with a static IP": PC-B 192.168.20.5 / 00e0.4c68.0b22 / VLAN 20 / G1/0/20. Item 2 and the SW1 warning asked for it. It prints `ip source binding`.
8. SW2 "Hosts with a static IP": SRV1 192.168.30.10 / 00e0.4c68.0c33 / VLAN 30 / G1/0/1. Item 3 and the SW2 warning asked for it. It prints the ARP ACL and filter.

## BAD table rows
- `| DSW1 | VLAN 10 | 192.168.10.1 | 255.255.255.0 | - | - |` -> no interface name found in this line
- `| DSW1 | VLAN 20 | 192.168.20.1 | 255.255.255.0 | - | - |` -> no interface name found in this line
- `| DSW1 | VLAN 30 | 192.168.30.1 | 255.255.255.0 | - | - |` -> no interface name found in this line

## Warnings (final run)
none. The first run had 3: the VLAN 10 prefix, PC-B static on IPSG, and SRV1 static on DAI.

## GAPs
- GAP: item 3's "nothing learnt from DHCP is to be used for the check" needs the static-only form of the ARP inspection filter. The tool prints `ip arp inspection filter STATIC-HOSTS vlan 30` without `static`. It also turns on DHCP snooping for VLAN 30, which has no DHCP.
- GAP: there is no setting for Option 82 trust per interface on the relay (`ip dhcp relay information trusted` on DSW1 Vlan10 and Vlan20). The tool instead prints `no ip dhcp snooping information option` on SW1, which the paper forbids ("SW1 must go on adding its own information").
- GAP: there is no "default route on DSW1 pointing to R1" setting. The paper asks for one explicitly, but with no ISP the tool writes no route on DSW1 at all.
- GAP: there is no DHCP excluded-address range. The paper asks for .1-.10 in VLAN 10 and VLAN 20; the tool excludes only .1, and .5 (PC-B) in VLAN 20.

## At a glance in builder.txt
- SW1 has `no ip dhcp snooping information option`, against the paper. DSW1 has no relay-trust lines.
- DSW1 has no `ip route 0.0.0.0 0.0.0.0 172.16.0.1`.
- SW2 has `ip dhcp snooping vlan 30` and `no ip dhcp snooping information option` in a VLAN with no DHCP. The DAI filter has no `static` keyword.
- R1 excluded addresses are .1 (and .5) only.
- The trunks carry all three VLANs to both access switches. This was not asked; it is harmless.
- Item 2 recovery: no errdisable recovery is printed. That is right: the paper wants a manual recovery.
