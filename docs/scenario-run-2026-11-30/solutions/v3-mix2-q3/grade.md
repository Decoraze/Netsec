# v3-mix2-q3: grade (the TO UPDATE part)

**FAIL** (2 TOOL-BUG). TOOL-BUG 2 | HAND 2 | PAPER 1 | FLUFF 1

Correct in the update: R1 G0/0/0 = 172.16.1.2/30 and its static default route to 172.16.1.1; FW1 Vlan1 freed,
E1/8 inside / 100 / 172.16.1.1/30, routes to 192.168.30.0/24 and 192.168.40.128/25 (mask .128) via 172.16.1.2;
R2 `ip nat outside` / `ip nat inside`, NAT-INSIDE with both VLANs (wildcards .255 and .127) and without the
public block, overload on G0/0/0, routes to both VLANs via 10.2.0.1; DSW1 list `deny tcp 192.168.40.128
0.0.0.127 host 129.126.142.30 eq 80` + `permit ip any any` inbound on Vlan40 (DHCP requests and pings still
pass). Interactions checked on the full config: PC-C stays untranslated; the vty `access-class` still refuses
PC-A and PC-B (they reach R2 with their private source) and is not touched by translation onto G0/0/0's
address; no permit from dmz inwards; SW1 unchanged.

## Findings

1. **TOOL-BUG, MED. Rule 2 missing + rule 1 (command not in the lab text) + rule 6 scope. One root: the
   "Routing by OSPF" tick is canvas-wide.**
   - UPDATE DSW1: missing `ip route 0.0.0.0 0.0.0.0 172.16.0.1`. The question says "R1 and DSW1 each use a
     static default route towards the firewall".
   - UPDATE R1: ` default-information originate` under `router ospf 1` instead. The paper lists handing the
     default route out by OSPF as not asked (not taught in the labs). Internet access works this way, but
     `show ip route` on DSW1 shows an OSPF default, not a static one.
   - R2: on this canvas the Question 2 state of R2 already contains `router ospf 1` /
     ` network 10.2.0.0 0.0.0.3 area 0` / ` passive-interface GigabitEthernet0/0/1` /
     ` default-information originate` (I compared the baseline with the standalone v3-mix2-q2 output: these
     four lines are the only difference). The paper says "OSPF stays between R1 and DSW1 only. FW1 and R2 use
     static routes". A student who built Question 2 on the Question 1 canvas pasted them then; one who did not
     has no OSPF on R2 and the update does not add it. Harmless to traffic, visible in `show ip protocols`.
2. **TOOL-BUG, LOW. Rule 8 check (stated result wrong for this network).** TEST STEPS with "PAT on the ISP
   interface address": "show ip nat translations => inside addresses shown as 129.126.142.25 to 129.126.142.29;
   the web server always as 129.126.142.30" (there is no pool and PC-C is not translated; the PCs appear as
   172.17.10.13), and `ping 8.8.8.8` from R2 (source G0/0/1), R1 and the VLAN PCs is expected to reply although
   the tool's own warning says that with interface PAT the racks reach the ISP but not 8.8.8.8.
3. **PAPER, MED.** Requirement 1 asks for translation onto R2 G0/0/0's own address. RACK-FACTS: accepted, but
   on these racks the ISP only carries the public block, so the internal PCs reach the ISP and not the
   Internet. The tool prints what the paper asks and warns: not a bug. The paper's checks "PC-A pings 8.8.8.8"
   cannot pass on the rack as written.
4. **HAND, MED, moderate.** Rule 2 is written entirely by the student in the ACL editor (name, deny line,
   `permit ip any any`, Vlan40, in). The tool gives no help for "configure this rule on DSW1"; forgetting the
   final permit kills VLAN 40 (DHCP included).
5. **HAND, LOW.** R2: untick No NAT and tick "PAT on the ISP interface address"; the Q3 text does not do it.
6. **FLUFF, LOW.** NAT-INSIDE also holds 172.16.0.0/30, 172.16.1.0/30 (both neutral) and 10.2.0.0/30; routes on
   FW1/R2 to the link networks; R1 `network 172.16.1.0 0.0.0.3 area 0` + passive G0/0/0 (neutral).

Still on the devices from Question 1 and not re-graded: VLAN 30 pool on R1 instead of DSW1, first-10
exclusions missing, VLAN names.

## Hand steps the student must repeat

- All hand steps of Questions 1 and 2 on the same canvas, then the baseline.
- R2: untick No NAT, tick PAT on the ISP interface. DSW1: add the ACL VLAN40-NO-WEB on Vlan40 in.
- By hand on DSW1: `ip route 0.0.0.0 0.0.0.0 172.16.0.1`. Leave ` default-information originate` out of the
  R1 paste. If R2 got `router ospf 1` in Question 2: `no router ospf 1` on R2.
