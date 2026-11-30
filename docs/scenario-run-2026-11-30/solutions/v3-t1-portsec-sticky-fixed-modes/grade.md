# Grade: v3-t1-portsec-sticky-fixed-modes

**FAIL** (1 TOOL-BUG, 1 HIGH HAND item). TOOL-BUG 1 | HAND 4 | PAPER 0 | FLUFF 2

Lab text used: `../lab-text` has Labs 1.1-1.7, SPAN, 2.x, 3.x. The ICT1013 labs (4a, 4b, 6a-6d, 7a, 7b, 8a, 10a) are **not available** there and I have no Projects tool, so base-network lines were judged from IOS-XE syntax I am sure of. Lab1.1Notes command boxes are images (blank in the text).

## Findings

1. **HAND, HIGH. Rule 5 placement / rule 2 missing: one port-security setting per switch.** SW1, `interface range GigabitEthernet1/0/9 - 12` and `interface GigabitEthernet1/0/20`: both print `switchport port-security maximum 2`, `violation shutdown`, `mac-address sticky`, a copy of the staff-desk block. The paper wants 9-12 = maximum 3, restrict, no sticky; G1/0/20 = maximum 1, protect. As printed, a meeting-room port shuts and locks in the first two visitors, and the server port shuts instead of dropping silently: items 2 and 3 are both failed (the paper's own Interactions list says "one block pasted on all three ranges fails two of the three requirements"). The tool has no per-range setting and gave no warning. The proof rows for G1/0/9 and G1/0/20 ("maximum 2, violation shutdown") are wrong for the same reason (rule 8, same root).
   Fix by hand (about 8 lines, easy if the student knows Lab 1.1):
   - 9-12: `switchport port-security`, `switchport port-security maximum 3`, `switchport port-security violation restrict`, and no sticky line.
   - G1/0/20: `switchport port-security`, `switchport port-security maximum 1`, `switchport port-security violation protect`, and no sticky line.
2. **HAND, MED. Rule 2 missing: static secure MAC.** SW1 G1/0/20, missing: `switchport port-security mac-address 00e0.4c68.01a5`. The tool has no box for a typed secure MAC (the "Hosts with a static IP" list feeds DAI/IPSG only). One line, but the student must convert 00-E0-4C-68-01-A5 to dotted form.
3. **HAND, LOW. Rule 7 values: excluded range.** R1 prints `ip dhcp excluded-address 192.168.10.1` only. The .1-.10 range is the student's own decision here (not in the question text), so low risk. Type `ip dhcp excluded-address 192.168.10.1 192.168.10.10`.
4. **TOOL-BUG, LOW (caught by a warning). Table reader.** Row `| PC-A | NIC | DHCP | DHCP | DHCP | 8.8.8.8 |` came back "ok" but put 8.8.8.8 (the DNS column) into the VLAN 10 gateway box, because the gateway column says "DHCP". Result before the hand fix: test step "gateway 8.8.8.8" and the warning "192.168.10.1 is outside 8.8.8.0/24". The final builder.txt is right only because the builder retyped the VLAN 10 grid. Fix: when the gateway cell is not an address, leave the gateway empty; never take the DNS column.
5. **HAND, MED. Paste clean-up (5 steps the student must repeat).** The paste added the range G1/0/1-12 on top of the finer 1-8 / 9-12 ranges (a third block for the same ports), ticked MAC flooding on the spare ports G1/0/13-19 (the paper says leave them plain; not warned), missed "functions as DHCP server" (warned), left VLAN 20 on DHCP after the SRV1 row, and missed "recovers by itself after 60 seconds".
6. **FLUFF.** `spanning-tree portfast` on access ranges and `name VLANnn`: RACK-FACTS / the paper's Neutral list. Not counted.
7. **FLUFF.** No `copy running-config startup-config` printed. Item 1 says the sticky addresses must survive "after the configuration is saved": the student should save before the demo.

Correct as printed: R1 router-on-a-stick (parent `no ip address` + `no shutdown`, two dot1Q sub-interfaces), pool and DNS, SW1 trunk set by hand, G1/0/1-8 block, `errdisable recovery cause psecure-violation` + `interval 60`, nothing on G1/0/13-19 and G1/0/24.

## HAND STEPS the student must repeat
- Delete the pasted range G1/0/1-12; untick MAC flooding on G1/0/13-19.
- R1: tick DHCP server. VLAN 10 grid: gateway 192.168.10.1 /24, DNS 8.8.8.8, DHCP. VLAN 20: static.
- SW1 port security: maximum 2, shutdown, sticky. Auto-recover 60 s.
- After pasting: retype the port-security lines on G1/0/9-12 and G1/0/20 (findings 1 and 2), add the excluded range, save the config.
