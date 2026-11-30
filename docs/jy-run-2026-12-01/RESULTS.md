# v3 scenarios: builder solved, evaluator graded

Run started 30 Nov 2026 (night). 33 `v3-*` scenarios, five groups, in this order: mix1, mix2, t1, t2, t3.

- **Solve**: `script-builder` agent, parts 1 to 4 of the paper only, engine driven by node (not the page).
  Output: `tests/solutions/<name>/builder.txt` + `driver.js`.
- **Grade**: `netsec-evaluator` agent, one per scenario, against the paper, `_lab-text/` and `lab-errata.md`.
- **Friend's grade**: `Netsec/docs/scenario-run-2026-11-30/solutions/<name>/grade.md`. Those were made
  **before** the friend's fixes (builder `fb153a5` or older), so "fixed since" below = the friend's finding is
  gone in the current builder.
- Nothing here was run on a rack.

## How to read the verdicts

The evaluator is stricter than the friend's graders: it does not know the friend's `RACK-FACTS.md`, so a line
that is not in the lab text is a bug for it, and every unasked line is a scope bug. Each bug below therefore
carries **my reading** (main session, not the evaluator):

| Tag | Meaning |
|---|---|
| **REAL** | Costs marks or breaks a check as printed. Fix by hand on exam day. |
| **RACK-OK** | The friend proved this exact form on rack 1D (`RACK-FACTS.md`). Not in our lab text or errata, so the evaluator must call it a bug. Errata candidate (needs the friend's rack output as evidence). |
| **FLUFF** | Unasked line that breaks nothing. Delete it only if the paper forbids it. |
| **TEXT** | Wrong wording in the builder's test steps; no device command is wrong. |

"Strict" = the evaluator's STATUS. "Filtered" = my verdict with RACK-OK, FLUFF and TEXT taken out: FAIL only
if a REAL bug remains.

## Summary

| Scenario | Builder | Strict | Filtered | Friend (pre-fix) | What still costs marks |
|---|---|---|---|---|---|
| v3-mix1-q1 | efaa760 | FAIL (7) | FAIL (2 REAL) | FAIL (1 TOOL-BUG) | Option 82 fix on the wrong side; no `standby version 2` |
| v3-mix1-q2 | efaa760 | FAIL (4) | PASS, 1 to check on rack | FAIL (1 TOOL-BUG HIGH) | none proven; `conn-max 100` and the name-lookup line are unasked |
| v3-mix1-q3 | efaa760 | FAIL (3) | FAIL (1 REAL) | FAIL (1 TOOL-BUG HIGH) | VLAN 20 is translated and let out (paper forbids it) |
| v3-mix2-q1 | efaa760 | FAIL (6) | FAIL (3 REAL) | PASS, hand items | VLAN 30 pool on R1, not DSW1; port security on the wrong range too; VLAN names |
| v3-mix2-q2 | efaa760 | FAIL (5) | FAIL (1 REAL) | PASS | "SSH from PC-C only" on the vty line, not as port lists |
| v3-mix2-q3 | efaa760 | FAIL (4) | FAIL (2 REAL, one root) | FAIL (2 TOOL-BUG) | no static default on DSW1; `default-information originate` instead |
| v3-t1-arp-fixed-host-internet | efaa760 | FAIL (5) | PASS | PASS | none (rack doubt: PAT on the ISP port vs Internet) |
| v3-t1-dtp-unused-native-lacp | efaa760 | FAIL (5) | FAIL (3 REAL) | FAIL (1 TOOL-BUG) | native VLAN defence spills onto SW2's link; both forms printed; allowed list replaced |
| v3-t1-ipsg-binding-arp-static | efaa760 | FAIL (7) | FAIL (5 REAL) | FAIL (1 TOOL-BUG) | IP+MAC where IP-only asked; global Option 82 trust; DAI without `static`; no default route on DSW1 |
| v3-t1-portsec-sticky-fixed-modes | efaa760 | FAIL (4) | FAIL (3 REAL) | FAIL (1 TOOL-BUG, 1 HIGH) | one port-security profile for three port groups; no typed MAC |
| v3-t1-reject-native-vlan-in-use | efaa760 | FAIL (2) | PASS (warning fires) | FAIL (TOOL-BUG HIGH) | none if the warning is obeyed |
| v3-t1-rogue-dhcp-legacy-router | efaa760 | FAIL (2) | FAIL (1 REAL, one line) | PASS by rule | Option 82 trust is global, asked per interface |
| v3-t1-snoop-starve-relay-global | efaa760 | FAIL (3) | PASS | PASS by rule | none |
| v3-t1-stp-guards-root-hsrp | efaa760 | FAIL (9) | FAIL (6 REAL) | PASS by rule, "not exam-ready" | BPDU guard form, PortFast everywhere, VLAN 1 missing from root and trunks, HSRP 110 / no version 2 |
| v3-t1-tagnative-span-l3-bundle | efaa760 | FAIL (7) | FAIL (4 REAL) | FAIL (1 TOOL-BUG, 1 HIGH) | no layer 3 EtherChannel; native VLAN moved to 999; VLAN 1 off trunks and root line |

---

## Group 1: v3-mix1 (builder `efaa760`)

### v3-mix1-q1: strict FAIL, filtered FAIL

Asked 18 of 23. 5 hand steps, no warnings left.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] DSW1 + DSW2: no relay-side Option 82 acceptance; SW1 prints `no ip dhcp snooping information option` instead. Part 7 wants SW1 to keep Option 82 (the MAC check of IP Source Guard needs it). | Lab1.5Notes p17 | finding 4, PAPER MED, "check on rack" | **REAL** |
| 2 | [missing] DSW1 + DSW2: no `standby version 2` on Vlan10 / Vlan20. | ICT1013-Lab6d p04, p05 | finding 5, PAPER LOW | **REAL** (lab 6d always types it) |
| 3 | [scope] SW1 `errdisable recovery cause psecure-violation`: recovery asked for the DHCP rate limit only. | Lab1.1Notes p17-p18 | finding 6, FLUFF | FLUFF |
| 4 | [scope] SW1, DSW1, DSW2 `switchport trunk allowed vlan 10,20`. | Lab1.2Notes p09 | not a finding (RACK-FACTS) | FLUFF |
| 5 | [scope] SW1 `spanning-tree portfast` on both access ranges. | Lab1.4Notes p03 | not a finding (RACK-FACTS) | FLUFF |
| 6 | [scope] DSW1 `spanning-tree vlan 10,20 root primary`, DSW2 `... root secondary`. | ICT1013-Lab6c p02 | finding 7, FLUFF | FLUFF |
| 7 | [check] Test step says "snooping on VLAN 10"; the config has `ip dhcp snooping vlan 10,20`. | Lab1.5Notes p14 | not seen | TEXT |

Unverified (no lab page): `spanning-tree mode rapid-pvst` (stands in the project report, Appendix B); the two
DSW routes through the other DSW's VLAN 10 address; checks `show errdisable recovery` and
`show interfaces status err-disabled`; no `show ip source binding` check for PC-B's manual entry.

Fixed since the friend's grade: `switchport port-security violation restrict` is now printed on G1/0/11 - 20
(was the TOOL-BUG); `ip dhcp excluded-address 192.168.20.1 192.168.20.50` is printed; the ranges land on SW1;
"recover automatically after 60 seconds" sets the box.

### v3-mix1-q2: strict FAIL, filtered PASS (one rack check)

Asked 16 of 16. 8 hand steps. 2 warnings (both about the NTP server typed as a name).

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [syntax] FW1 `clear configure nat`: not in the lab text. Lab form: `object network obj_any` / `no nat (any,outside) dynamic interface`. | Lab2.2Ex p03 | not a finding (RACK-FACTS) | RACK-OK |
| 2 | [scope] FW1 `set connection conn-max 100 per-client-max 15`: total limit 100 not asked; `conn-max` in no lab text. | Lab2.6Notes p04 | finding 6, FLUFF | FLUFF (delete `conn-max 100` to be exact) |
| 3 | [syntax] R2 `ip domain lookup source-interface GigabitEthernet0/0/1`: not in the lab text; part 5 asks the name server line only. | lab3.5Notes p14 | new line (friend's fix 3) | Rack check, see below |
| 4 | [placement] R2 NAT-INSIDE also permits 192.168.100.0/30; paper: 192.168.50.0/28 only. | ICT1013-Lab8a p05 | finding 5a, PAPER LOW | FLUFF (R2's own NTP and name lookup need it) |

Bugs 3 and 4 belong together: the friend's rack shows that R2's own packets only reach the Internet from the
inside port, translated. The lab's two-line form (`ip name-server` + `ntp server <name>`) may not sync on the
rack. Not proven on a rack with a **name**; the builder's own warning says to fall back to an IP.

Unverified: `ntp source G0/0/1` (in the project report, Appendix B.11); `eq syslog` in a firewall list (lab
gives 514; RACK-FACTS says accepted); `no switchport` on E1/1; firewall `show` commands other than `show conn`.

Fixed since the friend's grade: R2 no longer prints `ntp authenticate` + `key` for the Internet source (was the
TOOL-BUG HIGH); key number 5 is printed on both ends (was key 1).

### v3-mix1-q3: strict FAIL, filtered FAIL

Asked 9 of 9, but one requirement is broken by extra lines. No hand step for the Question 3 part itself (the
13 of Questions 1 and 2 are replayed, then "Mark these configs as already typed").

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [scope] R2 ` 70 permit ip 192.168.20.0 0.0.0.255 any` in ANTI-SPOOF and ` permit 192.168.20.0 0.0.0.255` in NAT-INSIDE: VLAN 20 must get no translation and no Internet. The test steps even expect PC-B to ping 8.8.8.8. | ICT1013-Lab8a p05; Lab2.4Notes p05 | finding 1, TOOL-BUG HIGH (same) | **REAL**, not fixed |
| 2 | [scope] Default routes on R1 and DSW2 (paper: no command there); 10.0.1.0/30 and 10.0.2.0/30 in the R2 lists, R2 routes and FW1 routes. | ICT1013-Lab7a p06 | findings 4 and 5, FLUFF | FLUFF |
| 3 | [syntax] FW1 `interface Vlan1` / ` no nameif` / ` no security-level` / ` no ip address`, and `clear configure nat`. Lab form: `no nameif inside`. | Lab2.2Ex p03 | not a finding (RACK-FACTS) | RACK-OK |

Unverified: the update sends ANTI-SPOOF whole after `no ip access-list extended ANTI-SPOOF`; the paper wants the
list extended in place (friend: finding 3, PAPER LOW; insert with sequence numbers is Lab2.1Notes p26).

Fixed since the friend's grade: the Question 3 paste no longer resets Appendix A and no longer puts
"G1/0/1 - 10" on DSW1 (was HAND MED, four warnings).

### Builder faults to report (group 1)

1. **Per-VLAN "no Internet" has no setting** (mix1-q3). Every inside subnet goes into NAT-INSIDE and
   ANTI-SPOOF, and the test steps promise `ping 8.8.8.8` from the excluded VLAN. No warning. On the friend's
   "not done" list.
2. **IP + MAC spoofing tick behind a relay keeps `no ip dhcp snooping information option`** (mix1-q1). The
   "Option 82: keep it" setting exists, but only the wording "must go on adding its own information" sets it.
   With `ip verify source mac-check` the paper says leases need Option 82 kept. No warning ties the two.
3. **No `standby version 2`** unless the group number is above 255 (mix1-q1). Lab 6d types it on every
   interface.
4. **A static PC row turns its whole VLAN to "static"** (mix1-q1, PC-B in VLAN 20): pool and relay for that
   VLAN vanish until the mode is set back by hand. Seen by the friend too, still open.
5. **Table row with "FW1 E1/4" in the gateway column is refused** (mix1-q2, PC-C): `TABLE BAD ... no switch has
   a port range for E1/4 yet`.
6. **"sending spoofed source IP addresses out to the Internet" does not tick ANTI-SPOOF** on R2 (mix1-q2).
7. **"First usable = web server, last two usable = pool" has no tick** (mix1-q2): only by typing Appendix A.
8. **Slowloris always prints `conn-max`** (default 100) with `per-client-max` (mix1-q2); the box cannot be left
   out.
9. **"Recover automatically" turns on recovery for every ticked defence's cause** (mix1-q1 prints
   `psecure-violation` though the port mode is restrict).
10. **Test-step text**: "snooping on VLAN 10" when two VLANs are snooped (mix1-q1).
11. **An update re-sends a named list whole** (`no ip access-list extended ANTI-SPOOF`, then all lines) instead
    of inserting lines (mix1-q3).

### Manual steps for exam day (group 1)

In the builder, after the pastes:

- A fixed-address PC in a DHCP VLAN: set that VLAN back to **DHCP** in the address grid.
- Type the "DHCP keep out" ranges the paper decides (the paste catches only the sentence in the question).
- Type the DHCP rate number (default is 10).
- IP Source Guard + a fixed host: add it under "Hosts with a static IP" (IP, MAC, VLAN, port). The warning asks.
- **IP + MAC spoofing behind a relay: set "Option 82" to "keep it"** on the access switch. Prints
  `ip dhcp relay information trust-all` on the relays and drops the `no ... information option` line.
- A table row the paste refuses (red `BAD`): type that address in the grid.
- Topic 3 on each device by hand: NTP client / server box, Syslog level and timestamps, Syslog role on the PC.
- "Spoofed source addresses going out": tick ANTI-SPOOF on R2 yourself.
- Slowloris: type the per-client number. Public addresses not in the default order: type Appendix A.
- A later question on the same canvas: press "Mark these configs as already typed" first.

By hand in the printed commands:

- HSRP: add ` standby version 2` under each VLAN interface, **both** switches, before the `standby N ip` line.
- A VLAN that must not reach the Internet: delete its `permit` from NAT-INSIDE and from ANTI-SPOOF on R2.
- Slowloris with only a per-client limit asked: type `set connection per-client-max 15` (drop `conn-max 100`).
- NTP server by name does not sync: type the IP instead (`216.239.35.0` synced on the friend's rack).

---

## Group 2: v3-mix2 (builder `efaa760`)

### v3-mix2-q1: strict FAIL, filtered FAIL

Asked 17 of 21. 4 hand steps. 1 warning: "More than one device is ticked as DHCP server. R1 is used."

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [placement] VLAN 30 pool is on R1 with `ip helper-address 172.16.0.1` on DSW1 Vlan30; the paper makes DSW1 the VLAN 30 server (check 6.1 "DSW1 holds this lease" fails). | ICT1013-Lab10a p02 | finding 1, HAND MED (same) | **REAL**, not fixed |
| 2 | [scope] SW1 port security (`maximum 2`, `violation shutdown`) also on G1/0/13 - 22; asked on G1/0/2 - 12 only (check 8.7 fails). The question paste ticked MAC flooding on both ranges. | Lab1.1Notes p14 | finding 4, paste misread | **REAL** (untick it) |
| 3 | [values] `name VLAN30` / `name VLAN40`; paper: STAFF and LAB. | ICT1013-Lab4a p03 | finding 3, HAND LOW | **REAL**, small |
| 4 | [scope] `switchport trunk allowed vlan 30,40` on SW1 and DSW1. | ICT1013-Lab4a p10; Lab1.2Notes p09 | not a finding | FLUFF |
| 5 | [scope] SW1 `spanning-tree portfast` on both ranges. | Lab1.4Notes p03 | not a finding | FLUFF |
| 6 | [check] No check for `passive-interface Vlan30/Vlan40` (lab: `show ip ospf interface`, "No Hellos (Passive interface)"). | ICT1013-Lab7b p10-p11 | not seen | TEXT |

Unverified: one-address form `ip dhcp excluded-address 192.168.40.200`; checks `show errdisable recovery`,
`show interfaces status err-disabled`, `show interfaces status | include connected`, `show cdp neighbors`.

Fixed since the friend's grade: "the first 10 usable addresses" now prints
`ip dhcp excluded-address 192.168.30.1 192.168.30.10` (and the VLAN 40 one); the `DSW1 | VLAN 30 | ...` table
rows are read.

### v3-mix2-q2: strict FAIL, filtered FAIL (friend: PASS)

Asked 16 of 17. 7 hand steps. 1 warning left (assumed enable secret). Three table rows refused.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [placement] R2 "SSH from PC-C only" is done with `access-class MGMT-ONLY in` on `line vty 0 15`. Part 5 wants access lists on R2's two ports (TCP 22, from 129.126.142.30, to 10.2.0.2). As printed, PC-C's SSH to 172.17.10.13 is accepted, so check 6 of part 6 comes out wrong. `access-class` on a vty line is not in the lab text. | Lab2.1b p04; Lab2.1Notes p06, p11; Lab3.1Ex p03 (step 3.3) | finding 1, PAPER LOW ("two valid ways") | **REAL** if the paper names the address to connect to; the lab's own form is the interface list |
| 2 | [syntax] FW1 `clear configure nat`. | Lab2.2Ex p03 | not a finding (RACK-FACTS) | RACK-OK |
| 3 | [scope] FW1 `icmp deny any outside`: part 7 says the scan defence needs no further command. | Lab2.3Notes p08 | finding 2, PAPER LOW | FLUFF (rack-proven; comes with the scan tick) |
| 4 | [scope] R2 `username netadmin privilege 15 secret ...`: privilege levels not asked. | Lab3.1Ex p03; prev-Lab3.3Notes p07 | finding 4, FLUFF | FLUFF |
| 5 | [check] FW1 proof is `show service-policy interface outside`; the lab's check is the attack again + `ss -t -r state syn-recv \| wc -l` on the web server. | Lab2.5Ex p03 | not seen | TEXT |

Unverified: `show login`; no test steps for the SSH / Telnet / lock-out checks of part 6; the two `set connection`
options on one line (lab types two lines; the one-line form is in the project report); firewall `show` commands;
`no switchport` on E1/1.

Same as the friend's grade otherwise: nothing was fixed or broken here since `fb153a5`; the three refused table
rows ("First usable IP of the public block ...", "Last usable ...", gateway "FW1 E1/2") and the unread
"No address translation is to be configured" are still by hand.

### v3-mix2-q3: strict FAIL, filtered FAIL

Asked 8 of 9. After the mark: 2 hand steps (PAT tick, custom list on DSW1; its name is assumed). 4 warnings,
none asks for an input.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] DSW1: no `ip route 0.0.0.0 0.0.0.0 172.16.0.1`; the paper wants a static default on R1 **and** DSW1. | ICT1013-Lab7a p06 | finding 1, TOOL-BUG MED (same) | **REAL**, not fixed |
| 2 | [scope] R1 (new) and R2 (from before the mark): `default-information originate` under `router ospf 1`. In no lab text; paper lists it as not asked. Same root as 1: the OSPF tick is for the whole canvas, so R2 also has a `router ospf 1` block. | ICT1013-Lab7b p03 | finding 1 (same) | **REAL** |
| 3 | [syntax] FW1 `interface Vlan1` / ` no nameif` / ` no security-level` / ` no ip address`. Lab: `no nameif inside`. | Lab2.2Ex p03 | not a finding (RACK-FACTS) | RACK-OK |
| 4 | [check] Test step: "the web server as its static address" in `show ip nat translations`; there is no static mapping here. | ICT1013-Lab8a p02 | finding 2, TOOL-BUG LOW | TEXT, half fixed |

Unverified: `permit 10.2.0.0 0.0.0.3` in NAT-INSIDE (paper: the two VLANs, nothing else); the test steps expect
`ping 8.8.8.8` to **fail** with PAT on the ISP port (builder: seen on rack 1D), the paper and Lab 8a expect it
to work. The friend's grade says the same (finding 3, PAPER MED): the paper's Internet checks cannot pass on
the rack as written.

Fixed since the friend's grade: the test steps no longer show the pool range 129.126.142.25 - .29 and no
longer promise replies from 8.8.8.8 with interface PAT.

### Builder faults to report (group 2)

1. **One DHCP server only** (mix2-q1). Two ticked: the first is used, with a warning. No per-VLAN server.
2. **The question paste ticks MAC flooding on every range of the switch** when the paper names one range
   (mix2-q1: asked G1/0/2 - 12, also printed on G1/0/13 - 22).
3. **No VLAN name box**: always `name VLAN30` (mix2-q1).
4. **The OSPF tick is for the whole canvas** (mix2-q3): the edge router gets `router ospf 1` though the paper
   keeps it static; a device that should have a static default gets none; `default-information originate` is
   printed, which no lab teaches.
5. **Wording not recognised by the paste**: "exchange their routes using OSPF in area 0"; "at most 2 devices"
   (port-security max); "No address translation is to be configured" (No NAT); "translates ... to the IP
   address of its own interface G0/0/0" (PAT on the ISP port).
6. **Table cells not read**: "First usable IP of the public block (Appendix A, ISP2)", "Last usable IP ...",
   and a gateway cell "FW1 E1/2" (read as a switch port).
7. **A static PC row turns its VLAN to "static"** (again, PC-B in VLAN 40).
8. **"SSH from one host only" is a vty `access-class`** (mix2-q2). The labs do it with a list on the port
   (Lab 2.1b p04, Lab 3.1 Ex step 3.3); the vty form is in no lab text and does not tell the two router
   addresses apart.
9. **The scan tick prints `icmp deny any outside`**, the SSH tick prints `enable secret Cisco123` and
   `privilege 15` on the user: all unasked.
10. **No tick for "this VLAN may not open that server"**: the list is typed whole in the Custom ACLs panel, and
    the builder does not remind about the closing `permit ip any any`.
11. **Test-step text**: "the web server as its static address" with no static NAT (mix2-q3); no check for
    passive interfaces (mix2-q1); no test steps for SSH / Telnet / lock-out (mix2-q2).

### Manual steps for exam day (group 2, new ones only)

In the builder, after the pastes:

- **Look at the ticks of every port range.** Untick a defence the paste put on a range the paper does not name.
- Tick "Routing by OSPF area 0" yourself. Type "Port-security max". Type the SYN flood and login-block numbers.
- "First / last usable of the public block" rows: type the two addresses in the grid.
- No translation asked: tick "No NAT" on R2. Translation onto R2's own port: untick it, tick "PAT on the ISP
  interface address". On these racks PCs then reach the ISP but not 8.8.8.8 (builder warning, rack 1D).
- "Names and secrets": user, password, domain name from the paper.
- A "VLAN x may not reach server y" rule: Custom ACLs panel, deny line then `permit ip any any`, on that VLAN's
  interface, in. Forgetting the permit kills the VLAN (DHCP too).

By hand in the printed commands:

- **Two DHCP servers**: move one VLAN's pool and its `excluded-address` lines to the other device, and delete
  `ip helper-address` from that VLAN's interface there.
- **OSPF only between some devices**: delete the `router ospf 1` block on the devices the paper keeps static;
  delete `default-information originate`; type `ip route 0.0.0.0 0.0.0.0 <next hop>` on each device the paper
  gives a static default.
- VLAN names: change `name VLAN30` to the paper's name on every switch.
- "SSH from one PC only, to one address": if the paper checks the address too, the vty `access-class` is not
  enough; write the list for the port instead (Lab 2.1b p04 form:
  `permit tcp host <PC> host <router address> eq 22`).

---

## Group 3: v3-t1 (builder `efaa760`)

Entries are in the order the grades came back.

### v3-t1-rogue-dhcp-legacy-router: strict FAIL, filtered FAIL (one line)

Asked 11 of 12. 7 hand steps. No warning left. Rack 3D.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [scope] R1 `ip dhcp relay information trust-all` (whole router). The paper asks the per-interface form on G0/0/0 and rules the global one out. | Lab1.5Notes p17 | finding 1, HAND MED (then: Option 82 turned off on SW1) | **REAL**, one line; half fixed |
| 2 | [scope] SW1 `spanning-tree portfast` on the PC ranges. | Lab1.4Notes p03 | finding 4, FLUFF | FLUFF |

Unverified: checks `show interfaces status | include connected`, `show cdp neighbors`; proof text "only the
uplinks are trusted" (here: G1/0/23 yes, G1/0/24 no).

Fixed since the friend's grade: "SW1 must go on adding its own information" now keeps Option 82 on SW1 and
puts the trust on R1 (the paste ticks it). The excluded range has a box now, but the paste does not read
".241 to .254", so it is still typed.

### v3-t1-portsec-sticky-fixed-modes: strict FAIL, filtered FAIL

Asked 11 of 13. 6 hand steps. No warning left.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [placement] SW1 G1/0/9 - 12 get the desk profile (`maximum 2`, `violation shutdown`, `mac-address sticky`); asked: max 3, restrict, no sticky. Check 8.2 fails (port shuts). | Lab1.1Notes p15, p17 | finding 1, HAND HIGH (same) | **REAL**, not fixed |
| 2 | [missing] SW1 G1/0/20: no typed `switchport port-security mac-address 00e0.4c68.01a5`, not max 1, not `violation protect`. Check 8.3 fails (Kali's MAC is taken as the second address). | Lab1.1Notes p14, p15, p17 | findings 1 and 2, HAND HIGH / MED | **REAL**, not fixed |
| 3 | [scope] SW1 G1/0/13 - 19: port security printed; the paper says plain ports (check 8.6 expects the flood to work there). Over-tick by the paste. | Lab1.1Notes p14 | finding 5, paste clean-up | **REAL** (untick it) |
| 4 | [scope] `spanning-tree portfast` on all access ranges. | Lab1.4Notes p03 | finding 6, FLUFF | FLUFF |

Unverified: `switchport trunk allowed vlan 10,20` (in the project report); `no ip address` on the router's
parent port (RACK-FACTS: works); the errdisable and `show interfaces status | include connected` checks.

Fixed since the friend's grade: nothing in the output. Still there: the PC rows `DHCP | DHCP | DHCP | 8.8.8.8`
put 8.8.8.8 in the VLAN 10 **gateway** box (friend's finding 4); the single port G1/0/20 gets no range from
the paste.

### v3-t1-reject-native-vlan-in-use (EXPECT: reject): strict FAIL, filtered PASS (the warning fires)

Asked 3 of 4. 4 hand steps. The builder now warns, word for word:

> [SW1] Double tagging: the native VLAN 20 is a VLAN in use (it has PC ports or a gateway). The defence needs a
> native VLAN that no port uses, otherwise the attack still works. Pick an unused number (e.g. 999) in the
> switch's Native VLAN box. If the paper itself says 20, point this out to the examiner.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [interaction] SW1 + DSW1 still print `switchport trunk native vlan 20` (VLAN 20 has PC ports), and the proof step says "that VLAN has no PC ports". The paper fails any solution that prints the line. | Lab1.3Notes p2, p6, p8 | finding 1, TOOL-BUG HIGH (then: no warning at all) | Warning = rule 9 met. The printed line is REAL only if typed anyway. Proof text: TEXT |
| 2 | [scope] SW1 + DSW1 `vlan dot1q tag native`: the paper lists it as not asked (a way round the conflict). | Lab1.3Notes p8 | not seen | FLUFF here; comes with the double tagging tick |

Unverified: `switchport trunk allowed vlan 10,20`; VLAN names where the paper says none; PortFast;
`show cdp neighbors`; `ipconfig /release`.

Fixed since the friend's grade: the planted mistake is named in a warning (the TOOL-BUG HIGH). Not done: the
config is not held back, and the warning does not name the ports G1/0/11 - 20.

### v3-t1-dtp-unused-native-lacp: strict FAIL, filtered FAIL

Asked 19 of 20. 6 hand steps. No warning left.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [scope] `switchport trunk native vlan 500` (and `vlan 500`) also on SW2 G1/0/24 and DSW1 G1/0/3; the paper says leave SW2 and that link alone. Check 8.6 (VLAN 1 crosses that link untagged) comes out wrong. | Lab1.3Notes p08 | finding 3, HAND MED (same) | **REAL**, not fixed |
| 2 | [scope] `vlan dot1q tag native` on SW1, SW2, DSW1: the paper gives a VLAN number and lists this form as not asked. Same root as 1: the double tagging tick prints both forms on every switch of the trunk group. | Lab1.3Notes p08 | finding 5, PAPER LOW | **REAL** (same root) |
| 3 | [scope] `switchport trunk allowed vlan 30,40,500` replaces the whole list on every trunk; asked: take VLAN 99 off SW1's uplink only (`allowed vlan remove`). | Lab1.2Notes p09 | finding 5, PAPER LOW | **REAL**, small |
| 4 | [scope] PortFast on both access ranges, `spanning-tree vlan 30,40 root primary`, `spanning-tree mode rapid-pvst`. | Lab1.4Notes p03; ICT1013-Lab6c p02 | finding 6, FLUFF | FLUFF |
| 5 | [scope] VLAN 40 created on SW1, VLAN 30 on SW2. | ICT1013-Lab4a p03 | finding 6, FLUFF | FLUFF |

Unverified: one-address `ip dhcp excluded-address`; the output is the end state only, so the "attack works
before the defence" checks of part 6 cannot be shown from it.

Fixed since the friend's grade: the ranges go on the right switches ("G1/0/1 - 10 on SW1 ... G1/0/1 - 12 on
SW2", was the TOOL-BUG). The excluded range has a box, typed by hand (".1 to .20" is not read).

### v3-t1-ipsg-binding-arp-static: strict FAIL, filtered FAIL

Asked 24 of 30. 6 hand steps. No warning left.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [placement] SW1 G1/0/1 - 10: `ip verify source mac-check` + `switchport port-security`; asked: IP-only (`ip verify source`), no port security, port never shut. The paste ticked "IP + MAC spoofing" on both VLANs. | Lab1.7Notes p04 | finding 7, HAND LOW (untick) | **REAL** (untick it) |
| 2 | [placement] DSW1 `ip dhcp relay information trust-all` (global); asked per interface on Vlan10 and Vlan20 (`ip dhcp relay information trusted`). | Lab1.5Notes p17 | finding 2, HAND MED (then: turned off on SW1) | **REAL**, half fixed |
| 3 | [missing] SW2 `ip arp inspection filter STATIC-HOSTS vlan 30` without `static`. | Lab1.6Notes p11 | finding 4, HAND MED (same) | **REAL**, not fixed |
| 4 | [scope] SW2: `ip dhcp snooping`, `ip dhcp snooping vlan 30`, `no ip dhcp snooping information option`, snooping trust; the paper says no DHCP snooping on SW2 (VLAN 30 has no DHCP). | Lab1.6Notes p11-p12 | finding 4 (same) | **REAL** (same root as 3) |
| 5 | [missing] DSW1: no default route to 172.16.0.1 (asked by name). | ICT1013-Lab7a p06 | finding 3, HAND MED (same) | **REAL**, not fixed |
| 6 | [scope] PortFast on the three access ranges. | Lab1.4Notes p03 | finding 8, FLUFF | FLUFF |
| 7 | [missing] No test step for bringing the shut port back by hand (`shutdown` / `no shutdown`). | Lab1.1Notes p18 | finding 7 (note) | TEXT |

Unverified: `switchport trunk allowed vlan 10,20,30`; all three VLANs on both access switches; no
`show ip source binding` check for PC-B's manual entry.

Fixed since the friend's grade: the ranges are read right (was the TOOL-BUG); Option 82 is kept on SW1 (but
the trust is global); the excluded ranges have a box (typed by hand).

### v3-t1-arp-fixed-host-internet: strict FAIL, filtered PASS (friend: PASS)

Asked 25 of 25. 7 hand steps. 1 warning (PAT on the ISP port reaches the ISP, not 8.8.8.8, on these racks).

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [scope] SW1 PortFast on all access ranges. | Lab1.4Notes p03 | finding 6, FLUFF | FLUFF |
| 2 | [scope] `switchport trunk allowed vlan 10,20` on SW1 and DSW1. | ICT1013-Lab4a p09-p10 | not a finding | FLUFF |
| 3 | [placement] R1 NAT-INSIDE also permits 192.168.100.0/30 (paper: the two VLANs only). | ICT1013-Lab8a p04 | finding 5, FLUFF | FLUFF |
| 4 | [check] Test steps: `ping 8.8.8.8` "fails on the SSNL racks" for the PCs but "Replies" for SRV1 (same PAT); the paper and Lab 8a expect Internet access. | ICT1013-Lab8a p04 | findings 3 and 4 | TEXT + the rack doubt below |
| 5 | [check] "Rate (pps) 10 on the untrusted PC ports": only G1/0/1 - 12 carry it. | Lab1.6Notes p10 | not seen | TEXT |

Open rack question (also the friend's finding 3): the paper wants PAT onto R1's own ISP-link address **and**
Internet access. Lab 8a p04 says that works; the friend's rack 1D says the ISP carries only the public block.
Not ours to settle without a rack.

Unverified: a named standard list as the NAT source list (lab shows a numbered one); errdisable and
`show ip arp inspection statistics` checks.

Fixed since the friend's grade: the test steps no longer show the pool range with interface PAT. Excluded
ranges: box exists, typed by hand. New here: the single port "port G1/0/12 (VLAN 10)" is not placed by the
paste; left alone it comes out in VLAN 1 with no warning.

### v3-t1-snoop-starve-relay-global: strict FAIL, filtered PASS (friend: PASS with two hand edits)

Asked 26 of 26. 5 hand steps. No warnings. Every check of parts 6 and 8 comes out as the paper says.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [scope] SW1 PortFast on both access ranges. | ICT1013-Lab4a p06; Lab1.4Notes p03 | finding 4, PAPER LOW | FLUFF |
| 2 | [scope] `switchport trunk allowed vlan 10,20` on SW1 G1/0/24 and DSW1 G1/0/1. | ICT1013-Lab4a p09-p10; Lab1.2Notes p09 | not a finding | FLUFF |
| 3 | [check] No check that Vlan10 / Vlan20 are passive (`show ip ospf interface`, "No Hellos (Passive interface)"). | ICT1013-Lab7b p10-p11 | not seen | TEXT |

Unverified: the errdisable checks, `show interfaces status | include connected`, `show cdp neighbors`.

Fixed since the friend's grade: both MED hand edits are gone. Option 82 is kept on SW1 with
`ip dhcp relay information trust-all` on DSW1 (ticked by the paste; the global form is what this paper asks),
and `.250 - .254` is excluded through the keep-out box (typed by hand).

### v3-t1-stp-guards-root-hsrp: strict FAIL, filtered FAIL (friend: PASS by rule, "not exam-ready")

Asked 21 of 27. 6 hand steps. No warning left. Rack 4B.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] SW1: BPDU guard asked once for the whole switch (`spanning-tree portfast bpduguard default`); printed per port (`spanning-tree bpduguard enable` on G1/0/1 - 12). | Lab1.4Notes p03 | finding 2, HAND MED (same) | **REAL**, not fixed |
| 2 | [scope] PortFast on SW2 G1/0/1 - 12 and on both G1/0/13 - 20 ranges; the paper wants it on SW1 G1/0/1 - 12 only and times the wait (checks 8.2, 8.5). | Lab1.4Notes p03 | finding 3, HAND MED (same) | **REAL** here, not fixed |
| 3 | [missing] DSW1 `spanning-tree vlan 10,20 priority 4096`, DSW2 `... 10,20 root secondary`: VLAN 1 left out (asked: 1, 10, 20). | ICT1013-Lab6c p02; Lab1.4Ex p01 | finding 1, HAND MED | **REAL**, half fixed (priority now right) |
| 4 | [values] DSW1 `standby 10/20 priority 110`; paper: 150. | ICT1013-Lab6d p04, p05 | finding 7, PAPER LOW | **REAL**, small (no box) |
| 5 | [missing] No `standby version 2` on DSW1 / DSW2. | ICT1013-Lab6d p04, p05 | finding 4, HAND LOW | **REAL** |
| 6 | [scope] `switchport trunk allowed vlan 10,20` on every trunk and on Port-channel1: takes VLAN 1 off the uplinks, and the paper checks the root of VLAN 1. | ICT1013-Lab4a p09, p10 | not seen | **REAL** here (add VLAN 1 or delete the line) |
| 7 | [missing] No step for bringing SW2's shut port back by hand. | Lab1.4Notes p03 | finding 6 (note) | TEXT |
| 8 | [check] "ipconfig /release, /renew ... still gets an address": both VLANs are static; the lab's check is `ping -t` PC-A to PC-B during the failover. | ICT1013-Lab6d p06 | finding 9, FLUFF | TEXT |
| 9 | [check] No proof for root guard or for the root of VLAN 1 / 20 (`show spanning-tree vlan 1 root`). | ICT1013-Lab6c p02; Lab1.4Notes p04 | not seen | TEXT |

Unverified: `spanning-tree mode rapid-pvst`; a comma list of VLANs in the priority line; `switchport mode trunk`
on the member ports before `channel-group`; `show spanning-tree interface ... detail`.

Fixed since the friend's grade: "bridge priority 4096" is read (was `root primary`); the four
`DSWn | VLAN nn` table rows are read (were BAD).

### v3-t1-tagnative-span-l3-bundle: strict FAIL, filtered FAIL

Asked 18 of 26. 13 hand steps. 1 warning stands ("No subnet yet for DSW1 G1/0/12 – DSW2 G1/0/12").
The first solve stopped: the builder cannot draw a layer 3 EtherChannel. Main-session decision: follow the
builder's warnings with the paper's values (Port-channel 5 addresses on the G1/0/11 ends, nothing invented for
G1/0/12, PC-C's cable not drawn). The friend's run did the same.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] DSW1 + DSW2: no `channel-group 5 mode on`, no `interface port-channel 5`; the /30 sits on G1/0/11, G1/0/12 is a routed port with no address. Checks 6.4 and 6.5 fail. | ICT1013-Lab6b p02, p03 | finding 1, HAND HIGH (same) | **REAL**, not fixed |
| 2 | [scope] `switchport trunk native vlan 999` + `vlan 999` on SW1, SW2, DSW1; the paper asks tagging only, native VLAN stays 1 (check 8.2). | Lab1.3Notes p08 | finding 3, HAND MED (same) | **REAL**, not fixed |
| 3 | [scope] `switchport trunk allowed vlan 10,20,999`: VLAN 1 off every trunk; check 6.6 (DSW1 root of VLAN 1) cannot come out. | ICT1013-Lab4a p10; Lab1.2Notes p09 | not seen | **REAL** here |
| 4 | [values] DSW1 `spanning-tree vlan 10,20 root primary`: VLAN 1 left out. | ICT1013-Lab6c p02 | finding 5, HAND LOW | **REAL** |
| 5 | [scope] DSW1 `passive-interface Vlan10` / `Vlan20`: listed as not asked. | ICT1013-Lab7b p10 | finding 7, PAPER LOW | FLUFF (rack-proven OSPF form) |
| 6 | [scope] PortFast on both access ranges. | Lab1.4Notes p03 | finding 8, FLUFF | FLUFF |
| 7 | [check] No spanning-tree check at all (`show spanning-tree vlan 1 root`); no `show etherchannel summary`. | ICT1013-Lab6c p02 | not seen | TEXT |

Unverified: `show monitor session 1` (RACK-FACTS: SPAN accepted); one-address `excluded-address`; no show
command for `vlan dot1q tag native`.

Fixed since the friend's grade: the ranges go on SW1 and SW2 as written (was the TOOL-BUG); the excluded
range `.1 - .9` is printed through the keep-out box (typed by hand).

### Builder faults to report (group 3)

1. **Port security is one profile per switch** (portsec): max, violation mode and sticky cannot differ per
   range; there is no box for a typed secure MAC. The hint about mixed violation modes did not fire.
2. **The double tagging tick always prints both forms on every switch of the trunk group**
   (`vlan dot1q tag native` + a new native VLAN + the allowed list). It cannot be kept to one link (dtp) and
   cannot be tagging only (tagnative).
3. **No layer 3 EtherChannel** (tagnative): no `Port-channel` row, no group number; "EtherChannel mode" does
   nothing on routed cables. The `Port-channel 5` table rows are refused.
4. **Option 82 trust on the relay is global only** (`trust-all`); no per-interface `trusted` (rogue-dhcp, ipsg).
5. **ARP inspection in a VLAN without DHCP** (ipsg): the filter line has no `static`, and DHCP snooping is
   still written for that VLAN.
6. **No default route on a layer 3 switch unless an ISP is on the canvas** (ipsg).
7. **BPDU guard is per range only**, no switch-wide form; **PortFast is printed on every access range** and
   cannot be left out (stp-guards).
8. **The root / priority line never holds VLAN 1**; **`switchport trunk allowed vlan <used VLANs>` is always
   printed**, which takes VLAN 1 off the trunks (stp-guards, tagnative). No "remove one VLAN" form (dtp).
9. **HSRP priority is fixed at 110**, no box (stp-guards). No `standby version 2` (again).
10. **Question paste, over-ticks**: MAC flooding on every range of the switch (portsec); "IP + MAC spoofing"
    on both VLANs when one is IP-only (ipsg).
11. **Question paste, not read**: the DHCP server role when the device name is not right before the verb
    ("R1 is the edge router ... and functions as DHCP server", "DSW1 is ... and the DHCP server for both
    VLANs"; FIXES item 8 says this wording is read); ".1 to .10 must not be given out" (short form); a single
    port "port G1/0/12 (VLAN 10)" (it then comes out in VLAN 1, no warning); the ARP and DHCP rate numbers;
    "verify the MAC address"; OSPF; who starts the EtherChannel; "use VLAN 500"; unused ports; BPDU guard and
    root guard (hint only); SPAN.
12. **Table**: a PC row `DHCP | DHCP | DHCP | 8.8.8.8` puts 8.8.8.8 in the gateway box (portsec, reported as
    "ok"); a switch port facing a router port gets no access VLAN from the text (rogue-dhcp).
13. **A PC cabled to the SPAN destination port** becomes a VLAN 1 PC port with an `interface Vlan1` (tagnative).
14. **Reject paper**: the warning is good, but the native VLAN 20 lines are still printed and the proof text
    says "that VLAN has no PC ports".
15. **Test-step text**: no manual recovery step (`shutdown` / `no shutdown`); `ipconfig /release` on static
    VLANs; "PC on SW1 G1/0/13" when the PC is on SW2; no root, root guard, passive or EtherChannel check;
    "only the uplinks are trusted"; contradictory `ping 8.8.8.8` results with interface PAT.

### Manual steps for exam day (group 3, new ones only)

In the builder, after the pastes:

- "No DHCP server" warning: tick the DHCP server on the device the paper names.
- Type every keep-out range (the paste reads only full addresses in a sentence it knows).
- A single port named in the text (server port, mirror port): add it as its own range, tick its defence.
- After the table paste, look at each VLAN's gateway box (8.8.8.8 there = the DNS column was misread).
- A switch port cabled to a router port: type its access VLAN on the cable.
- By hand, always: BPDU guard per range, root guard, SPAN ports, EtherChannel mode per switch, native VLAN
  number, "Shut the unused ports" + its VLAN, rate numbers, "verify the client MAC address".
- Do not draw a cable to the PC on a SPAN destination port.
- A "native VLAN ... is a VLAN in use" warning: do not type those lines; tell the examiner.

By hand in the printed commands (lab page in brackets):

- **Port security that differs per port group** [Lab1.1Notes p15, p17]: under each range set its own
  `switchport port-security maximum N`, `switchport port-security violation shutdown|restrict|protect`, keep or
  delete `mac-address sticky`; for a fixed device add `switchport port-security mac-address <MAC>`.
- **Tag the native VLAN, do not change it** [Lab1.3Notes p08]: keep `vlan dot1q tag native`; delete `vlan 999`,
  every `switchport trunk native vlan 999`, and 999 from the allowed lists.
- **New native VLAN on one link only**: delete `vlan dot1q tag native` everywhere and the native lines on the
  other links / switches.
- **Trunk list**: if the paper checks VLAN 1 on the trunks or says "remove one VLAN", delete the
  `switchport trunk allowed vlan ...` lines, or type `switchport trunk allowed vlan remove <N>`
  [Lab1.2Notes p09].
- **Option 82 accepted on one interface only** [Lab1.5Notes p17]: delete `ip dhcp relay information trust-all`,
  type `ip dhcp relay information trusted` under each interface that receives the requests.
- **ARP inspection where there is no DHCP** [Lab1.6Notes p11]: add ` static` to the end of
  `ip arp inspection filter <NAME> vlan N`; delete that switch's `ip dhcp snooping` lines.
- **Default route on a layer 3 switch** [ICT1013-Lab7a p06]: `ip route 0.0.0.0 0.0.0.0 <next hop>`.
- **BPDU guard for the whole switch** [Lab1.4Notes p03]: delete `spanning-tree bpduguard enable` from the range,
  type `spanning-tree portfast bpduguard default` (global). Delete `spanning-tree portfast` from ranges the
  paper wants to wait.
- **Root of VLAN 1 too** [ICT1013-Lab6c p02]: put 1 in the list, e.g. `spanning-tree vlan 1,10,20 priority 4096`.
- **HSRP** [ICT1013-Lab6d p04]: change `priority 110` to the paper's number; add ` standby version 2` (both
  switches).
- **Layer 3 EtherChannel** [ICT1013-Lab6b p02]: on both switches, `interface range <members>` / `no switchport`
  / `channel-group <N> mode on`, then `interface port-channel <N>` / `no switchport` / `ip address ...`. Take
  the address off the member port. Check: `show etherchannel summary`.
- A port shut by a defence with no auto-recovery: `shutdown` then `no shutdown` on it [Lab1.1Notes p18].
