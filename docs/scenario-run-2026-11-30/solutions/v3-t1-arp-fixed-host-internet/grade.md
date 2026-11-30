# Grade: v3-t1-arp-fixed-host-internet

**PASS** (no TOOL-BUG, no HIGH HAND). TOOL-BUG 0 | HAND 2 | PAPER 1 | FLUFF 3

Lab text used: `../lab-text` has Labs 1.1-1.7, SPAN, 2.x, 3.x. The ICT1013 labs (4a, 4b, 6a-6d, 7a, 7b, 8a, 10a) are **not available** there and I have no Projects tool, so base-network lines were judged from IOS-XE syntax I am sure of. Lab1.1Notes command boxes are images (blank in the text). Rack 1C / ISP1 checked against Lab1.6Ex Appendix A as quoted in the paper: 172.17.9.13/30, ISP .14. DAI static-host form is in RACK-FACTS.

## Findings

1. **HAND, MED. Rule 2 missing: excluded ranges.** R1 prints `ip dhcp excluded-address 192.168.10.1`, `192.168.10.5`, `192.168.20.1`. The question says .1 to .10 must not be given out in each VLAN. Type `ip dhcp excluded-address 192.168.10.1 192.168.10.10` and `ip dhcp excluded-address 192.168.20.1 192.168.20.10`.
2. **HAND, LOW.** Steps the paste missed: R1 "DHCP server" (warned), "PAT on the ISP interface", SRV1 in "Hosts with a static IP" (warned), ARP rate 10, auto-recover 120, VLAN 20 prefix (the two `DSW1 | VLAN nn` rows were refused).
3. **PAPER, MED.** The paper asks for translation "to its own address on the ISP link" and for the PCs to browse the Internet. RACK-FACTS: interface PAT is accepted and reaches the ISP but not the Internet on these racks. The tool printed what the paper asks and showed the warning. Not a tool fault.
4. **FLUFF (rule 8, test steps).** Section 3 is stale for interface PAT: `show ip nat translations => inside addresses shown as 203.149.210.25 to 203.149.210.29` (should be 172.17.9.13), and `ping 8.8.8.8 ... => !!!!!` on R1/DSW1/PCs contradicts the tool's own PAT warning. Worth fixing so the student does not chase a fault that is by design.
5. **FLUFF.** `permit 192.168.100.0 0.0.0.3` in NAT-INSIDE (the paper's list holds the two VLAN networks only); harmless.
6. **FLUFF.** ACL named STATIC-HOSTS (any name is right), the DAI proof row printed twice, PortFast, VLAN names.

Correct as printed: snooping global + VLAN 10, switch-side Option 82 fix (this paper asks for exactly that), `ip arp inspection vlan 10`, ARP ACL for 192.168.10.5 / 00e0.4c36.0a1d with the filter **without** `static`, both trusts on G1/0/24, `ip arp inspection limit rate 10` on G1/0/1-12 only, `errdisable recovery cause arp-inspection` + `interval 120`, no DHCP rate limit, nothing for the defence on DSW1 or R1; routes in both directions, helpers, NAT inside/outside.

## HAND STEPS the student must repeat
- R1: tick DHCP server and PAT on the ISP interface. VLAN 20: prefix 24.
- SW1: static host SRV1 192.168.10.5 / 00e0.4c36.0a1d / VLAN 10 / G1/0/12; ARP rate 10; auto-recover 120.
- After pasting: finding 1.
