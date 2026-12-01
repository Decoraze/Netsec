# v3 scenarios: builder solved, evaluator graded

Run 30 Nov to 1 Dec 2026, finished: all 33 graded (tally under "Final state" at the end). 33 `v3-*` scenarios, five groups, in this order: mix1, mix2, t1, t2, t3.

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
| v3-t2-q1-acl-change-insert | d6297a9 | FAIL (4) | FAIL (3 REAL) | FAIL (1 TOOL-BUG HIGH, 1 HAND HIGH) | old lines not deleted; no time range defined; no renumbering |
| v3-t2-q1-acl-four-lists-ospf | d6297a9 | FAIL (4) | FAIL, VLAN names only | PASS | VLAN names (all four filters are hand-typed and right) |
| v3-t2-q1-objgroup-r1-out | d6297a9 | FAIL (7) | FAIL (4 REAL) | FAIL | no object groups; `ip` added to the rule line; no default route on DSW1 |
| v3-t2-q1-smurf-svi-relay-1c | efaa760 (same output on d6297a9) | FAIL (4) | FAIL (2 REAL) | FAIL (3 TOOL-BUG) | hand-typed list 102 lacks the DHCP line; filter number 110 not possible |
| v3-t2-q2-fw-scan-pat-1c | efaa760 (same output on d6297a9) | FAIL (6) | PASS | FAIL, test text only | none |
| v3-t2-q2-fw-slowloris-bcp38-6f | d6297a9 | FAIL (9) | PASS if the SW3 block is not pasted | FAIL, test text only | a block is printed for a switch the paper leaves alone |
| v3-t2-q2-fw-synflood-samelevel-isp2 | d6297a9 | FAIL (6) | FAIL (2 small) | FAIL (3 TOOL-BUG) | `inspect icmp` unasked; NAT list wider than the unshared pool |
| v3-t2-q2-r2-scan-nonat-1c | d6297a9 | FAIL (8) | FAIL (5 REAL) | FAIL (3 TOOL-BUG) | filter names, flag lines, ISP ping, source filter on the wrong port |
| v3-t2-q2-reject-public-not-in-block | d6297a9 | FAIL (5) | PASS once the address is typed | FAIL (TOOL-BUG HIGH) | paste alone does not see the bad address |
| v3-t3-aaa-full-router | d6297a9 | FAIL (9) | FAIL (4 REAL) | PASS, 8 hand items | no GUEST user, no level 10, no `logging monitor`; AAA printed on SW1 |
| v3-t3-aaa-named-lists-sw | d6297a9 | FAIL (7) | FAIL (2 REAL) | FAIL (TOOL-BUG HIGH) | console list is local only; `local` instead of `local-case` |
| v3-t3-local-login-l3sw | d6297a9 | FAIL (15) | FAIL (11 REAL) | FAIL | most asked login / console / NTP broadcast items have no setting |
| v3-t3-netflow-ospf | d6297a9 | FAIL (7) | FAIL (4 REAL) | FAIL (1 HIGH) | object names, cache timeout, second and classic monitor |
| v3-t3-ntp-peers-hsrp | d6297a9 | FAIL (12) | FAIL (4 REAL) | FAIL (2 TOOL-BUG HIGH) | second server, peers, NTP logging, time zone |
| v3-t3-ntp-syslog-fw | d6297a9 | FAIL (11) | FAIL (5 REAL) | PASS, 7 hand items | second server + prefer, NTP access control, buffered / console logging |
| v3-t3-ssh-oob-vrf | d6297a9 | FAIL (11) | FAIL, deletions only | FAIL (TOOL-BUG MED) | routes across the VRF; unasked NTP key; SW2 block |
| v3-t3-views-edge-router | d6297a9 | FAIL (14) | FAIL (5 REAL) | FAIL (2 TOOL-BUG) | one view / superview / user only; no `enable view`; console list |
| v3-t3-vrf-wrong-port-reject | d6297a9 | FAIL (10) | PASS (warning fires) | FAIL (TOOL-BUG HIGH) | none if the warning is obeyed (VRF name is fixed at MGMT) |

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

---

## Group 4: v3-t2 (first two grades, builder `efaa760`)

The run was paused here on 1 Dec 2026 (usage limit). The other seven v3-t2 grades, the group faults and the
exam-day steps are under "Group 4 continued" further down, on builder `d6297a9`.

### v3-t2-q1-smurf-svi-relay-1c: strict FAIL, filtered FAIL

Asked 19 of 21. 5 hand steps (one list typed in the Custom ACLs panel, placement and lines assumed). 1 warning
(PAT on the ISP port).

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [interaction] DSW1 list 102 on Vlan10 in: no line for the address request of a PC without an address (source 0.0.0.0, UDP 68 to 67) before `deny ip any any log`; a new VLAN 10 PC gets no lease (check 8.4). Hand-typed list; the panel gives no warning. | Lab2.1Notes p04, p06, p21, p22 | finding 5 (friend typed that line) | **REAL** (student's own line) |
| 2 | [values] R2 `ip access-list extended EDGE-ANTISPOOF`; the paper gives the filter the number 110. | Lab2.4Notes p05; Lab2.1Notes p25 | finding 1, TOOL-BUG MED (same) | **REAL**, not fixed |
| 3 | [scope] R2 NAT-INSIDE also permits the transit network 192.168.0.0/30. | ICT1013-Lab8a p04 | finding 8, FLUFF | FLUFF |
| 4 | [check] Test steps say `ping 8.8.8.8` fails with PAT on the ISP port; the paper and Lab 8a expect replies. | ICT1013-Lab8a p04 | findings 3 and 7 | TEXT + rack doubt |

Unverified: `<inside port>` placeholder left in a test step; one-address `excluded-address`; PortFast; allowed list.
Fixed since the friend's grade: SVI table rows are read; the pool range is gone from the test steps. Still by
hand: "first ten" (word, not digits) keep-out, DNS, PAT tick, "spoofed sources from the Internet" tick. The
Smurf tick lands on R2 (`no ip directed-broadcast` on G0/0/1), nothing on DSW1 (friend's finding 2).

### v3-t2-q2-fw-scan-pat-1c: strict FAIL, filtered PASS (friend: FAIL on test-step text only)

Asked 17 of 18. 3 hand steps. 1 warning (PAT on the ISP port). Traffic results of parts 6 and 8 come out as the
paper says.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [syntax] FW1 `clear configure nat`. | Lab2.2Ex p03 | not a finding (RACK-FACTS) | RACK-OK |
| 2 | [syntax] FW1 `interface Vlan1` / ` no nameif` / ` no security-level` / ` no ip address`. | Lab2.2Ex p03 | not a finding (RACK-FACTS) | RACK-OK |
| 3 | [scope] FW1 `icmp deny any outside`. | Lab2.3Notes p08 | finding 6, PAPER | FLUFF |
| 4 | [scope] R2 NAT-INSIDE also permits 192.168.33.16/28 and 192.168.31.4/30. | ICT1013-Lab8a p04 | finding 7, FLUFF | FLUFF |
| 5 | [check] Proof is `show access-list` only; lab check is the nmap scan again; no "PC-B pings PC-A: no reply" step. | Lab2.3Ex p02, p03 | not seen | TEXT |
| 6 | [check] R2 / FW1 `ping 8.8.8.8` said to fail, PC-A's said to reply (same translation). | ICT1013-Lab8a p04 | finding 1, TOOL-BUG LOW | TEXT, half fixed |

Still by hand: FW1 E1/3 address (the builder picks .17, the table says .30), PAT tick, Appendix A typed for
"first usable = web server".

---

## Builder moved to `d6297a9` (pulled 1 Dec 2026, after the pause)

Seven commits after `efaa760`. The friend's fixes "from JY's strict run" are in `d107085`; the later commits
add warnings, an "Explain to the examiner" table and demo wording, and say they leave the configs unchanged.

**What I did:** kept every old output as `solutions/<name>/builder.efaa760.txt`, then ran the 24 existing
drivers again on `d6297a9` (main session, node; no agent, no grading). All ran clean. `builder.txt` now carries
`d6297a9`. The drivers are unchanged, so their STEPS logs still list hand steps the paste now does by itself
(the DHCP server tick, the ANTI-SPOOF tick): those are no longer needed.

**Nothing below has been graded on `d6297a9`.** The 17 grades above were given on `efaa760`.

### The five fixes the friend names: all seen in the output

| Fix | Seen in |
|---|---|
| `standby version 2` on every HSRP interface | mix1-q1, mix1-q3, stp-guards (four new lines each) |
| `errdisable recovery cause psecure-violation` only when port security can shut the port | mix1-q1, mix1-q3 (line gone; mode there is restrict) |
| The paste ticks a defence only on the range the sentence names | mix2-q1, mix2-q3 (no port security on G1/0/13 - 22); portsec (none on G1/0/13 - 19); ipsg (G1/0/1 - 10 now `ip verify source`, no port security) |
| Warning for a PC on a port no range covers | arp-fixed-host with the G1/0/12 hand step taken out (throwaway copy): "SRV1 is cabled to SW1 G1/0/12, but no port range of SW1 covers G1/0/12, so it lands in VLAN 1 ..." |
| "X ... functions as DHCP server" and "spoofed source IP addresses out to the Internet" are read | DHCP server now ticked by the paste in arp-fixed-host, dtp, portsec, reject-native, rogue-dhcp, tagnative; ANTI-SPOOF ticked in mix1-q2, mix1-q3 |

### Output per scenario, `efaa760` against `d6297a9`

- **Commands changed (7):** mix1-q1, mix1-q3, mix2-q1, mix2-q3, ipsg-binding-arp-static,
  portsec-sticky-fixed-modes, stp-guards-root-hsrp. Their old grades need a new run.
- **Only the paste log or a warning changed (6):** mix1-q2, arp-fixed-host, dtp-unused-native-lacp,
  reject-native-vlan, rogue-dhcp, tagnative.
- **Identical (11):** mix2-q2, snoop-starve, and all nine v3-t2.

### REAL findings this closes (my reading, not graded)

| Scenario | Closed | Still open |
|---|---|---|
| mix1-q1 | no `standby version 2` | Option 82 fix on the wrong side for IP + MAC spoofing behind a relay |
| mix2-q1 / q3 | port security on the unnamed range | VLAN 30 pool on R1 not DSW1; VLAN names; (q3) no static default on DSW1, `default-information originate` |
| ipsg-binding-arp-static | IP + MAC where IP-only is asked | global Option 82 trust; DAI without `static`; snooping on SW2; no default route on DSW1 |
| portsec-sticky-fixed-modes | port security on G1/0/13 - 19 | one profile for G1/0/1 - 12; no typed MAC / protect / max 1 on G1/0/20 |
| stp-guards-root-hsrp | no `standby version 2` | BPDU guard form; PortFast everywhere; VLAN 1 in root line and on trunks; HSRP priority 110 |

No scenario moves from FAIL to PASS on my reading. Everything else in the "Builder faults to report" lists of
groups 1 to 3 is unchanged.

### New in `d6297a9`

- **A false "still to do" warning** in tagnative-span-l3-bundle: "[-] From the question, still to do: Double
  tagging: tick it on a switch by hand." It is printed although the double tagging tick is set on DSW1, SW1 and
  SW2 (the config has `vlan dot1q tag native` on all three).

### Left to do (all on `d6297a9`)

1. Grade the nine v3-t2 solutions (seven never graded; smurf and fw-scan-pat have identical output, so their
   `efaa760` grades stand in substance but carry the old commit).
2. Grade again the seven scenarios whose commands changed.
3. Group 5 (v3-t3): solve, grade, write up.
4. Group 4 faults and exam-day steps; refresh the Summary table.

---

## Group 4 continued: v3-t2 graded on builder `d6297a9`

Graders now read `tests/known-findings.md` first (recurring findings with their lab pages), to save reading.

### v3-t2-q1-objgroup-r1-out: strict FAIL, filtered FAIL

Asked 12 of 20. 5 hand steps.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] R1: none of the four object groups (ENG, MKTG, USERS, SERVICES) is printed; list 100 names groups that do not exist. | Lab2.1Notes p31, p32 | finding 1, HAND HIGH (same) | **REAL**, no setting |
| 2 | [syntax] R1 ` permit ip object-group SERVICES object-group USERS any`: the panel put `ip` in front of the typed line; lab form has the service group right after `permit`. | Lab2.1Notes p33 | not seen | **REAL** (panel changes the line) |
| 3 | [missing] DSW1: `ip route 10.0.100.0 255.255.255.0 10.0.255.1` instead of the asked default route. | ICT1013-Lab7a p06 | finding 2, TOOL-BUG MED (same) | **REAL**, not fixed |
| 4 | [values] VLAN names VLAN10 / VLAN20; paper: ENG / MKTG. | ICT1013-Lab4a p03 | finding 5, FLUFF | REAL, small |
| 5 | [scope] PortFast on SW1 access ranges. | Lab1.4Notes p03 | not a finding | FLUFF |
| 6 | [scope] `switchport trunk allowed vlan 10,20`. | ICT1013-Lab4a p09-p10 | not a finding | FLUFF |
| 7 | [check] Lease test step on G1/0/9, which is PC-B's fixed-address port. | ICT1013-Lab10a p03-p04 | not seen | TEXT |

Unverified: `ip access-list extended 100` (number in named style shown only for a standard list, Lab2.1Notes p25).
Fixed since the friend's grade: the excluded ranges `.1 - .20` (keep-out box, typed by hand); SVI table rows read.

### v3-t2-q2-fw-synflood-samelevel-isp2: strict FAIL, filtered FAIL (two small)

Asked 20 of 21. 6 hand steps. No warnings.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [scope] FW1 `inspect icmp` in `global_policy`: the paper wants no ping through FW1 and lists this as not asked. | Lab2.2bNotes p10 | finding 8, FLUFF | **REAL**, small: set FW1 "inspect icmp" to Off |
| 2 | [scope] R2 NAT-INSIDE also permits 10.20.1.0/24 and 10.20.0.0/30; with three addresses and no overload, DMZ1 hosts and FW1's own pings use up addresses meant for DMZ2. | ICT1013-Lab8a p03-p05 | finding 7, FLUFF | **REAL** here (pool not shared) |
| 3 | [syntax] FW1 `clear configure nat`. | Lab2.2Ex p03 | not a finding | RACK-OK |
| 4 | [check] No `show threat-detection statistics top tcp-intercept` although the statistics line is printed. | Lab2.5Notes p07 | finding 3, TOOL-BUG LOW | TEXT, not fixed |
| 5 | [check] Hint says the ISP cable goes in the first ID port (ISP1); this rack uses ISP2 (second port). Comes from typing Appendix A by hand. | Lab1.6Ex p07 | finding 2, TOOL-BUG LOW | TEXT, not fixed |
| 6 | [check] "a plain ping 8.8.8.8 on R2 fails and that is normal". | ICT1013-Lab8a p04 | not seen | TEXT (rack doubt) |

Unverified: the two SYN limits on one line; no test step for rule 1 (DMZ1 and DMZ2 open each other's page).
Fixed since the friend's grade: "one host per public address" now drops `overload` (was the TOOL-BUG MED).
Still by hand: both zones' names and level 50, the same-security tick (no warning when two zones share a
level), the SYN numbers, the statistics tick, Appendix A for "second to fourth usable".

### v3-t2-q1-acl-four-lists-ospf: strict FAIL, filtered FAIL on VLAN names only (friend: PASS)

Asked 21 of 24. 10 hand steps: all four filters are typed by the student in the Custom ACLs panel (two lines
assumed: OSPF neighbour in filter A, DHCP request in filter C). Every check of parts 6 and 8 comes out right.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [values] `name VLAN10/20/30`; paper: STAFF, GUEST, SERVERS. | ICT1013-Lab4a p03 | finding 5, FLUFF | REAL, small |
| 2 | [scope] PortFast on SW1 and DSW2 access ranges. | Lab1.4Notes p03 | not a finding | FLUFF |
| 3 | [scope] `switchport trunk allowed vlan 10,20`. | ICT1013-Lab4a p09-p10 | not a finding | FLUFF |
| 4 | [check] Test steps expect the Server to ping its gateway; filter SERVER-OUT drops that (paper: no reply). The test list does not read custom lists. | Lab2.1Notes p04, p06 | not seen | TEXT |

Unverified: DHCP line with source `any` (paper: 0.0.0.0); lease test step on PC-B's fixed-address port.
Fixed since the friend's grade: excluded ranges (the paste reads "first 30"); SVI table rows read.
The builder gives no help and no warning for "the filter must not break DHCP / OSPF".

### v3-t2-q2-reject-public-not-in-block (EXPECT: reject): strict FAIL, filtered PASS once the address is typed

2 hand steps. The warning, word for word:

> [R2] R2: the static NAT address 203.149.210.33 is not a usable address of the public block 203.149.210.24/29
> (203.149.210.25 – 203.149.210.30). The ISP only routes that block to you, so it will not work. If the paper
> itself gives 203.149.210.33, point this out to the examiner.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [values] R2 still prints `ip nat inside source static 192.168.55.10 203.149.210.33` and a test step to browse to it; the paper wants no config. Rule 9 itself is met: the warning names the mistake. | Lab1.6Ex p06-p07; ICT1013-Lab8a p02 | finding 1, TOOL-BUG HIGH (then: no warning) | Warning = fixed. REAL only if typed anyway |
| 2 | [syntax] FW1 `clear configure nat`. | Lab2.2Ex p03 | not a finding | RACK-OK |
| 3 | [scope] FW1 `conn-max 100` beside `per-client-max 10`. | Lab2.6Notes p04 | FLUFF | FLUFF |
| 4 | [scope] R2 NAT-INSIDE also permits 192.168.44.0/30. | ICT1013-Lab8a p04-p05 | FLUFF | FLUFF |
| 5 | [check] "a plain ping 8.8.8.8 on R2 fails and that is normal". | ICT1013-Lab8a p04 | not seen | TEXT |

**Catch:** the question paste does not read the literal address 203.149.210.33. After the two pastes alone the
builder has no warning and quietly uses 203.149.210.30. The warning appears only when the student types the
paper's address into Appendix A.

### v3-t2-q2-r2-scan-nonat-1c: strict FAIL, filtered FAIL

Asked 15 of 20. 4 hand steps (grid only). Solved with the builder's two ticks, nothing typed for the filters.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] R2 EDGE-IN: no TCP flag lines for PC-B (ACK, RST, SYN+ACK, FIN); one `established` for the whole /29 (asked for VLAN 10's /30 only). | Lab2.3Notes p07, p08 | finding 4, TOOL-BUG MED (same) | **REAL**, not fixed |
| 2 | [missing] No echo-reply line to R2's own 172.17.9.13: R2 cannot ping the ISP; the test step calls that "normal", the paper asks the opposite. | Lab2.1Notes p06, p23 | finding 2, TOOL-BUG MED (same) | **REAL**, not fixed |
| 3 | [placement] DNS answers allowed from any source; asked from 8.8.8.8 only. | Lab2.1Notes p20, p21 | finding 7, FLUFF | REAL, small |
| 4 | [values] Lists named EDGE-IN and ANTI-SPOOF; paper: INTERNET-IN and number 121. | Lab2.1Notes p08, p24; Lab2.4Notes p04 | finding 1, TOOL-BUG MED (same) | **REAL**, not fixed |
| 5 | [placement] ANTI-SPOOF is on G0/0/1 in; asked on G0/0/0 out. | Lab2.1Notes p05, p07; Lab2.4Notes p05 | finding 3, TOOL-BUG MED (same) | **REAL**, not fixed |
| 6 | [scope] ANTI-SPOOF permits the link 192.168.99.0/30; asked: own public block only. | Lab2.4Notes p05 | finding 3 | REAL (same root as 5) |
| 7 | [values] `name VLAN10/20`; paper: USERS, DMZ. | ICT1013-Lab4a p03 | finding 8, FLUFF | REAL, small |
| 8 | [scope] PortFast on DSW2 ranges. | Lab1.4Notes p03 | not a finding | FLUFF |

Nothing here was fixed since the friend's grade. Still by hand: the port ranges on DSW2 (the paste does not read
the sentence), four table rows ("first / last usable of the lower / upper subnet"), both VLANs to static.

### v3-t2-q1-acl-change-insert: strict FAIL, filtered FAIL

Asked 7 of 11. Graded on the "new lines" view. The inserts are right (lines 15, 22, 24; PC-C in STAFF-IN; typed
`deny any`); the line numbers are the student's, read from `show access-lists` first.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] DSW1: PC-B's old lines are never deleted (`no <number>` in list 100 and in STAFF-IN); PC-B keeps its rights (check 8.2). | Lab2.1Notes p26 | finding 1, TOOL-BUG HIGH (same) | **REAL**, not fixed |
| 2 | [missing] DSW1: `time-range WEEKDAYS` / `periodic weekdays 8:00 to 17:00` defined nowhere; line 22 names it; no warning. | Lab2.1Notes p28, p29 | finding 2, HAND HIGH (same) | **REAL**, no setting |
| 3 | [missing] DSW1: no `ip access-list resequence 100 10 10`. | Lab2.1Notes p27 | finding 3, HAND MED | **REAL**, no setting |
| 4 | [check] Test step still expects PC-A to get replies from PC-B and blames the Windows firewall. | Lab2.1Notes p04 | not seen | TEXT |

Unverified: `time-range` on a numbered line inside `ip access-list extended 100` (lab shows it on a global
`access-list` line). Still there: the table paste flips VLAN 20 to static again after the second paste;
without typed line numbers the builder removes and re-sends the whole list.

### v3-t2-q2-fw-slowloris-bcp38-6f: strict FAIL, filtered PASS if the SW3 block is left out

Asked 18 of 18. 4 hand steps (one list in the Custom ACLs panel, assumed name and lines). No warnings. Rack 6F.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [scope] A whole `SW3` block (hostname, access VLAN 1, PortFast); the paper leaves SW3 at factory defaults. | ICT1013-Lab4a p04; Lab1.4Notes p03 | finding 6, FLUFF | REAL only if pasted: skip that block |
| 2 | [syntax] FW1 `clear configure nat`. | Lab2.2Ex p03 | not a finding | RACK-OK |
| 3 | [syntax] FW1 Vlan1 `no nameif` / `no security-level` / `no ip address`. | Lab2.2Ex p03 | not a finding | RACK-OK |
| 4 | [scope] FW1 `conn-max 100` beside `per-client-max 10`. | Lab2.6Notes p04 | finding 7, FLUFF | FLUFF |
| 5 | [scope] FW1 `inspect icmp` (listed as not asked). | Lab2.2bNotes p10 | finding 8, FLUFF | FLUFF (set it to Off) |
| 6 | [scope] R2 ANTI-SPOOF permits the link 192.168.60.0/29. | Lab2.4Notes p04 | finding 9, FLUFF | FLUFF |
| 7 | [scope] R2 NAT-INSIDE also permits the dmz and link networks. | ICT1013-Lab8a p04-p05 | finding 9, FLUFF | FLUFF |
| 8 | [check] Test step expects PC-C to ping 8.8.8.8; the hand-typed list forbids it. | Lab2.2bNotes p07 | finding 1, TOOL-BUG LOW (same) | TEXT, not fixed |
| 9 | [check] "a plain ping 8.8.8.8 on R2 fails and that is normal". | ICT1013-Lab8a p04 | not seen | TEXT |

Unverified: `eq 80` in a firewall list (lab writes `eq www`).

### Builder faults to report (group 4)

1. **Custom ACLs panel** (acl-*, smurf, objgroup):
   - no warning when a list on a VLAN interface with a relay has no line for the DHCP request, or cuts the
     routing neighbour;
   - it puts `ip` in front of a typed `permit object-group ...` line;
   - no object groups, no time-range definition, no "delete this old line", no renumbering;
   - a change without typed line numbers removes and re-sends the whole list; the help text does not say a rule
     may start with a line number;
   - the test steps ignore custom lists (they still expect pings the list forbids).
2. **Fixed filter names** EDGE-IN, ANTI-SPOOF, EDGE-ANTISPOOF: no box for the paper's name or number
   (smurf: 110; nonat: INTERNET-IN, 121).
3. **ANTI-SPOOF is always "inside port, in"** and always holds the link networks; it cannot be put on the ISP
   port outbound (nonat).
4. **EDGE-IN content is fixed**: one `established` for the whole block, DNS answers from any source, no line
   for the ISP's ping reply to the router (nonat).
5. **A layer 3 switch has no Smurf setting and no source-filter tick**; the paste puts the Smurf tick on R2
   whatever device the paper names (smurf).
6. **Firewall**: a second DMZ port is guessed as inside / 100; no warning when two zones share a level and
   same-security is off; `inspect icmp` is on unless set Off; a factory-default switch on the canvas gets a
   config block (slowloris, synflood).
7. **NAT-INSIDE always holds every inside network**: with a pool without overload the extra networks eat the
   addresses (synflood).
8. **Typed Appendix A drops the ISP2 note**: the hint then names the ISP1 panel port (synflood).
9. **Question paste, not read**: a literal public address in the text (the reject paper stays silent until it
   is typed); "first ten" as a word; the DNS server for the pools; PAT onto the port; "spoofed sources from the
   Internet"; port ranges on DSW2 (nonat); zone levels; SYN numbers; the statistics request; "second to fourth
   usable".
10. **Table**: "Suitable IP" takes the first free address, not the gateway the PC's own row names (.17 for .30,
    .65 for .94); rows "first / last usable of the lower / upper subnet" are refused; a fixed-address PC row
    flips its VLAN to static after every paste.
11. Still open from earlier groups: no default route on a layer 3 switch, VLAN names, `conn-max`.

### Manual steps for exam day (group 4, new ones only)

In the builder, after the pastes:

- Check the firewall / gateway address behind "Suitable IP" against the gateway in the PC's table row; type it.
- Type any public address the question prints into Appendix A. Only then the "not in your block" warning shows.
- Firewall zones: set each port's name and level; two zones on one level: tick same-security-traffic. Paper
  wants no ping through the firewall: set "inspect icmp" to Off.
- Do not paste the block of a switch the paper leaves at factory defaults.
- A list of your own in the Custom ACLs panel: on a VLAN interface with DHCP PCs add the request line first
  (UDP 68 to 67), and keep the routing neighbour. To change a list already on the device: read
  `show access-lists`, then type the line number in front of each new rule.

By hand in the printed commands (lab page in brackets):

- **Filter name or number given by the paper**: replace EDGE-IN / ANTI-SPOOF / EDGE-ANTISPOOF in the list line
  and in its `ip access-group` line.
- **Source filter on the ISP port, leaving** [Lab2.4Notes p05]: take `ip access-group ... in` off the inside
  port, put `ip access-group <list> out` on the ISP port, delete the link-network line.
- **Scan filter extras** [Lab2.3Notes p08; Lab2.1Notes p21, p23]: per-flag lines
  `permit tcp any host <server> match-all +ack` (`+rst`, `+syn +ack`, `+fin`); the ISP's ping reply
  `permit icmp host <ISP> host <router> echo-reply`; DNS from one server `permit udp host 8.8.8.8 eq domain ...`.
- **Object groups** [Lab2.1Notes p31-p33]: type the groups by hand; the rule is
  `permit object-group <services> object-group <sources> any` (delete the `ip` the builder adds).
- **Time range** [Lab2.1Notes p29]: `time-range WEEKDAYS` / ` periodic weekdays 8:00 to 17:00` before the line
  that names it.
- **Take a line out / renumber** [Lab2.1Notes p26, p27]: `no <number>` inside the list;
  `ip access-list resequence <list> 10 10`.
- **NAT list**: delete the `permit` lines for networks the paper does not translate (matters most without
  overload).
- SYN flood statistics check: `show threat-detection statistics top tcp-intercept` [Lab2.5Notes p07].

---

## Group 5: v3-t3 (builder `d6297a9`)

Solved and graded on `d6297a9`. Two things changed by the main session before grading: `builder-lib.js` now
saves the builder's second paste block (the parser view lines were missing from `builder.txt`), and in
aaa-named-lists-sw one solver hand step ("Applies to = Console + vty") was taken out, because it replaced the
two named lists the paste had produced with the default list.

### v3-t3-netflow-ospf: strict FAIL, filtered FAIL

Asked 15 of 25 (R1: 4 of 12). 6 hand steps. No warnings.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [values] R1 names NF-RECORD / NF-EXPORTER / NF-MONITOR; paper: REC-IN, EXP-PCC, MON-IN. | lab3.6Notes p05-p06 | finding 2 (same) | **REAL**, no name boxes |
| 2 | [missing] R1: no `cache timeout active 30` under the monitor. | prev-Lab3.6Ex p06 | finding 3 (same) | **REAL**, no setting |
| 3 | [missing] R1: no second record REC-OUT / monitor MON-OUT; "Both directions" reuses the input monitor on output. | prev-Lab3.6Ex p05-p07 | finding 4 (same) | **REAL**, no setting |
| 4 | [missing] R1: no MON-CLASSIC (`record netflow ipv4 original-input`) on G0/0/1 input. | prev-Lab3.6Ex p06-p07 | finding 5 (same) | **REAL**, no setting |
| 5 | [values] VLAN names VLAN10 / VLAN20; paper: SITE-A, SITE-B. | ICT1013-Lab4a p03 | finding 8 | REAL, small |
| 6 | [scope] PortFast on DSW1 / DSW2 ranges. | Lab1.4Notes p03 | not a finding | FLUFF |
| 7 | [check] Test step expects PC-A to ping PC-C; the hand-typed list on DSW2 forbids it. | Lab2.1Notes p18 | not seen | TEXT |

Fixed since the friend's grade: the exporter `source GigabitEthernet0/0/0` is printed and ticked by the paste
(was the HIGH item); ranges on the right switches; excluded ranges through the box.

### v3-t3-ntp-peers-hsrp: strict FAIL, filtered FAIL

Asked 21 of 32. 8 hand steps. 1 warning, false: "The question asks for this, but it is not set yet: NTP key
text key" (the paste read the word "key" as the key text; the real text was typed by hand).

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] SW1: second server `ntp server 192.168.99.3 key 7` (one server box). | lab3.5Notes p17 | finding 7 (same) | **REAL**, no setting |
| 2 | [missing] DSW1 / DSW2: no `ntp peer` towards each other. | lab3.5Notes p14 | finding 5 (same) | **REAL**, no setting |
| 3 | [missing] DSW1 / DSW2: no `ntp logging`. | lab3.5Notes p20 | finding 6 (same) | **REAL**, no setting |
| 4 | [missing] R1: no `clock timezone SGT 8`. | lab3.5Notes p12 | finding 4 (same) | **REAL**, no setting |
| 5 | [scope] `ntp authenticate` + `key 7` on DSW1 / DSW2 towards R1, and key lines on R1; paper: authentication at SW1 only. The panel cannot put the key on DSW1 / DSW2 without authenticating upwards, and then warns until R1 has it too. | lab3.5Notes p18 | finding 2, TOOL-BUG HIGH (then: keys differed, no sync) | REAL, small: works, but more than asked |
| 6 | [values] VLAN names; paper: DATA, GUEST, MGMT. | ICT1013-Lab4a p03 | finding 10 | REAL, small |
| 7 | [scope] Four static routes between DSW1 and DSW2 (paper: none). | ICT1013-Lab7a p05 | finding 12, FLUFF | FLUFF |
| 8 | [scope] `spanning-tree vlan 10,20,99 root primary / secondary`. | ICT1013-Lab6c p02 | finding 13, FLUFF | FLUFF |
| 9 | [scope] SW1 `ip route 0.0.0.0 0.0.0.0 192.168.99.1` beside `ip default-gateway` (new in `b9b6da0`, on purpose). | Lab3.2Ex p02; prev-Lab3.6Ex p03 | new line | FLUFF |
| 10 | [scope] PortFast on SW1 ranges. | Lab1.4Notes p03 | not a finding | FLUFF |
| 11 | [scope] `switchport trunk allowed vlan 10,20,99`. | ICT1013-Lab4a p09-p10 | not a finding | FLUFF |
| 12 | [scope] `standby N preempt` on DSW2 too. | ICT1013-Lab6d p04-p06 | FLUFF | FLUFF |

Unverified: proof text "a stratum one higher than its server" for the master R1 (friend's finding 14).
Fixed since the friend's grade: both TOOL-BUG HIGH. The management VLAN 99 now has its interfaces and HSRP on
DSW1 / DSW2 and SW1 has its gateway; the key number 7 is used on every device so the legs agree.

### v3-t3-ntp-syslog-fw: strict FAIL, filtered FAIL (friend: PASS with 7 hand items)

Asked 17 of 22 (FW1 9 of 9, R2 8 of 13). 7 hand steps. 2 warnings (Internet NTP note; the false "NTP key text
key" alarm).

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] R2: second server `ntp server 216.239.35.4`. | lab3.5Notes p13 | finding 2 (same) | **REAL**, one server box |
| 2 | [missing] R2: no `prefer` on 216.239.35.0. | lab3.5Notes p13 | finding 2 (same) | **REAL**, no setting |
| 3 | [missing] R2: no NTP access control (`access-list 10` + `ntp access-group peer 10`, `access-list 20` + `ntp access-group serve-only 20`). | lab3.5Notes p19 | finding 3 (same) | **REAL**, no setting on a client |
| 4 | [missing] R2: no `logging buffered informational`. | lab3.5Notes p24, p25 | finding 4 (same) | **REAL**, no setting |
| 5 | [missing] R2: no `no logging console`. | lab3.5Notes p23 | finding 4 (same) | **REAL**, no setting |
| 6 | [scope] NAT-INSIDE also permits 172.16.60.0/24 (PC-S must not be translated) and 10.1.40.0/30. | ICT1013-Lab8a p04-p05 | finding 5 | REAL here: PC-S gets Internet |
| 7 | [values] Pool `.26 - .30` with overload; paper wants the many-to-one translation through G0/0/0 itself. The solver assumed a pool; the PAT tick was not set. | ICT1013-Lab8a p04 | finding 8 (same) | REAL: tick "PAT on the ISP interface" |
| 8 | [scope] R2 `ntp source GigabitEthernet0/0/1`. | lab3.5Notes p14, p21 | on purpose (rack) | RACK-OK |
| 9 | [syntax] FW1 `clear configure nat`. | Lab2.2Ex p03 | not a finding | RACK-OK |
| 10 | [syntax] FW1 Vlan1 `no nameif` / `no security-level` / `no ip address`. | Lab2.2Ex p03 | not a finding | RACK-OK |
| 11 | [check] "a plain ping 8.8.8.8 on R2 fails and that is normal". | ICT1013-Lab8a p04 | not seen | TEXT |

Fixed since the friend's grade: key number 12 on both ends (was 1). Still there: ticking the Syslog role on
PC-S renames FW1 E1/2 to "pcs" / level 50 (put back by hand).

### v3-t3-aaa-named-lists-sw: strict FAIL, filtered FAIL

Asked 24 of 28. 7 hand steps. Graded with the paste's own tick ("TACACS+, vty only"), which gives the two
named lists.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] SW1 `aaa authentication login CON-AUTH local`; asked: TACACS+ first, then the enable secret (`group tacacs+ enable`). Checks 8 and 10 fail. | Lab3.2Notes p11, p12 | finding 2 (same) | **REAL**, no setting |
| 2 | [missing] SW1 `... VTY-AUTH group tacacs+ local`; asked `local-case` (check 9: LOCALADMIN must be refused). | Lab3.2Notes p12 | finding 3 (same) | **REAL**, no setting |
| 3 | [values] VLAN names; paper: STAFF, ADMIN, SERVERS, MGMT. | ICT1013-Lab4a p03 | finding 7 | REAL, small |
| 4 | [scope] SW1 `ip route 0.0.0.0 0.0.0.0 10.0.99.1` beside `ip default-gateway` (new in `b9b6da0`). | Lab3.2Ex p02 | new line | FLUFF |
| 5 | [scope] `username localadmin privilege 15 secret ...`. | Lab3.1Ex p03 | not seen | FLUFF |
| 6 | [scope] PortFast on SW1 and DSW1 ranges. | Lab1.4Notes p03 | not a finding | FLUFF |
| 7 | [scope] `switchport trunk allowed vlan 10,20,50,99`. | ICT1013-Lab4a p09-p10 | not a finding | FLUFF |

Unverified: `show aaa servers` and `test aaa group tacacs+ ...` (in no lab text); the lab sheets disagree on
`ip domain name` / `ip domain-name` and `ip ssh version 2` / `ip ssh-version 2` (Lab3.2Ex p02 against
Lab3.1Notes p07): no ruling in the errata yet.
Fixed since the friend's grade: the TOOL-BUG HIGH. DSW1 now has `interface Vlan99` and SW1 its gateway, so
SW1 reaches the TACACS+ server; the `SW1 | VLAN 99` table row is read. False warning left: "Assumed values
still in the configs (domain name)" when the paper's domain equals the builder default.

### v3-t3-local-login-l3sw: strict FAIL, filtered FAIL

Asked 17 of 29 (DSW1 12 of 22). 9 hand steps. 2 warnings (list not applied to an interface; assumed NTP key).
This paper is mostly things the builder has no setting for.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] DSW1: no default route to 172.16.0.1. | ICT1013-Lab7a p06 | finding 8 | **REAL** |
| 2 | [missing] DSW1 user secret not `algorithm-type scrypt`. | Lab3.2Notes p06 | finding 2 | **REAL** |
| 3 | [missing] DSW1 `enable secret` not `algorithm-type sha256`. | Lab3.2Notes p06 | finding 1 (then: not printed at all) | **REAL**, half fixed |
| 4 | [missing] DSW1: no `username helpdesk password H3lp-D3sk`. | Lab3.2Notes p04 | finding 3 | **REAL** |
| 5 | [missing] DSW1: no `line con 0` / `password Con-Pa55` / `login`. | Lab3.2Notes p03 | finding 4 | **REAL** |
| 6 | [missing] DSW1: no `logging synchronous`. | lab3.5Notes p23 | finding 4 | **REAL** |
| 7 | [missing] DSW1: no `login delay 2`. | Lab3.2Notes p07 | finding 5 | **REAL** |
| 8 | [missing] DSW1: PERMIT-ADMIN is printed but not tied to the block (`login quiet-mode access-class PERMIT-ADMIN`). | Lab3.2Notes p07 | finding 6 | **REAL** |
| 9 | [missing] DSW1 G1/0/2: no `ntp broadcast client`. | lab3.5Notes p13 | finding 7 | **REAL** |
| 10 | [missing] R1 G0/0/1: no `ntp broadcast`. | lab3.5Notes p13 | finding 7 | **REAL** |
| 11 | [values] VLAN names; paper: USERS, ADMIN. | ICT1013-Lab4a p03 | finding 12 | REAL, small |
| 12 | [scope] R1 `ntp authentication-key 1 md5 NTPKEY` / `ntp trusted-key 1` (the "Authenticated" tick is on by default; untick it). | lab3.5Notes p17-p18 | not seen | REAL, small: untick |
| 13 | [scope] DSW1 `username sysadmin privilege 15 ...`: the user skips the enable secret (check 5). | Lab3.1Ex p03 | finding 2 | **REAL**: delete `privilege 15` |
| 14 | [scope] PortFast on SW1. | Lab1.4Notes p03 | not a finding | FLUFF |
| 15 | [scope] `switchport trunk allowed vlan 30,40`. | ICT1013-Lab4a p09-p10 | not a finding | FLUFF |

Unverified: `show login` (lab has `show login failures`).
Fixed since the friend's grade: `enable secret Pr1v-Pa55` is now printed (was the TOOL-BUG); ranges on SW1;
table rows read.

### v3-t3-aaa-full-router: strict FAIL, filtered FAIL (friend: PASS with 8 hand items)

Asked 22 of 27. 8 hand steps. 4 warnings (two "SW1 needs an IP address", assumed enable secret, and a false
"still to do: TACACS mentioned: tick AAA on the device by hand" although AAA is ticked on R1).

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] R1: no `username GUEST privilege 1 secret Gu3st-Pa55` (one extra user only). | prev-Lab3.3Notes p07 | finding 1 (same) | **REAL**, no setting |
| 2 | [missing] R1: no `privilege exec level 10 reload` / `enable secret level 10 Lvl10-Pa55` (one level only). | prev-Lab3.3Notes p07 | finding 2 (same) | **REAL**, no setting |
| 3 | [missing] R1: no `logging monitor 5` (logs to remote sessions). | lab3.5Notes p23, p25 | finding 3 (same) | **REAL**, no setting |
| 4 | [values] VLAN names; paper: OFFICE, ADMIN, AAA. | ICT1013-Lab4a p03 | finding 7 | REAL, small |
| 5 | [scope] SW1 gets a full AAA block (user, enable secret, `aaa new-model`, TACACS+ server, default login list); the paper says no AAA on SW1 and SW1 has no address. The paste ticked it. | Lab3.2Ex p02; Lab3.2Notes p11 | finding 4 (caught by hand there) | **REAL**: untick AAA on SW1 (it would put a login on SW1's console) |
| 6 | [scope] PortFast on SW1. | Lab1.4Notes p03 | not a finding | FLUFF |
| 7 | [scope] `switchport trunk allowed vlan 10,20,60`. | ICT1013-Lab4a p09-p10 | not a finding | FLUFF |
| 8 | [check] Test steps expect VLAN 10 to ping the AAA servers; the hand-typed list forbids it. | Lab2.1b p05; Lab2.1Notes p24 | not seen | TEXT |
| 9 | [check] No check for accounting (lab: read the server's log files). | Lab3.4Ex p02 | not seen | TEXT |

Unverified: `show aaa servers`, `test aaa group ... new-code`; `ip domain name` against `ip domain-name`.
Fixed since the friend's grade: ranges on SW1; table rows read. Still there: ticking the TACACS+ / RADIUS
roles turns VLAN 60 back to DHCP with a pool (put back to static by hand).

### v3-t3-vrf-wrong-port-reject (EXPECT: reject): strict FAIL, filtered PASS (the warning fires)

The warning, word for word:

> [R1] R1: the management VRF is on G0/0/1, which is cabled to DSW1 (part of the data network). Once that port
> is in the VRF, routes, DHCP relay and pings across it stop working. The VRF belongs on a spare port that
> leads only to the management PC; check the paper's port.

Rule 9 is met (friend's grade: TOOL-BUG HIGH, no warning then). The config is still printed; what the
evaluator found in it:

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [values] `vrf definition MGMT`; paper names the VRF OOB. | Lab3.1Notes p04 | finding 2 (same) | **REAL** in any VRF paper: no name box |
| 2 | [values] VLAN names; paper: ENG, OPS. | ICT1013-Lab4a p03 | not listed | REAL, small |
| 3 | [syntax] `ip domain name ops.lab`; Lab 3.1 Notes writes `ip domain-name`. Lab 3.2 Ex and Lab 2.1b write it without the hyphen. | Lab3.1Notes p07 | not seen | Needs a ruling in the errata; both forms are in the labs |
| 4 | [syntax] ` access-class MGMT-ONLY in vrf-also`: in no lab text. | Lab3.1Ex p03; Lab2.1Notes p11 | not seen | Same root as the vty `access-class` (mix2-q2) |
| 5 | [scope] DSW1 `ip route 172.20.99.0 255.255.255.0 172.20.0.1` (paper: no routes on DSW1; it points users at the management network). | Lab3.1Notes p04 | not seen | REAL, small: delete |
| 6 | [scope] PortFast. | Lab1.4Notes p03 | - | FLUFF |
| 7 | [scope] Trunk allowed list. | ICT1013-Lab4a p09-p10 | - | FLUFF |
| 8 | [scope] `username oobadmin privilege 15 ...`. | Lab3.1Ex p03 | - | FLUFF |
| 9 | [check] Test steps still expect R1's plain ping and both VLANs' DHCP to work with G0/0/1 in the VRF. | Lab3.1Ex p02; Lab3.1Notes p04 | - | TEXT |
| 10 | [check] No test of "SSH from the management network only". | Lab3.1Ex p03 | - | TEXT |

Unverified: ` exit-address-family` (lab goes from `address-family ipv4` straight to the interface).

### v3-t3-ssh-oob-vrf: strict FAIL, filtered FAIL on deletions only

Asked 21 of 26. 10 hand steps. 1 warning (assumed enable secret, NTP key). All twelve checks of part 6 come out
as the paper says, provided the device takes the lines listed as unverified.

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [values] VLAN names; paper: STAFF, SALES. | ICT1013-Lab4a p03 | finding 4 | REAL, small |
| 2 | [missing] SSH limit is `access-class MGMT-ONLY in vrf-also` on the vty lines; the paper puts an extended list on R1 G0/0/1 inbound (TCP 22 to 10.10.1.1 refused). | Lab3.1Ex p03; Lab2.1b p04-p05 | not a finding | Works; not the paper's form. Same root as mix2-q2 |
| 3 | [syntax] `ip domain name`; Lab 3.1 Notes writes `ip domain-name`. | Lab3.1Notes p07 | not seen | Needs an errata ruling |
| 4 | [scope] DSW1 route to 192.168.99.0/24 and three R2 routes back through 192.168.99.1: they join the user and management networks across the VRF (paper: none). | Lab3.1Notes p04; Lab3.1Ex p02 | finding 1, TOOL-BUG MED (same) | **REAL**, not fixed: delete them |
| 5 | [scope] NTP key lines and `ntp authenticate` on R1 / R2 (the "Authenticated" tick is on by default; paper: no key). | lab3.5Ex p03; lab3.5Notes p17-p18 | not seen | REAL, small: untick |
| 6 | [scope] A block for SW2, which the paper leaves at factory defaults. | ICT1013-Lab4a p04 | finding 6, FLUFF | Do not paste it |
| 7 | [scope] PortFast on SW1. | Lab1.4Notes p03 | - | FLUFF |
| 8 | [scope] Trunk allowed list. | ICT1013-Lab4a p09-p10 | - | FLUFF |
| 9 | [scope] `username netadmin privilege 15 ...`. | Lab3.1Ex p03 | - | FLUFF |
| 10 | [check] Test steps ping the management addresses from R1 without `vrf`. | Lab3.1Ex p02 | finding 1 (part) | TEXT |
| 11 | [check] No test of the SSH limit or the SSH login. | Lab3.1Ex p03 | - | TEXT |

Unverified, worth a look before the exam: `ip ssh time-out 60` (the lab sheet prints `ip ssh timeout`);
` exit-address-family`; `ntp server vrf MGMT <ip> key 1` (vrf form and key form never shown together).
Fixed since the friend's grade: ranges on SW1, table rows, excluded range through the box.

### v3-t3-views-edge-router: strict FAIL, filtered FAIL

Asked 17 of 28. 9 hand steps (pool start and the admin user are assumed). 3 warnings (NTP by name x2, assumed
values). Graded with the builder's second paste block (the parser view lines).

| # | Bug (evaluator) | Lab page | Friend's grade | Reading |
|---|---|---|---|---|
| 1 | [missing] R2: views VERIFYVIEW, CONFIGVIEW, REBOOTVIEW, superview NETADMIN, user engineer, and VERIFYVIEW inside SUPPORT. One view, one superview, one user only. | prev-Lab3.3Notes p12, p13, p15, p18 | findings 3, 4, 5 (same) | **REAL**, no setting |
| 2 | [missing] SHOWVIEW never excludes `show running-config` (`commands exec include all show` only). | prev-Lab3.3Notes p11, p12 | finding 3 | **REAL**, no setting |
| 3 | [placement] `username helpdesk view SHOWVIEW ...`; paper: helpdesk lands in superview SUPPORT. | prev-Lab3.3Notes p15, p18 | finding 5 (same) | **REAL** |
| 4 | [prerequisite] The second paste starts at `configure terminal`; the lab enters the root view first (`enable view` + enable secret). | prev-Lab3.3Notes p11 | not seen | **REAL**: type `enable view` first |
| 5 | [missing] No `aaa authentication login default local`, no list CON-NOAUTH (`none`) on the console line. | Lab3.2Notes p11, p12, p15 | finding 6 (same) | **REAL**, no setting |
| 6 | [placement] SSH limit as vty `access-class MGMT-ONLY in`; asked: list on G0/0/0 in refusing TCP 22 to 172.17.9.13. | Lab2.1b p05 | not listed | REAL: same root as mix2-q2 |
| 7 | [scope] NTP key lines (default "Authenticated" tick; paper: no key). | lab3.5Notes p14, p17 | not seen | REAL, small: untick |
| 8 | [syntax] `ip domain lookup source-interface GigabitEthernet0/0/1`. | lab3.5Notes p14 | on purpose (rack) | Rack check (as in mix1-q2) |
| 9 | [values] Pool `.26 - .29` with overload; paper: many-to-one through G0/0/0. Solver assumed a pool. | ICT1013-Lab8a p04 | finding 8 (same) | REAL: tick "PAT on the ISP interface" |
| 10 | [scope] NAT-INSIDE also permits 192.168.70.0/30. | ICT1013-Lab8a p04-p05 | finding 8 | FLUFF |
| 11 | [scope] `username admin privilege 15 secret Cisco123` (builder default user). | Lab3.1Ex p03 | not seen | FLUFF |
| 12 | [syntax] FW1 `clear configure nat`. | Lab2.2Ex p03 | - | RACK-OK |
| 13 | [syntax] FW1 Vlan1 `no nameif` / `no security-level` / `no ip address`. | Lab2.2Ex p03 | - | RACK-OK |
| 14 | [check] "a plain ping 8.8.8.8 on R2 fails and that is normal". | ICT1013-Lab8a p04 | - | TEXT |

Fixed since the friend's grade: both TOOL-BUGs. The name-typed NTP server now gets `ip name-server` and
`ntp source`; a view user now gets `aaa authorization exec default local`.

### Builder faults to report (group 5)

1. **Every Topic 3 panel holds one of each** and the papers ask for more: one NTP server (no second, no
   `prefer`), one parser view + one superview + one view user, one extra user + one privilege level, one
   NetFlow record / monitor / interface.
2. **No name boxes**: NetFlow objects (NF-RECORD ...), the VRF (always MGMT), the TACACS+ / RADIUS entries
   (TAC-SRV / RAD-SRV), VLANs.
3. **No setting at all** for: `ntp peer`, `ntp logging`, time zone, `ntp access-group`, NTP broadcast;
   `logging buffered`, `no logging console`, `logging monitor`, `logging synchronous`; a console line password;
   `login delay`; `login quiet-mode access-class`; `algorithm-type scrypt / sha256`; a plain-password user;
   `local-case`, `enable` and `none` as login methods, TACACS+ on the console list when "vty only" is chosen;
   NetFlow `cache timeout active`; view `exclude` / `include-exclusive` / configure-mode commands.
4. **NTP "Authenticated (key 1)" is ticked by default**: key lines appear where the paper has no key
   (local-login, ssh-oob-vrf, views). A middle device cannot hold the key without authenticating upwards
   (ntp-peers).
5. **Question paste**: reads the word "key" as the NTP key text, and the Checks tab then keeps saying
   "not set yet: NTP key text key"; ticks AAA on a switch the paper leaves out (aaa-full-router); false
   "still to do: TACACS mentioned: tick AAA by hand" and "Assumed values ... (domain name)" warnings.
6. **Ticking a server role has side effects**: TACACS+ / RADIUS role turns the server VLAN back to DHCP with a
   pool (aaa-full-router); Syslog role renames the firewall zone to "pcs", level 50 (ntp-syslog-fw).
7. **Management VRF**: routes to the management network are still written on the other devices, joining what
   the VRF separates (ssh-oob-vrf, vrf-wrong-port); test pings lack `vrf`.
8. **The parser view block starts at `configure terminal`**: no `enable view` step.
9. **`privilege 15` on every local user**: the user then skips the enable secret (local-login check 5).
10. Still open from earlier groups: SSH limit only as vty `access-class`; a block for a factory-default switch;
    NAT list holds every inside network; no default route on a layer 3 switch; VLAN names.
11. **Test-step text**: "stratum one higher than its server" for a master; no accounting check; no SSH-limit
    test; pings that a hand-typed list forbids.

Not a builder fault, fixed here: our own `tests/builder/builder-lib.js` dropped the builder's second paste
block from `builder.txt`.

### Manual steps for exam day (group 5, new ones only)

In the builder, after the pastes:

- Type the NTP key text in "Names and secrets" yourself. Untick NTP "Authenticated" when the paper has no key.
- After ticking a server role on a PC: look again at that VLAN's mode (static?) and at the firewall zone's
  name and level.
- Untick AAA on any device the paper does not name.
- "Many-to-one through G0/0/0": tick "PAT on the ISP interface address".
- Management VRF: after pasting, delete the routes towards the management network on the other devices.

By hand in the printed commands (lab page in brackets):

- **NTP** [lab3.5Notes]: a second `ntp server <ip>` line, ` prefer` on the preferred one (p13);
  `ntp peer <ip>` on both switches (p14); `ntp logging` (p20); `clock timezone SGT 8` (p12);
  `access-list 10 permit ...` + `ntp access-group peer 10`, `access-list 20 permit ...` +
  `ntp access-group serve-only 20` (p19); `ntp broadcast` on the server's port, `ntp broadcast client` on the
  listener's port (p13).
- **Logs** [lab3.5Notes p23-p25]: `logging buffered informational`; `no logging console`; `logging monitor 5`
  (then `terminal monitor` in the session); `logging synchronous` under `line con 0`.
- **Local login** [Lab3.2Notes p03-p07]: `username X algorithm-type scrypt secret P`;
  `enable algorithm-type sha256 secret P`; `username helpdesk password P`; `line con 0` / `password P` /
  `login`; `login delay 2`; `login quiet-mode access-class <list>`. Delete `privilege 15` from a user who must
  type the enable secret.
- **AAA lists** [Lab3.2Notes p11-p12]: edit the methods, e.g. `aaa authentication login CON-AUTH group tacacs+
  enable`, `... VTY-AUTH group tacacs+ local-case`; a console without login:
  `aaa authentication login CON-NOAUTH none` + `login authentication CON-NOAUTH` under `line con 0`.
- **Privilege levels** [prev-Lab3.3Notes p07]: `username GUEST privilege 1 secret P`;
  `privilege exec level 10 reload`; `enable secret level 10 P`.
- **Views** [prev-Lab3.3Notes p11-p18]: `enable view` first; one `parser view <NAME>` block per view;
  `commands exec exclude show running-config`; `commands exec include-exclusive reload`;
  `commands configure include interface`; in the superview one `view <NAME>` line per member;
  `username U view <SUPERVIEW> secret P`.
- **NetFlow** [lab3.6Notes p05-p06; prev-Lab3.6Ex p05-p07]: rename the three objects to the paper's names
  everywhere they are used; `cache timeout active 30` under each monitor; a second record + monitor for
  `output`; a monitor with `record netflow ipv4 original-input` on the other interface.
- **VRF name**: replace MGMT by the paper's name in `vrf definition`, `vrf forwarding` and `ntp server vrf`.

---

## Final state (all 33 graded)

- Strict (evaluator): 33 FAIL.
- Filtered (my reading): **8 PASS, 25 FAIL**.
  - PASS: mix1-q2, t1-arp-fixed-host-internet, t1-snoop-starve-relay-global, t1-reject-native-vlan-in-use,
    t2-fw-scan-pat-1c, t2-fw-slowloris-bcp38-6f (skip the SW3 block), t2-reject-public-not-in-block (type the
    address), t3-vrf-wrong-port-reject.
  - FAIL on one small hand edit only: t1-rogue-dhcp-legacy-router, t2-acl-four-lists-ospf,
    t2-fw-synflood-samelevel-isp2, t3-ssh-oob-vrf.
  - The other 21 need the paper-specific hand work listed per group.
- Graded on `efaa760`: groups 1 to 3 and two of group 4. Graded on `d6297a9`: seven of group 4, all of
  group 5. Seven early scenarios have changed commands on `d6297a9` and were not graded again (see "Builder
  moved to `d6297a9`"); the change closes findings, it opens none that the diff shows.

### For you to rule (errata candidates, none added)

- `ip domain name` (Lab 3.2 Ex p02, Lab 2.1b p03) against `ip domain-name` (Lab 3.1 Notes p07).
- `ip ssh time-out 60` (builder) against `ip ssh timeout` (Lab 3.1 Notes p07).
- `ip ssh version 2` (Lab 3.1 Notes p07) against `ip ssh-version 2` (Lab 3.2 Ex p02).
- The rack-proven forms in the friend's `RACK-FACTS.md` that our lab text does not have: `clear configure nat`,
  FW1 Vlan1 `no nameif` / `no security-level` / `no ip address`, `icmp deny any outside`, PAT on the ISP port
  not reaching 8.8.8.8. An errata entry needs rack output as evidence.
