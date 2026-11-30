# v3-mix2-q3: builder notes

Run: `node solutions/v3-mix2-q3/driver.js`. One canvas: the Q1 steps (as in v3-mix2-q1), then the Q2 steps (as in v3-mix2-q2), then `s.baseline()`, then Q3. 5 device blocks, 3 warnings. Rack: `session(..., '1C', 2)`. The Q1 and Q2 device blocks before Q3 match the standalone runs; checked by diff.

## By-hand steps (14 in total: Q1 5, Q2 7, Q3 2)
- Q1 and Q2 parts: the same steps, for the same reasons, as in v3-mix2-q1/notes.md and v3-mix2-q2/notes.md.
- Q3 part:
  1. R2: unticked "No NAT" and ticked "PAT on the ISP interface address" (requirement 1: translate to the address of R2 G0/0/0).
  2. DSW1: added ACL VLAN40-NO-WEB (extended) with `deny tcp 192.168.40.128/25 129.126.142.30 eq 80` and `permit ip any any`, applied on Vlan40, inbound (requirement 2; part 3 names DSW1, the VLAN 40 interface, inbound). It was typed in the page's ACL editor, not the free-text box.

The Q3 paste ticked nothing new: "Rack 1C" (ISP2 kept), PC-C web and R2 SSH were already set.

## BAD table rows
- Q1 part: the DSW1 VLAN 30 / VLAN 40 rows. Q2 part: the R2 G0/0/0, FW1 E1/2 and PC-C rows. Same as the standalone runs.
- Q3 part: none.

## Warnings
- "More than one device is ticked as DHCP server. R1 is used." (from Q1)
- "R2: inside addresses are in the public block (FW1 129.126.142.25, PC-C 129.126.142.30). Those subnets are left out of NAT-INSIDE ..." This is wanted here: PC-C is not translated.
- "R2: PAT on the ISP interface address is accepted, but on the SSNL racks the ISP only carries the public block ..." The paper asks for interface PAT (RACK-FACTS: expected warning).

## Gaps
- GAP: "R1 and DSW1 each use a static default route towards the firewall" (part 3: DSW1 towards 172.16.0.1). With OSPF ticked, the tool writes no static default on DSW1. Instead R1 gets `default-information originate` (not asked), and DSW1 learns the default through OSPF. R1 does get `ip route 0.0.0.0 0.0.0.0 172.16.1.1`.
- Carried from Q1: one DHCP server (R1 serves VLAN 30 too), no "first 10 usable" exclusions, VLAN names STAFF/LAB.

## At a glance
- R1 adds `network 172.16.1.0 0.0.0.3 area 0` with `passive-interface G0/0/0`. There is no adjacency with FW1, but the FW1 link network is now announced in OSPF ("OSPF stays between R1 and DSW1 only").
- NAT-INSIDE also permits the link networks 172.16.0.0/30, 10.2.0.0/30 and 172.16.1.0/30. Part 3 says VLAN 30 and VLAN 40, "nothing else".
- The TEST STEPS line "R2 :: show ip nat translations => inside addresses shown as 129.126.142.25 to 129.126.142.29; the web server always as 129.126.142.30" is wrong for this paper. It is interface PAT (172.17.10.13), and PC-C is not translated.
- FW1 gets E1/8 inside/100, the Vlan1 clear, and routes to 172.16.0.0/30, VLAN 30 and VLAN 40 via 172.16.1.2. No dmz-to-inside permit is written, so requirement 3 holds by the ASA default.
- The DSW1 ACL leaves PC-A's access to PC-C open, and the SSH MGMT-ONLY on R2 is unchanged (requirement 4).
