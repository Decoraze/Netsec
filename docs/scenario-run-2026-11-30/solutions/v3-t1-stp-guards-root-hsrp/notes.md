# v3-t1-stp-guards-root-hsrp — builder notes

Rack label: none (no ISP / Appendix A). The question's "Rack 4B" set Appendix A by itself (harmless).

## By-hand steps (9)
1-4. Grid: DSW1 Vlan10 192.168.10.2/24, DSW1 Vlan20 192.168.20.2/24, DSW2 Vlan10 192.168.10.3/24, DSW2 Vlan20 192.168.20.3/24. All four DSW rows came back BAD. The first run already printed these same addresses, so typing them changed no config line.
5. SW1 G1/0/1-12: ticked STP / BPDU guard. The paste gave only the hint "STP / BPDU guard: tick it on the right switch range by hand" (5 times), because no switch is named next to the attack.
6. SW1: Auto-recover after (s) = 30 (item 1). The paste did not catch "recovers by itself after 30 seconds".
7. SW2 G1/0/1-12: ticked STP / BPDU guard (item 2). No auto-recover on SW2.
8. DSW1 and DSW2: ticked Root guard (item 3).
9. EtherChannel: DSW1 desirable, DSW2 auto (PAgP, as the paper states). The default was active/active, which is LACP.

Not done by hand: the root bridge. Without a tick the tool already printed `root primary` on DSW1 and `root secondary` on DSW2.

## BAD table rows
- `| DSW1 | VLAN 10 | 192.168.10.2 | ...` -> no interface name found in this line
- `| DSW1 | VLAN 20 | 192.168.20.2 | ...` -> no interface name found in this line
- `| DSW2 | VLAN 10 | 192.168.10.3 | ...` -> no interface name found in this line
- `| DSW2 | VLAN 20 | 192.168.20.3 | ...` -> no interface name found in this line

## Warnings
none (both runs).

## GAPs
- GAP: there is no bridge-priority number. The paper wants priority 4096; the tool prints `spanning-tree vlan 10,20 root primary`, which gives 24576.
- GAP: VLAN 1 cannot be added to the root and secondary root lines. The paper names VLAN 1, 10 and 20, but the tool prints 10,20 only.
- GAP: there is no switch-wide BPDU guard (item 1: "Set this once for the whole switch, not port by port"). The tool prints `spanning-tree bpduguard enable` on SW1 G1/0/1-12 instead.
- GAP: there is no way to leave PortFast off on a range (item 2: "leave the waiting time as it is"). SW2 G1/0/1-12 gets `spanning-tree portfast`.
- GAP: there is no HSRP priority box. Part 3 decides priority 150 on DSW1; the tool prints 110. It works the same: DSW1 is active, with preempt.

## At a glance in builder.txt
- DSW1 has `spanning-tree vlan 10,20 root primary`, with no 4096 and no VLAN 1. DSW2 has `root secondary` for 10,20 only.
- SW1 G1/0/1-12 has per-port `spanning-tree bpduguard enable`, not the switch-wide form the paper asks for.
- SW2 G1/0/1-12 has `spanning-tree portfast` together with `bpduguard enable`.
- `standby 10/20 priority 110`, where 150 was decided.
- Root guard (`spanning-tree guard root`) is on DSW1 and DSW2 G1/0/1-2 (the access-switch trunks) and not on Po1. That looks right.
