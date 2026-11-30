# e-q2 grade (the TO UPDATE part; full config checked for interactions)

**FAIL** | TOOL-BUG 1 | HAND 1 | PAPER 1 | FLUFF 2

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 8 check (stated result wrong for this network) + missing warning | R2 (UPDATE) | `ip nat inside source list NAT-INSIDE interface GigabitEthernet0/0/0 overload`; test steps `ping 8.8.8.8 source G0/0/1 => !!!!!`, `PC ... ping 8.8.8.8 => Replies`, `show ip nat translations => inside addresses shown as a public address` | RACK-FACTS: interface PAT reaches the ISP but NOT the Internet on these racks, and says the tool prints it "with a warning". Verified in engine.js: the warning is tied to the "PAT on the ISP interface" tick only (line 782); when the public-block box is empty the tool falls back to the interface form silently (line 788) and the test steps still promise Internet replies (the translation would show 172.17.9.245, not a public address). The one thing this paper asks, "PC-B to access the Internet", then fails on the rack with nothing telling the student why. | TOOL-BUG | HIGH |
| 2 | paper vs rack | R2 | same line (the form itself) | The scenario decides "many-to-one through G0/0/0" and types no public block. That contradicts RACK-FACTS. The form is what the paper asked, so the form is not the tool's fault; only the silence (finding 1) is. A real Appendix A always gives a public block. | PAPER | - |
| 3 | 6 scope | R2 (UPDATE) | NAT-INSIDE: ` permit 10.1.3.0 0.0.0.7`, ` permit 10.1.2.4 0.0.0.3`, ` permit 10.1.2.0 0.0.0.3`, ` permit 192.168.10.192 0.0.0.63` | Decided list is VLAN 20 only; VLAN 10 Internet access is "not asked". Harmless extras (the tool always lists every inside subnet). | FLUFF | LOW |
| 4 | 6 scope | R1 (UPDATE) | `no ip route 192.168.10.192 ...`, `no ip route 192.168.20.0 ...`, `ip route 0.0.0.0 0.0.0.0 10.1.3.1` | The paper asks nothing new on R1. The swap is consistent (the default route still carries the DHCP offers back, a Neutral form in e-q1) but it sends the student to a device Question 2 does not touch. Can be skipped without harm. | FLUFF | LOW |

Checked and fine: UPDATE DSW1 adds only G1/0/14 (routed, 10.1.2.6/30) and the default route to 10.1.2.5; it does not
touch the trunk list, VLAN 10 or the relay, so Question 1 keeps working. UPDATE DSW2: `ip routing`, both routed ports
/30, default to R2, route to 192.168.20.0/24 via 10.1.2.6 (the route back the senior's answer misses); the two extra
routes are Neutral. R2: addresses, inside/outside, default to 172.17.9.246, route to VLAN 20 via 10.1.2.2. Nothing on
SW1/SW2. The page wraps each UPDATE block in enable / configure terminal / end (engine line 1050); builder.txt shows them
without, which is only the test harness.

## HAND STEPS the student must repeat

1. (HAND, MED, easy) Appendix A typed by hand (older table, 7E): edge 172.17.9.245/30, ISP 172.17.9.246.
   **Also type the public block (203.149.211.232/29 for 7E older table)**: the tool then prints the pool form, which is
   the one that reaches the Internet on the rack. Leaving the box empty gives finding 1.
