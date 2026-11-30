# a-q1: builder notes

Paper layout: old format. Driver built from "## Question" (The paper + Decided by the student + Cables) only,
stopping at "## Asked". Pasted into the question box: "Rack 7E" through "When ready, inform the examiner for demo."
(the "Demo (from the guide's check table)" and "Not confirmed" lines are the scenario author's notes, not the paper).

Rack: `session(..., null)` (no ISP / Appendix A); the pasted "Rack 7E" set the rack label by itself.
Devices: 5 configured (R1, SW2, DSW1, DSW2, SW1) + PC-A.

## By-hand steps (3)
- DSW2: deleted the two port ranges the question paste added there. The detect log said
  "DSW2: ports G1/0/2-11 = VLAN 10 | DSW2: ports G1/0/13-23 = VLAN 20": it tied "any port G1/0/2 - 11 (VLAN 10)"
  to the last switch named before it ("DSW1 or DSW2"), not to "access switch SW1" named after it. Left in place,
  DSW2 G1/0/13 (the transit link) became an access port in VLAN 20 and VLAN 20's SVIs landed in 192.168.30.80/29.
- VLAN 10 grid: gw 192.168.10.1 /24, DNS 8.8.8.8, DHCP. The PC-A row's gateway cell holds two gateways
  ("192.168.10.1 in VLAN 10, 192.168.20.1 in VLAN 20"), so the parser took 192.168.20.1 as VLAN 10's DNS.
- VLAN 20 grid: gw 192.168.20.1 /24, DNS 8.8.8.8, DHCP (the table row gave VLAN 20 nothing).

## BAD table rows
none (both rows "ok", but the PC-A row was read wrongly: see above)

## Question detect
Ticked: Rack 7E; DSW2 ranges (wrong, removed by hand); SW1 ranges (already set); R1 = DHCP server;
SW1 / VLAN 10 -> DHCP starvation; SW1 / VLAN 20 -> ARP poisoning (DAI). Hint: redundancy auto-detected.

## Warnings
none

## Gaps
- GAP: shared (HSRP) address on the transit segment. Decided: 192.168.30.85, group 30, DSW1 active. The tool
  always uses the last usable address (192.168.30.86) and group 1; only on/off/auto exists (`st.opts.seg`).
  192.168.30.84 does stay free as decided.
- GAP: DHCP excluded range .1 to .10 per VLAN (decided). The tool excludes only the used .1-.3; no field for it.
- (VLAN names: the paper gives none here, so no gap.)

## Glance
- R1 routes point to 192.168.30.86 (the tool's segment virtual), not the decided .85.
- R1 excluded-address 192.168.10.1-.3 / 192.168.20.1-.3 instead of .1-.10.
- SW2 gets a block (hostname, G1/0/1,12-13 access VLAN 1, no shutdown) though "Decided" says factory defaults,
  no commands. Harmless.
- SW1 snoops VLAN 10 and 20 (VLAN 20 snooping feeds DAI's binding table); rate limit 10 only on G1/0/2-11.
