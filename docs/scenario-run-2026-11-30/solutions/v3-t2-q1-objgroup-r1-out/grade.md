# v3-t2-q1-objgroup-r1-out: grade

**FAIL** (1 HAND HIGH, 1 TOOL-BUG MED)

Lab text for Lab 2.1 (object groups, Notes p30-p33) is not in `../lab-text/`: "lab text not available"; judged
from IOS-XE syntax I am sure of.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 2 missing / 6 scope | R1 | printed: nine flat lines in `ip access-list extended 100`; missing: `object-group network ENG`, `object-group network MKTG`, `object-group network USERS` (with `group-object`), `object-group service SERVICES`, and the single rule `permit object-group SERVICES object-group USERS any` | The paper asks for the grouped form with one single rule line and lists "the same policy written without groups (nine lines)" under Not asked. The flat list behaves the same (ENG /24, the two MKTG hosts, www/443/ftp, on G0/0/0 out) but is not the asked deliverable: this is the whole point of the paper. The tool has no object groups (0 occurrences of `object-group` in the source). I also tried the rule in the Custom ACLs box: it prints `permit ip object-group SERVICES object-group USERS any` (an `ip` is inserted, which is wrong for a service group) and drops the `object-group network ...` lines with a "could not read" warning, so the box cannot be used for this either | HAND | HIGH |
| 2 | 7 values | DSW1 | `ip route 10.0.100.0 255.255.255.0 10.0.255.1`; asked: `ip route 0.0.0.0 0.0.0.0 10.0.255.1` | Paper: "DSW1 uses a default route to R1". The tool writes a default route only when an ISP is on the canvas (line 913, `keepDef`); no setting, no warning. Reachability is the same, but the examiner reading `show ip route` on DSW1 finds no default route | TOOL-BUG | MED |
| 3 | 2 missing / 7 values | R1 | `ip dhcp excluded-address 10.0.0.254`, `... 10.0.1.1 10.0.1.2`, `... 10.0.1.254`; missing: `ip dhcp excluded-address 10.0.0.1 10.0.0.20` and `ip dhcp excluded-address 10.0.1.1 10.0.1.20` | Paper: .1 to .20 and the gateway are not handed out (checks 6.1, 6.2). Same root as in the four-lists scenario: only used addresses are excluded. Two lines by hand | HAND | MED |
| 4 | (steps) | builder | `TABLE BAD | DSW1 | VLAN 10 ...` (2 rows); VLAN 20 back to DHCP; tick R1 DHCP server | Grid typing and one tick. Easy | HAND | LOW |
| 5 | 7 values | SW1, DSW1 | ` name VLAN10`, ` name VLAN20` | Paper: ENG and MKTG. Fixed names, no box. Unlikely to cost marks | FLUFF | LOW |

Checked and fine: trunk DSW1 G1/0/1 to SW1 G1/0/24, both SVIs with helper 10.0.255.1, routed port, R1's two
static routes, pools with the right gateways, filter direction (G0/0/0 out), no ICMP or DHCP line in the filter.
TEST STEPS: `R1 :: ping 10.0.100.10` still works with the filter (R1's own packets are not tested by an outbound
list).

## Is the hand work realistic in exam time?

Yes, if the student knows the syntax by heart: 11 lines on R1's CLI. But then the tool's filter block must NOT be
pasted (or list 100 must be removed first), otherwise list 100 holds nine flat lines plus the grouped one.

```
object-group network ENG
 10.0.0.0 255.255.255.0
object-group network MKTG
 host 10.0.1.1
 host 10.0.1.2
object-group network USERS
 group-object ENG
 group-object MKTG
object-group service SERVICES
 tcp eq www
 tcp eq 443
 tcp eq ftp
ip access-list extended 100
 permit object-group SERVICES object-group USERS any
interface GigabitEthernet0/0/0
 ip access-group 100 out
show object-group / show access-lists 100
```

(These can also go in R1's "Extra lines (typed by you)" box, which prints text as typed.)

## HAND STEPS the student must repeat

- Grid: VLAN 10 gateway 10.0.0.254/24, VLAN 20 gateway 10.0.1.254/24; VLAN 20 mode DHCP.
- R1: tick "DHCP server for the PC VLANs".
- Do not type the flat Custom ACL `100`; type the object groups and the one-line list by hand (above).
- DSW1: replace the printed static route by `ip route 0.0.0.0 0.0.0.0 10.0.255.1`.
- R1: add `ip dhcp excluded-address 10.0.0.1 10.0.0.20` and `ip dhcp excluded-address 10.0.1.1 10.0.1.20`.
