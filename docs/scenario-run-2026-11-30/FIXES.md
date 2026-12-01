# Scenario run and fixes, Mon 30 Nov 2026 (evening)

## The run
- 46 practice scenarios (a friend's set) plus the photo of the ICT1013 Rack 6E Question 1.
- 6 builder agents drove the tool as a student would. They read only the question parts, pasted the question and table, and recorded their hand steps.
- 6 grader agents (on another model) graded each output against the paper, the lab text and RACK-FACTS.md.
- Before the fixes: 16 PASS and 30 FAIL. Most FAILs were invented papers asking for things no past paper asks: object groups, time ranges, several parser views, renamed NetFlow objects, L3 EtherChannel.
- Per-scenario files: `solutions/<name>/` holds builder.txt, notes.md and grade.md. Outputs after the fixes are in `after-fix/`.

## Fixes made (approved: groups A and B)
1. **Question paste: port ranges went on the wrong switch.**
   - The range now goes to the switch named next to it: inside "(VLAN 10, SW1 ports ...)", between the range and its VLAN, after it in the same sentence ("... on access switch SW1"), or just before it ("On SW1 and on SW2, ports ...").
   - "or G1/0/11 - 20 (VLAN 20)" without the word "port" is read too.
   - If the tool still has to guess, it says which switch it chose.
   - `rangetest.js` compares the paste against every scenario's answers: before, 8 matched and 22 were wrong or incomplete; after, 23 match and none are on the wrong switch. The remaining differences are single ports or ranges the paper gives in parts 2 and 3.
2. **New warning:** a PC port range that covers a cabled uplink, or a port with a typed address (the range used to turn the trunk or routed link into an access port silently).
3. **NTP server typed as a name** (0.sg.pool.ntp.org) on the edge router.
   - It is now treated as an Internet source: no `ntp authenticate`, no key on the line, `ntp source <inside port>`, `ip name-server`, and `ip domain lookup source-interface <inside port>`.
   - It comes with a warning to use an IP address if the name does not resolve. A name typed on any other device gets a warning to type the IP.
4. **Typed Appendix A** is no longer reset when the next question ("Rack 1C ...") is pasted.
5. **NAT fallback to PAT on the ISP interface** (no public block known) now gives the rack warning. With interface PAT, the test steps no longer promise `ping 8.8.8.8` or pool addresses.
6. **`DSW1 | VLAN 10 | IP | mask` table rows** now set that SVI's address, and the VLAN gateway if it is still empty. A `SW1 | VLAN 99 | IP` row fills the switch's management VLAN and IP.
7. **DHCP keep-out addresses.**
   - Each VLAN row on the Addresses step has a "DHCP keep out" box (`.1-.10, .250-.254, first 20` or full addresses). Its addresses are added to `ip dhcp excluded-address`.
   - The question paste fills the box from "the addresses X to Y are kept / reserved / not handed out" and "the first N addresses ... are not handed out".
8. **More question wording is recognised:**
   - "functions as / acts as / is the DHCP server"
   - "recover automatically / by itself after N seconds"
   - "spoofed source addresses from the Internet" (bogon list in on the edge router)
   - "port must stay up ... logged" (violation restrict)
   - NTP key number and key text
9. **`violation restrict` / `protect` is now printed on IP + MAC spoofing ranges** (it used to be printed only with MAC flooding).
10. **NTP key number box** in "Names and secrets", next to the NTP key text. It is used on every `ntp authentication-key`, `trusted-key` and `server ... key` line.
11. **Warnings for planted mistakes:**
    - A native VLAN that is in use. The native lines then do not rename that VLAN, and the duplicate in the allowed list is gone.
    - A static NAT or pool address outside the typed public block.
    - A management VRF on a port that carries the data network.
12. **Test steps:** "PC in VLAN a pings the static PC in VLAN b" (e.g. PC-A pings PC-B).
13. **"Rack1C-Time" no longer reads as "Rack 1C".**

## Regression
- All older test scripts (tests, scen, hosts, fwt3, fix1130, set4tbl, py8, audfix, roas, aud2, ospf, ec, usable, nonat, upd, xfix, sw2bug, more, mop, extra, t2) give the same output; only timings differ.
- The UI tests (smoke, aclui, fwt3ui, isp2ui, usableui) report no page errors.
- The ten past papers PY1-PY10 and Paper D, built again by the audit scripts, give the same configs as before. The only change is the new "pings the static PC" test row.

## Not done (group C and the "skip" list)
- Management VLAN SVI / HSRP / `ip default-gateway` on access switches
- AAA extras
- Object groups and time ranges
- Several views
- NetFlow names
- L3 EtherChannel
- NAT without overload
- Per-VLAN "no Internet"
- Renamed filters
- VLAN names
- Per-range port-security maximum
- Relay-side Option 82

## Group C (added 22:40 after all)
- Management VLAN of an access switch: the L3 switch now gets that VLAN's interface (and HSRP with two L3 switches), routes reach it, and the access switch gets `ip default-gateway`. If no gateway is typed, the first usable address of the management subnet is used, with a warning. Fixed aaa-named-lists-sw and ntp-peers-hsrp (both were unreachable switches).
- `enable secret` is written with SSH, privilege levels and console local login too (it used to be written only with AAA or views).
- A parser-view user gets `aaa authorization exec default local` (needed to land in the view).
- Warning when an NTP client authenticates to a device that has no NTP key.
- Regression: all older scripts, the ten past papers and Paper D unchanged.
- Notes PDF: new section E with by-hand blocks for Topic 3 extras, Option 82 on the relay, per-range port security, STP extras, ACL edits / time ranges / object groups, NAT without overload and L3 EtherChannel.

## Small additions (22:50)
- Switch option "Option 82": keep it on the snooping switch and trust it on the relay (`ip dhcp relay information trust-all` on the first L3 device of each snooped VLAN, Lab 1.5 notes). Set by the paste from "must go on adding its own information".
- Switch option "STP priority number" (`spanning-tree vlan ... priority N`, multiple of 4096). Set by the paste from "bridge priority 4096".
- R2 tick "NAT without overload". Set by the paste from "one host per public address" / "not shared".
- NetFlow "Exporter source interface" (` source <port>` in the exporter). Set by the paste from "exports ... carry the address of R1 G0/0/0 as their source".
- Notes PDF: a one-page "Quick notes" at the top (order of work, paper wording → where in the tool, traps).
- Regression: older scripts, PY1-PY10 photos, Paper D, Sets 1-5 scripts: device configs unchanged except the intended management-VLAN fix (r4) and test text with interface PAT (rb).

## From JY's strict run (1 Dec, 04:30)
- `standby version 2` on every HSRP interface (ICT1013 Lab 6d).
- `errdisable recovery cause psecure-violation` only when port security can shut the port (violation shutdown).
- Question paste ticks a defence only on the ranges whose ports the sentence names ("MAC flooding attack on any port G1/0/2 - 12").
- Warning when a PC is cabled to a port no range covers (it would land in VLAN 1).
- DHCP server read when the name comes earlier in the sentence ("R1 is the edge router ... and functions as DHCP server", "DSW1 is the gateway ... and the DHCP server").
- "spoofed source IP addresses out to the Internet" ticks ANTI-SPOOF.
- Regression: older scripts, PY1-PY10, Paper D, Sets 1-5: configs unchanged except the added `standby version 2`.

## Tue 1 Dec, 10:15 (approved by Aurelius)
- Management VLAN of an access switch: `ip route 0.0.0.0 0.0.0.0 <gateway>` is written after `ip default-gateway <gateway>`. `ip default-gateway` is ignored when the switch has IP routing on; the route covers that case and is harmless otherwise.
- Regression: older test scripts, PY1-PY10, Paper D, Sets 1-5, r-scenarios and yesterday's drills give the same output; the only change is the new line in r4 (the management VLAN scenario). UI tests: no page errors.
- Notes PDF: HSRP block now tagged "Proven on rack 1D" and shows `standby version 2` (the PDF was built before that line was added). DTP, BPDU guard, root guard, Slowloris, SSH, login block, privilege, views, syslog and NetFlow tagged "Lines accepted on rack 1D, not demoed". The management VLAN by-hand block gains the same route line.
- 10:40 (asked by Aurelius): NTP client on a router gets a button "Use Google time server (216.239.35.0)" under the NTP server IP box. It only fills the box; the engine is unchanged (same engine.js), so every config is unchanged. Test: `tool/ntpbtn.js`.
- 10:55 (asked / approved by Aurelius):
  - Verify + demo: new "Explain to the examiner" table (topic, device, what to say), built from the lines that will be pasted: HSRP, tracking, EtherChannel, DHCP server/relay, routes, OSPF, router-on-a-stick, every switch defence, firewall zones/ACL/Slowloris/SYN/scan, NAT, router ACLs, smurf, NTP, AAA, SSH, login block, privilege, views, syslog, NetFlow.
  - Checks: "The question asks for this, but it is not set yet: ..." (the question reader is run on a copy; anything it would still set is listed). Catches a defence pasted before its device was drawn (Set 3 Slowloris, 1 Dec).
  - Checks: warning when a router reaches a PC VLAN through two L3 switches by equal static routes and one switch has a single cable into that VLAN (PY2 / Set 3 shape): pulling only that cable can drop replies; tick OSPF.
  - Configs unchanged on every regression paper; the new warning appears on PY2 and Set 3 Q1 only.
- 11:30 (from the Set 3 and Paper D agent checks):
  - With OSPF ticked and HSRP, a warning tells you to tick "Cable-pull tracking" too: without it, pulling only the active switch's uplink leaves it active with no route out (PCs get DHCP but cannot ping past the gateway). The static-route warning now names both ticks.
  - Question reader: the TACACS+/RADIUS act now says "(already set)" when nothing changes, so the question check no longer warns about AAA forever.
  - Explain rows: snooping rows only for VLANs that really use DHCP (otherwise "on only because DAI / IP Source Guard read its table"); DAI says ARP ACL first, then the snooping table; root primary no longer claims it stops an attacker taking the root; AAA says "Console logins" when the list is on line con only.
  - Configs unchanged on every regression paper.
- 11:20 (approved by Aurelius): demo steps say "set the fixed address" instead of ipconfig /renew for a static PC; the cable-pull step uses the cable the question names ("the cable between SW2 and DSW1"), otherwise the uplink of the switch with the DHCP PCs; the DHCP-server PC's dnsmasq line hands out DNS 8.8.8.8 when the paper gives none and an ISP is cabled. Configs unchanged.
- 11:35 (review of today's three additions, docs/review-2026-12-01/REVIEW.md): 17 of 18 items fixed, configs identical across 1,637 captured states.
  - Explain rows: device-aware de-duplication; snooping DHCP use read from the VLAN mode; MAC flooding row from `switchport port-security` (default maximum 1); NTP with vrf; ASA syslog IP; AAA sentence (local-only, accounting); privilege rows for every user; PAgP / static EtherChannel; scan row lists the real open ports; BPDU guard proof command; ASA NAT / SSH, access-class, VRF and same-security rows.
  - Question check: range placement and keep-out wording no longer warn; a defence counts as set when any range of that VLAN has it; "tick it on the right switch" and "add the range" hints clear once ticked; message says "check it against the paper".
  - Cable-pull warning: one merged note per router, worded as "only matters if the examiner pulls just one access cable".
  - Open (low): a route through the HSRP virtual address with a single downlink is not warned about (no past paper has that shape).
- 12:20 (from JY's full run): the question check no longer keeps 'tick it by hand' warnings for double tagging, ping sweep / port scan, smurf, NAT without overload and AAA once they are ticked. Display only; configs unchanged.
- 13:45 (approved by Aurelius, from the Set 2 drill): the question reader sets the NAT pool size from 'NAT pool ... with all the usable addresses' (pool to the last usable) and 'the first N usable addresses' (pool of N). The web-server-in-pool warning still fires if a static address is also needed. Configs unchanged unless that wording is in the question.
- 14:20 (approved by Aurelius: wording/reader changes, configs unchanged): the question reader now reads 'switchports G1/0/1 to G1/0/12 are in VLAN 10' (and ', G1/0/13 to G1/0/23 are in VLAN 20'); ticks the Web role when an external user must visit the web server and only one host can be it (name with web/www, else the only server); reads the TACACS+ / RADIUS key ('shared key X') and the server host ('TACACS+ server running at PC-C' / 'at the Web server'). Regression: configs unchanged; only the reader's ticks differ.
- 15:00 (asked for by Aurelius: "more fool proof … with confirmation as a pop up"): a "Check before you copy" pop-up (bottom right). Each item has Apply / Keep as is; nothing changes until Apply; Ctrl+Z undoes; "Hide" shrinks it to a button. It suggests:
  - OSPF + Cable-pull tracking when the layout can drop replies after one cable pull (Set 3 / PY2 shape) and the question does not ask for static routes. This replaces the automatic switch tried at 14:40, which was never committed.
  - Cable-pull tracking when OSPF and HSRP are on without it.
  - OSPF on when the question names OSPF; OSPF off when it asks for static routes.
  - Untick a defence the question text does not ask for (checked with the reader and a keyword list, across every question pressed through Detect).
  - Untick DHCP starvation / rogue DHCP on a VLAN whose PCs use fixed addresses.
  - Untick NTP "Authenticated" when the question gives no key.
  - Regression: configs, warnings and explain rows identical to 2bb7a92 on all 1,637 captured states; no suggestion on S1–S5, Paper D, Paper P or PY1–PY9 after Detect; page test tool/sugui.js (20 checks).
- 16:10 (Paper P2 dry run, Aurelius told before the change): the question reader now ticks the switch named right after an attack ("DHCP starvation attack on SW1", "ARP poisoning attack on SW2"); before, it asked to tick them by hand. The recovery sentence ("must recover automatically after 60 seconds") now goes on every switch the question gives a defence, not just the last one named. Pasting a new question over the old one (without Detect) keeps the old one for the suggestions check. Regression: reader output identical on S1–S5, Paper D and PY1–PY9; configs identical on all 1,637 states.
- 16:05 (from Aurelius's question about 'PC-A can reach the Internet, PC-B cannot'): new warning when two ACLs land on the same interface and direction (for example a custom ACL on R2 G0/0/1 in, where ANTI-SPOOF already is): the second one silently replaces the first. Warning only; configs identical on all 1,637 states.
- 16:45 (asked for by Aurelius: "PC-A can access the Internet, PC-B can't" without typing ACL rules): "No Internet for this VLAN" tick on each switch port range, and "No Internet for this PC" on a fixed-address host.
  - VLAN: an extended ACL NO-INTERNET-<vlan> in on every gateway of that subnet (both HSRP switches, or the router-on-a-stick subinterface): permit to 10/8, 172.16/12, 192.168/16 and 224/4 (HSRP / OSPF hellos), deny the subnet to any, permit ip any any (DHCP from 0.0.0.0).
  - If that interface already has an ACL in (e.g. ANTI-SPOOF), the lines go at its top on free sequence numbers instead of a second ACL.
  - Firewall as the gateway: NO-INTERNET out on the outside zone, so the other zones keep their security levels.
  - DHCP PC ticked on its own: warning to tick its port range instead.
  - Reader: "PC-B must not / cannot access the Internet", "… but PC-B is not", "VLAN 40 cannot access the Internet" tick it; "Only PC-A can …" gives a hint. Spoofing / attack / "from the Internet" sentences are ignored.
  - Explain rows and a demo proof (ping 8.8.8.8 fails, the other PC still answers; show access-lists NO-INTERNET-40).
  - Regression: configs, warnings and explain rows identical on all 1,637 states while unticked; reader output unchanged on S1–S5, Paper D and PY1–PY9; page test tool/nonetui.js (11 checks).
- 16:50 (from JY's OPEN-FAULTS list on d6297a9, re-run on 61d372b; waiting for Aurelius's yes before push):
  - C2: a PC row "DHCP | DHCP | DHCP | 8.8.8.8" no longer makes 8.8.8.8 the VLAN gateway (the pool used to vanish, reported "ok"). DHCP in the mask/gateway column is a blank; a public DNS address alone in the gateway column is read as the DNS.
  - C4: a router/firewall port given as "Suitable IP" takes the gateway that a fixed host's row in its subnet names (FW1 E1/3 .30, not .17), in either row order.
  - C5: NTP key text read from "using authentication key NTPKEY1", "key number 7, key NTP-pa55w0rd", "authentication using key NETSEC2217" (Set 3 Q2 was missed before).
  - A5: with OSPF on, a router or L3 switch with no OSPF neighbour (the edge router behind the firewall) keeps static routes and gets no router ospf block. tool/ospf.js updated (it expected the neighbour-less block).
  - Regression: configs identical on all 1,637 states; reader output unchanged on S1–S5, Paper D, PY1–PY9 except the Set 3 NTP key now read; all page tests pass.
- 16:55 (Aurelius presses Detect on single sentences, e.g. the NAT one): the pop-up's 'Untick X' suggestions now need detected text that is a security section (defend / attack / security / protect / prevent) and names that device (or 'switch' / 'firewall' / 'router'); 'Untick NTP Authenticated' needs NTP wording without a key. sugui.js 23 checks. Configs unchanged.
- 17:10 (independent review agent, repro scripts in scratchpad rev/w): fixes to today's own additions.
  - Reader "No Internet": only "<PC / VLAN> must not / cannot / is not allowed to access|reach|use|browse the Internet" or "… the Internet but <PC> is not / cannot" tick it. Before, any Internet sentence with a "not" ticked it ("Internet hosts must not ping…", "…when DSW1 is not available"); that put NO-INTERNET on the DSWs. No more generic "by hand" hint (it caused false Checks warnings).
  - Recovery sentence spreads to every defended switch only when the text has one recovery phrase and no "manual".
  - NO-INTERNET: deny the ISP link first; also permit inside subnets that use public addresses (no-NAT papers); merge only into ANTI-SPOOF, otherwise warn and write nothing (EDGE-IN merge reopened scans).
  - "Suitable IP" takes the fixed host's gateway only when the subnet has a single router or firewall port (no L3 switch / HSRP).
  - Pop-up: mechanism words count as asking (port security, DAI, trunking negotiation, unauthorised/fake DHCP server, IP Source Guard, PortFast…); "do not use OSPF" / "OSPF is not to be used" / "no static route" no longer suggest the opposite; NTP untick also respects MD5/password; new suggestion "VLAN n back to DHCP?" when one fixed PC row made a VLAN static while a DHCP server is set.
  - Table: Dynamic / DHCP-assigned / Obtained / Automatic read as DHCP. NTP key: "MD5 key authentication" reads nothing; "key 1 named ABCKEY" reads ABCKEY.
  - Regression: configs identical to 61d372b on all 1,637 states; sheet reader unchanged; all page tests and tool/ospf.js pass.
- 17:25 (review agent, second pass over every drill of the day; index scratchpad/TEST-INDEX-2026-12-01.md): all drills reproduce on HEAD (P2's NTP key now read). Fixes:
  - Reader "No Internet": "PC-A and PC-B must not …" ticks both; "… but PC-B is not / cannot." only when the clause ends there ("… but PC-B cannot ping PC-A" no longer ticks); "with / using / without / through …" after "the Internet" never ticks; "block PC-B from accessing the Internet" ticks; "no access to / denied access to / but not the Internet" give a hint only.
  - Reader: "… on SW1 to defend against X and on SW2 to defend against Y" puts Y on SW2.
  - Pop-up: "VLAN n back to DHCP?" only when the question puts that VLAN on DHCP or another PC in it has no fixed address (was firing on 3 of JY's scenarios); "Untick spoofed sources from the Internet" now fires when only "spoofing out" is asked (the PY1 drill slip). Across JY's 47 scenarios only the real cable-pull layout gets a suggestion.
  - Warning text: a DAI-only switch with a recovery time now explains that DAI shuts a port only on an ARP flood and how to add the arp-inspection cause (type a DAI rate). Configs unchanged.
  - Typed Appendix A: warns when the edge address is the network/broadcast address or sits inside the public block.
  - Regression: configs identical to 61d372b on all 1,637 states; sheet reader unchanged; all page tests pass.
- 17:35 (asked for by Aurelius): Dark mode / Light mode button in the top bar. Display only (the page is inverted with hues kept); remembered per browser; light by default.
- 17:50 (Aurelius): dark mode background is dark aquamarine (about #0f3f3b) instead of black; warning boxes keep their colour. Display only.
- 18:05 (Aurelius: only the top part): dark mode page is plain dark again; only the top bar is dark aquamarine. Display only.
- 18:40 (Aurelius): port-security Violation dropdown shows what each mode does (shutdown: port down, logged; restrict: stays up, drops + logs; protect: stays up, drops, no log). Display only.
- 19:00 (asked for by Aurelius, Paper G Q2): 'Time-limited access' tick on a port range: may reach <PC name / IP / subnet, blank = Internet>, days (weekdays / weekend / daily), from / to. Writes clock timezone SGT 8 0, time-range TR-VLAN<n> (periodic), an extended ACL TIME-VLAN<n> (permit with time-range, deny, permit ip any any) in on the destination router's port facing the VLAN (Internet: on the VLAN's gateways, private networks always allowed). Reader: 'PCs in VLAN 20 may reach PC-S only on weekdays from 08:00 to 18:00'. Matches the Paper G hand answer (names differ). Configs identical on all 1,637 states while unticked; nonetui.js 13 checks.
- 19:00 (asked for by Aurelius after Paper G): 'Time-limited access' tick on a port range (Lab 2.1 time-based ACL): may reach a PC/IP/subnet (or the Internet when blank), days weekdays/weekend/daily, from/to hh:mm. With a destination the ACL goes in on the destination router's port facing the VLAN (that router's clock), else on the VLAN's gateways; adds clock timezone SGT 8 0, time-range TR-VLANn, TIME-VLANn ending permit ip any any. Reader: 'PCs in VLAN 20 may reach PC-S only on weekdays from 08:00 to 18:00'. Matches the Paper G hand answer (names differ). Configs identical on all 1,637 states while unticked.
- 19:35 (Paper G drill; Aurelius: "put in key words so I won't miss them"):
  - Reader fault fixed: "PCs on SW1 ports G1/0/1-12 (VLAN 10) and G1/0/13-20 (VLAN 20), and on SW2 ports G1/0/1-12" no longer puts G1/0/13-20 on SW2.
  - Reader now ticks: attacks "on every PC port of SW1 and SW2" / "on all ports of SW1 and SW2" (each switch); "Rogue DHCP server attack on SW2"; double tagging on a switch of the trunk group (+ native VLAN number when not 999); "port must stay up … logged" and "at most N MAC addresses" on the switch named just before; root guard ("refuse a better root bridge"); unused ports shut + VLAN n; SSH only from VLAN n (MGMT-ONLY access-class with that VLAN's network); domain name; local user + secret; privilege-level user + commands; parser view + user + commands; VLAN names; login block numbers; login quiet-mode exception for a VLAN.
  - New: VLAN names box in Names and secrets ("10 STAFF, 20 GUEST"); "Still allowed to log in during the block" box (login quiet-mode access-class LOGIN-OK).
  - Values the paper confirms equal to the defaults (domain, local user) are no longer listed as "assumed".
  - Things the tool cannot write (NetFlow cache timeout, NTP peer / prefer / broadcast, logging buffered / synchronous / console, exec-timeout, login delay, object groups, resequence, layer 3 EtherChannel, second parser view, HSRP priority number) now give a "Not in the tool (type by hand)" reminder with the line to type; the Checks warning clears once that line is in the device's Extra lines.
  - Regression: configs identical on all 1,637 states; reader output unchanged on S1–S5, Paper D, PY1–PY9; all page tests pass.
- 20:10: new settings "HSRP priority of the active switch" (L3 switch section; blank = 110; tracking decrement grows so the active switch still drops below 100) and "Export every N seconds" (NetFlow, cache timeout active). Reader now fills: HSRP priority; NetFlow export interval; syslog (level, timestamps, server = syslog role); NetFlow (interface, direction, collector = NetFlow role, UDP port); NTP master (+ stratum) and clients ("X synchronises its clock with Y / with a suitable Internet time source" -> Google 216.239.35.0 on a router). Detect alone now gives Paper P's NTP block exactly. Regression: configs identical on all 1,637 states; reader adds only the intended NTP ticks on Set 3 Q2 and PY3; all page tests pass.
