# v3-t2-q1-acl-four-lists-ospf: grade

**PASS** (no TOOL-BUG, no HIGH HAND item). The base network is right; the four filters are entirely the
student's typing.

Lab text for Lab 2.1 is not in `../lab-text/`: "lab text not available"; ACL syntax judged from IOS-XE forms I am
sure of. OSPF, relay, VLAN and trunk forms match RACK-FACTS.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 2 missing / 7 values | R1 | `ip dhcp excluded-address 192.168.10.1`, `... 192.168.20.1`, `... 192.168.20.20`; missing: `ip dhcp excluded-address 192.168.10.1 192.168.10.30` and `ip dhcp excluded-address 192.168.20.1 192.168.20.30` | Paper: the first 30 addresses of each VLAN are not handed out (check 6.1: lease from .31 upwards). The tool excludes only addresses in use; a PC gets 192.168.10.2. Confirmed in the code (line 902: the exclusion list is built from used addresses only); no setting, no warning. Two lines by hand, easy | HAND | MED |
| 2 | (hand work) | DSW1, DSW2 | all four ACL blocks (`1`, `STAFF-IN`, `100`, `SERVER-OUT`) and their `ip access-group` lines | Typed line by line in the Custom ACLs panel; the tool only turns /24 into a wildcard and adds the binding. Content checked and correct: A on G1/0/24 in with `permit host 10.2.2.1` (keeps OSPF); B on Vlan10 out; C on Vlan20 in, order host / deny log / permit / `permit udp any any eq bootps` (keeps DHCP); D on Vlan30 in with source port 80 `established` and `echo-reply`. The two lines that keep OSPF and DHCP alive are the student's own knowledge: the tool gives no warning if they are left out, although the paper names both | HAND | MED |
| 3 | (steps) | builder | `TABLE BAD | DSW1 | VLAN 10 ...` (3 rows); `PC-B ... VLAN 20 set to static` | SVI rows are not read (flagged BAD, so visible); VLAN 20 must be set back to DHCP, VLAN 30 to static. Easy, grid typing | HAND | LOW |
| 4 | (steps) | builder | ticks "DHCP server for the PC VLANs" on R1 and "Routing by OSPF area 0" | The question paste ticked neither. Easy | HAND | LOW |
| 5 | 7 values | SW1, DSW1, DSW2 | ` name VLAN10`, ` name VLAN20`, ` name VLAN30` | Paper part 5: VLANs named STAFF, GUEST, SERVERS. The tool always writes `VLAN<n>` (line 947), no name box. Unlikely to cost marks | FLUFF | LOW |
| 6 | 4 interaction | DSW1 | `ip access-group STAFF-IN out` on Vlan10 | A unicast lease renewal answer from R1 (source 10.1.1.1) is routed out of Vlan10 and dropped by STAFF-IN; only a fresh request through the relay works. The paper's own answer has the same list and its check 8.1 uses release then connect, so this is the paper's design, not a fault of the solution | PAPER | LOW |

Checked and fine: `ip routing` on both L3 switches, `no switchport` before the routed-port addresses, trunk on
both ends with VLANs 10 and 20, helper on both SVIs towards 10.1.1.1, OSPF networks on all three devices,
passive SVIs (neutral), no static routes, no pool or relay for VLAN 30. TEST STEPS do not contradict the filters.

## Is the hand work realistic in exam time?

Yes. About 14 ACL lines in four boxes; the same effort as typing them on the CLI. The risk is not time but the
two keep-alive lines (finding 2).

## HAND STEPS the student must repeat

- Grid: VLAN 10 gateway 192.168.10.1/24, VLAN 20 gateway 192.168.20.1/24, VLAN 30 gateway 192.168.30.1/24.
- Grid: VLAN 20 mode DHCP, VLAN 30 mode static.
- R1: tick "DHCP server for the PC VLANs". Global: tick "Routing by OSPF area 0".
- Custom ACLs: `1` (standard, DSW2 G1/0/24 in), `STAFF-IN` (standard, DSW1 Vlan10 out), `100` (extended, DSW1
  Vlan20 in), `SERVER-OUT` (extended, DSW2 Vlan30 in), rules as in builder.txt.
- Not printed by the tool, type on R1: `ip dhcp excluded-address 192.168.10.1 192.168.10.30` and
  `ip dhcp excluded-address 192.168.20.1 192.168.20.30`.
- Optional: change the VLAN names to STAFF / GUEST / SERVERS in the pasted text.
