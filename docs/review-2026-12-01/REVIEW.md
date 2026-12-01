# Review: Explain table (sayList), qCheck, pullCheck. 1 Dec 2026

Reviewed build: `tool/engine.js` md5 `0e6ae9c8…` (11:14). The files changed twice while I was reviewing: fixG at 11:07–11:09 and an s1/host-card edit at 11:14. Every result below was re-run on the 11:14 build.

To re-check every item: `node agents1201/review/recheck.js`. It prints OPEN or fixed for each one.

## Verdict

**Configs are unchanged, so this is safe to ship for the paste text.** I compared the 11:14 engine with the pre-change engine (engine1+2+3 + `engine4.bak-fixF` + engine5). Across 1,637 states captured from every `anew/w` and `pynew/w` script plus presets A1, A2 and B:

- Config lines, part2, inc/gone and `ver` match in all 1,637 states.
- The grid, table, paths and "added for you" output also match.
- The old warnings match too. The only extra warnings are the new ones.
- Demo output differs in `s1` and `hosts` only. That comes from the 11:14 cable-pull and dnsmasq edit, not from the three reviewed changes.

**The three additions are not ready to trust without fixes.**

- **Explain table.** Some rows are wrong on paper layouts. Two problems are new in fixG and affect S4-Q1, the PY4-style layout:
  - The snooping row says "No PC in that VLAN uses DHCP".
  - The MAC flooding row is missing.
- **qCheck.** It gives false warnings that never clear, including on the real past paper PY5. In one case its advice ("Press Detect again") would re-apply a misread.
- **pullCheck.** The reasoning is correct. However, it fires twice on the real past paper PY2 and misses the HSRP-VIP case.

## Ranked problems

| # | Sev | Where | Exact text / case | Fix (one line) |
|---|---|---|---|---|
| 1 | HIGH | sayList, snooping (new in fixG) | S4-Q1 SW2 (VLAN 20 PCs use DHCP from R1 G0/0/0; starvation and MAC flooding ticked): *"DHCP snooping is on for SW2 VLAN 20 only because DAI / IP Source Guard read its table. No PC in that VLAN uses DHCP here, so a fixed-IP PC passes by its ARP ACL entry."* SW2 has no DAI, no IPSG and no ARP ACL. The same thing happens for a rogue-DHCP-only tick when the gateway is a routed physical port. The row also hides the option-82 explanation. In Paper D, SW1 VLAN 10 gets the ARP-ACL sentence when no `ip arp inspection filter` exists. | Decide "uses DHCP" from `st.vlans[v].mode==='dhcp'` or a pool on any L3 interface, including routed ports, not only SVI or subinterface. `anyDhcpSrv` is always false. Mention the ARP ACL only if `ip arp inspection filter` is present. |
| 2 | HIGH | sayList, port security | The MAC flooding tick emits ` switchport port-security` + `violation shutdown` with no `maximum`, so the row never appears. S4-Q1 asks for MAC flooding and gets no row. Only the r4 layouts, which carry `maximum`, have one. | Key the row on `^switchport port-security$` (default maximum 1) and add "sticky" or "maximum N" only when those lines exist. |
| 3 | HIGH | sayList, dedupe | `add()` dedupes on topic + sentence. Sentences without the device name are therefore dropped for the second switch. With SW1 and SW2 both on G1/0/1-20 with starvation, BPDU guard and errdisable recovery, SW2 shows only its two snooping rows. This affects DHCP starvation, Auto recovery, STP attack (BPDU guard), ARP rate limit, IP Source Guard, MAC flooding and Privilege level. | `var k=t+'|'+d+'|'+s;` |
| 4 | HIGH | qCheck, hints | Hint-derived warnings never clear, even after the student ticks the box. On **PY5** (real past paper), after DHCP starvation is ticked on every range: *"From the question, still to do: DHCP starvation: tick it on the right switch range by hand."* S2-Q1 done correctly by hand gives the same for starvation and for Rogue DHCP, which appears **twice**. | Re-check the hint's condition before warning: any range in that VLAN with the flag means drop it. Dedupe warnings. |
| 5 | HIGH | qCheck, port-range acts | Detect misreads become permanent warnings that say *"Press Detect again"*. Two cases: <br>• S2-Q1 with the correct ranges (SW1=VLAN 10, SW2=VLAN 20) gives *"The question asks for this, but it is not set yet: SW2: ports G1/0/3-24 = VLAN 10. Press Detect again…"*. Following that advice puts SW2 ports in the wrong VLAN. <br>• S3-Q1 with the range split into G1/0/1-11 and G1/0/12-22, both ticked, gives **3** warnings: the range, plus starvation and BPDU guard on the phantom range that detect adds to the copy. | Compare by port coverage (every port the paper names is in some range of that VLAN on that switch). Check attack ticks against covering ranges. Replace "Press Detect again" with "check it against the paper". |
| 6 | MED | qCheck, DHCP keep-out | Exact text compare: typed `192.168.20.1 - 192.168.20.50`, `.1-.50` or `First 30` warns *"VLAN 20: DHCP keeps out 192.168.20.1-192.168.20.50"*, although the config already has `ip dhcp excluded-address 192.168.20.1 192.168.20.50`. The exclPending path (non-VLAN LAN, or a VLAN without gateway/prefix) warns *"DHCP keeps out 10.9.9.1 - 10.9.9.20 (in whichever pool holds them)"* forever, even right after Detect. | Compare against the generated `ip dhcp excluded-address` lines, or normalise both sides (no spaces, expand `.x`, lowercase). Never warn on exclPending entries. |
| 7 | MED | sayList, NTP | Every out-of-band/VRF layout gives *"SW1 gets its time from vrf. Show it: show ntp status."* for `ntp server vrf Mgmt-vrf 192.168.30.81 key 1` (936 rows). The key and `ntp authenticate` explanation is lost. | `^ntp server (?:vrf \S+ )?(\S+)(?: key (\d+))?` |
| 8 | MED | sayList, syslog (ASA) | *"FW1 sends its log messages … to the syslog server dmz, with timestamps."* for `logging host dmz 192.168.50.202` (436 rows). | On ASA take the IP after the nameif: `^logging host (?:\S+ )?(\d+\.\d+\.\d+\.\d+)` |
| 9 | MED | sayList, AAA | (a) Broken sentence *"…TACACS+ server 192.168.50.202; if it cannot be reached, the local user still works (local fallback). and records what they do (accounting)."* when accounting is present without authorization (ASA, 433 rows). <br>(b) *"SSH logins on FW1 are checked by the TACACS+ server; if it cannot be reached…"* when the only line is `aaa authentication ssh console LOCAL` (no server at all). <br>(c) TACACS+ plus RADIUS is described as TACACS+ only. <br>(d) An ASA with both ssh and serial lists is shown as "SSH logins" only. | Build the clauses as a list. Treat `LOCAL` or `local` as the group, meaning no server. Read every `aaa authentication` line. |
| 10 | MED | pullCheck, noise | It fires **twice** (one per DSW, near-identical long text) on **PY2**, the real past paper, and on S3-Q1. It recommends OSPF plus tracking, while the UI label says OSPF *"only if the paper asks"*. The paper's own test (a switch down) already passes. | Emit one merged note. Word it as "only matters if the examiner pulls a DSW–SW1 cable; the paper's switch-down test passes as is." |
| 11 | MED-LOW | pullCheck, misses | (a) A route via the **HSRP VIP**: preset A1 without the DSW1–DSW2 link. R1 → 192.168.30.86, and DSW1 (active on group 1) has one trunk into VLAN 10/20. Pulling it black-holes **all** replies, and there is no warning. <br>(b) An extra access port in the VLAN on the DSW (a server on DSW1 G1/0/5, VLAN 50) silences DSW1's warning, but the PCs behind the pulled trunk are still black-holed. <br>(c) With a third L3 switch the text says "about half" and "DSW1 and DSW2 and DSW3". | (a) Map the VIP to the highest-priority switch and run the same one-port test. (b) Count only trunks to the access switches that hold the PC ranges. (c) Use "a share of" and `names()`. |
| 12 | MED-LOW | sayList, privilege | The row is missing whenever `username admin privilege 15` comes before HELPDESK: 34 rows for 2,490 configs that have `privilege exec`, including Paper D's R2. The text *"can run only the commands moved to that level"* is wrong, because level 5 also runs every level 0–1 command. | Use `glAll` for usernames with a privilege other than 15. Say "the normal user commands plus the ones moved to level 5 (…)". |
| 13 | LOW | sayList, EtherChannel | `channel-group 1 mode desirable` (PAgP) and `mode on` are both shown as *"…into Port-channel 1 with LACP."* | Map the mode to LACP, PAgP or static (on). |
| 14 | LOW | sayList, firewall scan | *"Only the permitted web port is open from outside, so a port scan shows only that port (80) open."* while OUTSIDE-IN also has `permit tcp any host … eq https` (437 configs). | List the `any`-source permit ports from the ACL. |
| 15 | LOW | sayList, BPDU guard | *"Show it: show spanning-tree summary (BPDU Guard enabled on the ports)"*. The summary only shows the global default ("…BPDU Guard Default is disabled"), so it contradicts the row. | Use `show spanning-tree interface G1/0/1 detail` ("Bpdu guard is enabled"). |
| 16 | LOW | sayList, missing rows | No row for: <br>• ASA NAT (`nat (dmz,outside) …`, 47 configs). Two of those also get *"The edge router does the address translation, so FW1 sees the real inside addresses"*. <br>• ASA SSH (`ssh <net> <mask> outside`, 454). <br>• VRF/out-of-band and `access-class MGMT-ONLY` (361 / 1,152). <br>• `same-security-traffic permit inter-interface` (dmz 50 and pcc 50). | Add the rows, and suppress the "edge router does NAT" clause when the FW has `nat (`. |
| 17 | LOW | sayList, wording | `sp()` turns FastEthernet into "FastE0/1" and TenGigabitEthernet into "TenG". Other wording issues: <br>• "only the trusted uplinks" when the switch has no trust line because it is itself the server. <br>• "(gateways and switch addresses)" when the excluded range is the paper's fixed-host range. <br>• Option-82 row: "the relay drops every request" when the gateway router is the server (no relay). It should say "the router". <br>• ASA "with timestamps" without `logging timestamp` (84 configs). <br>• "Both cables" for 3+ members. | Small text fixes. |
| 18 | LOW | qCheck, misses | • `"SW2 has no port range yet: add the range, then press Detect again (MAC flooding)."` is not matched, because "add the range" does not match `add a `, so there is no warning. <br>• Topic 3 items (NTP, syslog, NetFlow, views, privilege) are never checked. <br>• The Option 82, "port stays up", STP priority, auto-recover and "first N" hints are not matched when no device is found. | Add `add the range` to the pattern. Optionally warn when the question names NTP or syslog and nothing is ticked under Topic 3. |

## Checked and fine

- **Explain table rows that are correct as written:**
  - HSRP: version 2 and preempt are in every config; priority 110 vs 100; the tracking decrement of 20 takes the switch to 90, below 100.
  - DHCP relay.
  - DHCP snooping, where the server is upstream.
  - Starvation rate-limit and err-disable.
  - DAI: the new "ARP ACL first, then the binding table" wording is right.
  - IPSG: port security really is on those ports.
  - Root primary and root guard: the fixG wording is right.
  - DTP and native VLAN 999: the unused VLAN is never the native VLAN.
  - Unused ports and SPAN.
  - ASA zones and levels, inspect icmp, Slowloris and SYN-flood limits (conn-max, per-client-max, embryonic, TCP intercept).
  - NAT pool, overload and static.
  - ANTI-SPOOF, EDGE-IN, EDGE-ANTISPOOF and smurf.
  - NTP with and without `ntp authenticate` (matches RACK-FACTS).
  - SSH, login block-for, parser view, NetFlow, OSPF and router-on-a-stick.
  - Every "Show it" command except row 15.
- **qCheck:**
  - The JSON copy never changes the real state. `run()` mutates `_zl` identically in the old and new engines.
  - `detect()` on copies threw 0 times in 19,644 runs (1,637 states × 30 question texts) and in 294 detect-then-check replays. The slowest run took 45 ms.
  - The AAA "always not set" false warning is fixed in fixG: Paper D Q2 gives 0 warnings after Detect.
  - A rack in the question that differs from the student's rack gives no false warning.
  - Two questions on one canvas (S1–S5): no false warnings apart from item 4.
- **pullCheck:**
  - The reasoning holds: equal statics, CEF per-destination sharing, the SVI going down with its only VLAN port, and about half of the destinations (or the DHCP giaddr) hashed to the dead switch and dropped.
  - No false positives for: a port-channel into the VLAN, two plain parallel trunks, trunks without an allowed list, a DSW1–DSW2 trunk, or OSPF ticked.
  - It still warns with tracking ticked, which is correct because tracking watches the uplink.
  - The new OSPF + HSRP "one routed uplink, tick tracking" branch is correct.
- **UI:** the table text goes through `esc()`.

Scripts are in `agents1201/review/`: `recheck.js`, `cmpold.js`, `qreplay.js`, `qtest*.js`, `pulltest.js`, `say2.js`. Row dumps are in `say-templates-live.txt` and `say-papers-live.txt`.
