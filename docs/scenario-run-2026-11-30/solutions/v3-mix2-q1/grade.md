# v3-mix2-q1: grade

**PASS** (no TOOL-BUG, no HIGH hand item), with marks at risk unless the hand items are done.
TOOL-BUG 0 | HAND 4 | PAPER 0 | FLUFF 0

Correct: VLAN 40 as 192.168.40.128/25 everywhere (mask .128, wildcard 0.0.0.127), DSW1 G1/0/24 = 172.16.0.2/30,
OSPF process 1 area 0 on both with Vlan30/Vlan40 passive and G1/0/24 not, no static route, port security
max 2 / shutdown on G1/0/2 - 12 only, recovery for psecure-violation only at 30 s, snooping + ARP inspection for
VLAN 40 only, both trusts on G1/0/1, ARP access list for PC-B applied without `static`, one Option 82 fix
(switch side, RACK-FACTS form), no rate limit.

## Findings

1. **HAND, MED, moderate (about 8 lines on two devices). Rule 5 placement.** The paper makes DSW1 the DHCP
   server for VLAN 30. The tool supports one server: R1 holds `ip dhcp pool VLAN30-POOL`, and DSW1 `interface
   Vlan30` has `ip helper-address 172.16.0.1`. PCs still get the right lease, and the tool warns ("More than
   one device is ticked as DHCP server. R1 is used."), so the student can see it; an examiner who checks
   `show ip dhcp binding` on DSW1 finds nothing. By hand: on DSW1 type the VLAN 30 pool
   (`network 192.168.30.0 255.255.255.0`, `default-router 192.168.30.1`, `dns-server 8.8.8.8`) and leave the
   helper off Vlan30; on R1 leave out the VLAN 30 pool and its exclusion.
2. **HAND, MED, easy (two lines). Rule 2 missing.** "The first 10 usable IP addresses of each VLAN must not be
   handed out": only `192.168.30.1`, `192.168.40.129` and `192.168.40.200` are excluded (no range setting).
   Type `ip dhcp excluded-address 192.168.30.1 192.168.30.10` (on DSW1 after finding 1) and
   `ip dhcp excluded-address 192.168.40.129 192.168.40.138` on R1.
3. **HAND, LOW.** VLAN names: `name VLAN30` / `name VLAN40` printed; the paper names them STAFF and LAB.
4. **HAND, LOW-MED. Paste misreads** (fixed by hand here): MAC flooding was also ticked on the VLAN 40 range
   (the paper says G1/0/2 - 12 only: left in, it is an unasked defence on ten ports); the PC-B row switched
   VLAN 40 to static (no pool, no relay); OSPF is not ticked from the text. The two "DSW1 | VLAN 30/40" rows are
   BAD but harmless (the PC rows carry the same gateway and mask).

Not findings: `spanning-tree portfast`, allowed VLAN list, `no shutdown`, `violation shutdown` typed out.

## Hand steps the student must repeat

- VLAN 40 back to DHCP; tick OSPF area 0; untick MAC flooding on G1/0/13-22; port-security max = 2; static host
  PC-B (192.168.40.200, 3C52.82AA.40C8, VLAN 40, G1/0/20).
- By hand on the devices: findings 1, 2, 3.
