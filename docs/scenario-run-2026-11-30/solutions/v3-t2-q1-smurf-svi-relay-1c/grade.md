# v3-t2-q1-smurf-svi-relay-1c: grade

**FAIL** (3 TOOL-BUG: 2 MED, 1 LOW; no HIGH item: the network and all three defences work as printed)

Rack 1C values checked against `Lab1.6Ex` Appendix A: 172.17.9.13/30, ISP 172.17.9.14, block 203.149.210.24/29:
correct. Lab 2.4 Notes read (p3-p5; the figures carry the commands and are not in the text layer). Lab 2.1 not
in `../lab-text/`.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 7 values | R2 | `ip access-list extended EDGE-ANTISPOOF` and ` ip access-group EDGE-ANTISPOOF in` | Paper defence 3: "The filter for this has the number 110". The tick always writes the fixed name; there is no name box and no warning. The content and order are exactly the paper's (ISP host 172.17.9.14 first, 0.0.0.0, 127/8, 192.0.2/24, 224.0.0.0 31.255.255.255, the three private ranges, own block 203.149.210.24/29, `permit ip any any`), on G0/0/0 in, no log keyword. Fix by hand: replace the name by `110` in the two lines before pasting | TOOL-BUG | MED |
| 2 | 5 placement | R2 (should be DSW1) | ` no ip directed-broadcast` under `interface GigabitEthernet0/0/1` | The question says "On DSW1" and "Smurf"; the paste ticked the Smurf box on R2 (three times), because only a router has that box (an L3 switch has no `smurf` setting: `cfgDef`, line 390). The line lands on the /30 link port of R2, which is not the gateway of VLAN 10 or VLAN 20; the broadcast addresses 192.168.10.127 and 192.168.20.255 belong to DSW1's Vlan10 and Vlan20. On this paper the cost is small: the paper says nothing needs typing (default state) and lists the negative form as Neutral. On a paper whose examiner wants to see the line on the VLAN gateways, it is on the wrong device. The proof row also prints a literal placeholder: `show ip interface <inside port> | include irected` | TOOL-BUG | MED (LOW on this paper) |
| 3 | 8 check | TEST STEPS | `R2 :: show ip nat translations => inside addresses shown as 203.149.210.25 to 203.149.210.29`; `R2 :: ping 8.8.8.8 source GigabitEthernet0/0/1 => !!!!!`; `DSW1 :: ping 8.8.8.8 => !!!!!`; PCs `ping 8.8.8.8 => Replies` | With "PAT on the ISP interface" ticked there is no pool: the table shows 172.17.9.13. The Internet pings contradict the tool's own warning (interface PAT does not reach 8.8.8.8 on these racks, RACK-FACTS). The test text follows the pool, not the tick | TOOL-BUG | LOW |
| 4 | 2 missing / 7 values | R2 | `ip dhcp excluded-address 192.168.10.126`, `ip dhcp excluded-address 192.168.20.1`; missing: `ip dhcp excluded-address 192.168.10.1 192.168.10.10` and `ip dhcp excluded-address 192.168.20.1 192.168.20.10` | Paper: the first ten addresses of each VLAN are reserved (check 6.2: lease from .11). Only used addresses are excluded; no setting. Two lines by hand | HAND | MED |
| 5 | (hand work) | DSW1 | `ip access-list extended 102` (3 lines) and `ip access-group 102 in` on Vlan10 | Typed in the Custom ACLs panel (an L3 switch has no anti-spoof tick). Content correct: DHCP request line first, own subnet 192.168.10.0 0.0.0.127, `deny ip any any log`; only on Vlan10. Three lines, easy; the DHCP line is the student's own knowledge | HAND | LOW |
| 6 | (steps) | builder | BAD SVI rows; grid VLAN 10 = 192.168.10.126/25 and VLAN 20 = 192.168.20.1/24 with DNS 8.8.8.8; ticks DHCP server, PAT on the ISP interface, Spoofed sources from the Internet | Grid typing and three ticks; the paste found none of the three | HAND | LOW |
| 7 | 8 check (paper) | paper part 6.4, 8.4, 8.6 | "PC-A and PC-B each ping 8.8.8.8 and open a web site" with users sharing the address of G0/0/0 | RACK-FACTS: interface PAT reaches the ISP but not the Internet on these racks. The tool prints what the paper asks and warns: not a bug. The paper's own checks cannot pass on the rack | PAPER | MED |
| 8 | 6 scope | R2 | ` permit 192.168.0.0 0.0.0.3` in `NAT-INSIDE` | Paper lists the transit network in the translation list as not asked. Harmless (it lets DSW1 and R2's inside port be translated for the tool's own ping tests) | FLUFF | LOW |

Checked and fine: /25 pool with gateway .126, DNS 8.8.8.8 in both pools, helpers towards 192.168.0.1, DSW1
default route, R2 routes to both VLANs, PAT list holds both VLAN networks, list on G0/0/0 in keeps R2's ping to
the ISP (host line first) and returning traffic (`permit ip any any`).

## Is the hand work realistic in exam time?

Yes. Three ACL lines, two exclusion lines, and a find-and-replace of the filter name.

## HAND STEPS the student must repeat

- Grid: VLAN 10 gateway 192.168.10.126/25, VLAN 20 gateway 192.168.20.1/24, DNS 8.8.8.8 on both.
- R2: tick "DHCP server for the PC VLANs", "PAT on the ISP interface address", "Spoofed source addresses
  arriving from the Internet".
- DSW1: Custom ACL `102`, extended, Vlan10 in, three rules as in builder.txt.
- In the pasted text for R2: `EDGE-ANTISPOOF` becomes `110` (two places).
- R2: add `ip dhcp excluded-address 192.168.10.1 192.168.10.10` and `ip dhcp excluded-address 192.168.20.1
  192.168.20.10`.
- If the examiner wants the amplifier defence shown: `no ip directed-broadcast` under `interface Vlan10` and
  `interface Vlan20` on DSW1, and `show ip interface vlan 10 | include irected`.
