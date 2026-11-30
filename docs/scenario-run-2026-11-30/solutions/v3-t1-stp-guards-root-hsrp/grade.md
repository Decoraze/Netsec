# Grade: v3-t1-stp-guards-root-hsrp

**PASS by the brief's rule** (no TOOL-BUG, no HIGH HAND), but **not exam-ready as printed**: four MED hand edits. TOOL-BUG 0 | HAND 6 | PAPER 1 | FLUFF 2

Lab text used: `../lab-text` has Labs 1.1-1.7, SPAN, 2.x, 3.x. The ICT1013 labs (4a, 4b, 6a-6d, 7a, 7b, 8a, 10a) are **not available** there and I have no Projects tool, so base-network lines were judged from IOS-XE syntax I am sure of. Lab1.1Notes command boxes are images (blank in the text). Lab1.4Notes confirms `spanning-tree bpduguard enable`, `spanning-tree portfast`, `spanning-tree portfast bpduguard default`, `spanning-tree guard root`; `errdisable recovery cause bpduguard` is in lab-errata.

## Findings

1. **HAND, MED. Rule 7 values / rule 2 missing: root bridge.** DSW1 prints `spanning-tree vlan 10,20 root primary`; DSW2 `spanning-tree vlan 10,20 root secondary`. The question says "root bridge of VLAN 1, VLAN 10 and VLAN 20 with bridge priority 4096": `root primary` gives 24576, and VLAN 1 is missing on both. The tool has no priority number and no way to add VLAN 1. Type on DSW1 `spanning-tree vlan 1,10,20 priority 4096`, on DSW2 `spanning-tree vlan 1,10,20 root secondary`. Easy, two lines. (The tool's trunks allow only 10,20; the paper's check 8.3 expects root guard to act for VLAN 1 on the uplinks, so the examiner may also look for VLAN 1 on the trunks. Not counted as a second finding.)
2. **HAND, MED. Rule 1/5 form: BPDU guard on SW1.** SW1 `interface range GigabitEthernet1/0/1 - 12` prints `spanning-tree bpduguard enable`. Item 1 says "Set this once for the whole switch, not port by port". The tool has no switch-wide form. Remove the per-port line and type global `spanning-tree portfast bpduguard default` (Lab1.4Notes p3). Easy.
3. **HAND, MED. Rule 6 scope: PortFast cannot be left off.** SW2 `interface range GigabitEthernet1/0/1 - 12` prints `spanning-tree portfast`; item 2 says "leave the waiting time as it is" and check 8.2 times it. Delete that line on SW2. Same root: `spanning-tree portfast` on G1/0/13-20 of SW1 and SW2. RACK-FACTS calls PortFast on access ranges normal tool output, but once SW1 uses the global BPDU guard default (finding 2), PortFast on 13-20 widens the defence beyond G1/0/1-12, so delete it there as well on SW1.
4. **HAND, LOW. Rule 2 missing: HSRP version.** DSW1 and DSW2 Vlan10/Vlan20: missing `standby version 2`. Part 5 of the paper asks "HSRP, version 2" (the question text does not). Groups 10 and 20 work in version 1, so the network is fine. Lab 6d text not available to confirm what the lab prints.
5. **HAND, LOW. Table rows refused.** All four `DSWn | VLAN nn | ...` rows came back BAD ("no interface name found"). The SVI addresses .2 and .3 were right only because they match the tool's own defaults; with other addresses the student must type the grid. Visible (BAD), so not a silent fault.
6. **HAND, LOW. Ticks the paste could not set:** BPDU guard on SW1 and SW2 1-12, auto-recover 30 on SW1, root guard on DSW1/DSW2, PAgP desirable/auto (default is LACP active/active). At the demo, SW2's shut port is brought back with `shutdown` / `no shutdown`.
7. **PAPER, LOW.** `standby 10 priority 110` / `standby 20 priority 110` where part 3 decided 150. Any value above 100 with preempt meets the question; equally valid.
8. **FLUFF.** `spanning-tree mode rapid-pvst`, `standby preempt` on DSW2 (Neutral in the paper), VLAN names.
9. **FLUFF (rule 8, test steps).** Section 5 "DSWn down" says "PC: ipconfig /release · ipconfig /renew ... still gets an address" although both VLANs are static. Harmless; the step should say "PC still pings its gateway" when a VLAN is static.

Correct as printed: PAgP desirable on DSW1 / auto on DSW2 with trunk lines on `Port-channel1`; `spanning-tree guard root` on G1/0/1-2 of both distribution switches and not on the bundle; `errdisable recovery cause bpduguard` + `interval 30` on SW1 only; HSRP addresses, DSW1 preempt and higher priority; `ip routing`; four uplink trunks.

## HAND STEPS the student must repeat
- Grid: the four DSW VLAN addresses.
- Tick BPDU guard on SW1 1-12 and SW2 1-12; SW1 auto-recover 30; root guard on DSW1 and DSW2; EtherChannel desirable/auto.
- After pasting: findings 1, 2, 3 (and 4 if wanted). SW2 manual recovery at the demo.
