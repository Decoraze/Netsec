# v3-t3-vrf-wrong-port-reject: grade

**FAIL** (1 TOOL-BUG, HIGH: rule 9). TOOL-BUG 1 | HAND 2 | PAPER 0 | FLUFF 0

EXPECT: reject. The tool printed a full configuration with the planted mistake in it and **0 warnings**.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 9 input-check | R1 (with DSW1) | `interface GigabitEthernet0/0/1` / ` vrf forwarding MGMT` / ` ip address 172.20.0.1 255.255.255.252`, next to `ip route 172.20.30.0 255.255.255.0 172.20.0.2`, `ip route 172.20.40.0 255.255.255.0 172.20.0.2` and DSW1 ` ip helper-address 172.20.0.1` | Verified. G0/0/1 is the cable to DSW1. In the VRF it leaves the normal table: both static routes lose their next hop, and the relayed DHCP requests arrive in the VRF where no pool answers. No PC gets an address. The tool also has what it needs to notice: the VRF port is the one cabled to the L3 switch, is the helper target and the next hop of its own static routes, and PC-M / 172.20.99.0/24 (the network typed as "management network" for MGMT-ONLY) sit on the other port. It says nothing; the same VRF-blind route logic as in v3-t3-ssh-oob-vrf even adds `ip route 172.20.99.0 255.255.255.0 172.20.0.1` on DSW1, and the test step `R1 :: ping 172.20.0.2 => !!!!!` would fail. | TOOL-BUG | HIGH |
| 2 | 7 values | R1 | `vrf definition MGMT`, `vrf forwarding MGMT` | Paper: VRF named OOB. The name is fixed. Matters in the corrected paper too. | HAND, edit 2 to 3 lines, 15 s | LOW |
| 3 | 5 placement (caught by hand) | DSW1 | question paste put G1/0/3-12 and G1/0/13-22 on DSW1 | Same as the other papers. | HAND, 30 s | MED |

## HAND STEPS the student must repeat
None that help: the right action in the exam is to stop and ask the examiner which port is meant (the figure and Table Q1 say G0/0/0). With G0/0/0 the paper becomes v3-t3-ssh-oob-vrf; see that grade for the steps.
