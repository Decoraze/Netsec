# Independent review: config-builder changes of 29 Nov (8dce386, 522a673; C and J from bf70d28)

Setup: `/tmp/xreview/tool` (current HEAD, built with build.py) and `/tmp/xreview/old` (bf70d28 engine). All existing tests pass on HEAD:
scen, smoke, tests, more, new, extra, fwt3, hosts, sink, sw2bug, t2, upd, usable, nonat, xfix, plus the browser tests isp2ui, usableui, fwt3ui, aclui ("all ok", no page errors).
Regression sweep (`/tmp/xreview/cmp.js`): presets A1, A2, A3 and B, real and PT, tracking on and off, old engine vs new engine: **0 config differences, 0 warning differences**. So nothing in the two commits changes the four preset layouts (the AY2024-25 Q1, Q2 and Q3 joined, and this year's layout).
My extra scripts are in /tmp/xreview: lib.js, e_fw.js, e_flow.js, f_l3.js, g_det.js, h_tab.js, i_ntp.js, i_py3.js, b_py8.js, b2.js, j_tr.js.

Note: C (VLAN tracking) and J (transit rule) are already in bf70d28. They are not in the bf70d28..522a673 diff, so I reviewed them as they are in the code now.

---

## A. Appendix A ISP2 option: warranted and correct (one cosmetic flaw)
- Sheets PDF p.13, A.6/A.7: link 172.17.10.i/30 with the same i as A.3.g; edge = first usable; public block 129.126.(142+q).m/29 with the same q and m. Code: `lk='172.17.10.'`, `edge=lk+(b+1)`, `isp=lk+(b+2)`, `pre='129.126.'+(142+q)+'.'`. That matches.
- nonat.js checks rack 7A on ISP2: 172.17.10.149 / 129.126.143.40/29 (worked example ×4 and ×8 → .148 and .40). Rack 1D on ISP2 gives 172.17.10.17 / 129.126.142.32/29. An old saved state with no `isp` field still gives ISP1.
- No other hard-coded 172.17.9 / 203.149 addresses in the engine.
- Flaw (cosmetic): the help line in `renderRack` (ui3.js:40) still says "Link 172.17.9.(4f)/30. Public 203.149.(210+q).m/29" when ISP2 is selected. Fix: build that line from `A.isp2`.
- Gap: Detect does not set ISP2. `detect("Connect R2 G0/0/0 to ISP2 … without the use of NAT")` leaves `rack.isp='1'` and `noNat=false`. See B.

## B. "No NAT" tick + public-block warning: warranted, but flawed
Warranted: PY8 (p.9) says "without the use of NAT … Connect R2 G0/0/0 to ISP2". The old tool would write NAT anyway (for example `ip nat inside source static 129.126.142.38 203.149.210.38` in my PY7+PY8 run). With the tick, PY8 with PC-C at .38 is correct: no `ip nat` lines, a route to the public block via FW1, and ANTI-SPOOF permits the block (nonat.js). For PY3 (p.4: PC-C on 129.126.164.x/30), the warning fires and suggests No NAT. That is useful, because PY3 with NAT on gives nonsense: `ip nat inside source static 129.126.164.5 129.126.164.6`, where .6 is FW1's own address.

Flaws:
1. **The path checker is not NAT-aware.** With No NAT ticked and a private inside PC (b2.js), the Checks still say `OK PC-X -> Internet: FW1 (inside → outside) → R2 (NAT) → ISP` and `R2 (static NAT to 129.126.142.38)`. No warning appears, but it fails on the rack.
2. **No warning when No NAT is ticked but inside or DMZ subnets are private.** PY8 has PC-C as "Suitable IP / Mask". If the student presses Assume (b_py8.js), the DMZ becomes 172.16.1.0/29 and PC-C 172.16.1.2. The tool writes no NAT and no warning, and the path check says "static NAT to 172.16.1.2" → OK. The web server cannot be reached from the Internet.
3. Under No NAT, ANTI-SPOOF still permits the private FW1–R2 /30 (`20 permit ip 10.1.1.100 0.0.0.3 any`). Without NAT those sources cannot come back, so this is one extra line that is arguably wrong for "spoofing out". Low impact.
4. The Detector does not tick No NAT or ISP2 from the question text.

Suggested fix: when `noNat` is set, (a) warn for every non-WAN subnet on the edge's inside that is not inside `pubNet` (and suggest the public block for DMZ hosts; with "Assume", use the public block for the host segment); (b) make the path text say "routed (no NAT)" and mark it XX when the source is not in the public block; (c) Detect: `/without\s+(the\s+use\s+of\s+)?nat/` → tick noNat on the edge router; `/\bisp\s*2\b/` → `rack.isp='2'`; (d) optionally leave private /30 links out of ANTI-SPOOF when noNat is set.
Regression risk: low. All NAT output is gated on `!cfg.noNat`, and presets are unchanged.

## C. Uplink-HSRP tracks the active switch's VLAN SVIs (under "Cable-pull tracking"): warranted and correct; slightly overreaching in the redundant-trunk layout
- Rack log 14:51 proves the failure (senior's layout, no DSW1–DSW2 cable: DSW1 Vlan10/20 Init but still Active for group 1) and proves the fix. The generated lines match what was typed on the rack.
- Priority math is correct for 2 or more VLANs: 110 − 20 per tracked VLAN that is down. One VLAN down gives 90 < 100, so DSW2 (which has `standby 1 preempt`) takes over. Two down gives 70 (as on the rack). Each VLAN's own group fails over by itself because that SVI is down. When the VLANs come back up, DSW1 returns to 110 and preempts back. Track numbers 2..n+1 do not clash with track 1, and the two kinds of tracking do not feed into each other.
- Overreach: in the AY2024-25 Q1 layout (A1/A3), DSW1 G1/0/12 is a trunk to DSW2 that carries VLAN 10 and 20. DSW1's Vlan10 therefore never goes down when SW1–DSW1 is pulled, so `track 2/3 …` and `standby 1 track 2/3 decrement 20` are 4 lines that do nothing (A1 with tracking: track 1, 2 and 3 are all written). Tracking is redundancy, not an extra "defence", and it only appears behind an opt-in tick, so marking risk is low. Still, the tick label "Cable-pull tracking (HSRP tracks the uplink)" does not say that it also adds VLAN tracking.
- Fix: write `track n interface VlanX` only when VLAN X is not allowed on a trunk from this L3 switch to another L3 switch (that is, only when the SVI can actually go down). Also extend the tick label: "…and the PC VLANs (when there is no DSW–DSW trunk)".

## D. `errdisable recovery cause psecure-violation` also for IP+MAC spoofing: warranted and correct
- ipsgm writes `switchport port-security` (default max 1, violation shutdown), so a spoofed MAC err-disables the port as psecure-violation. That is the cause the recovery needs. Before the change, auto-recover with only ipsgm wrote no cause and gave a false warning ("no defence that shuts a port is ticked"). S5-Q1 asks for exactly this (recover after 40 s).
- It only applies when errSec is set, which means the paper asked for auto-recovery, so it is not an extra line. xfix.js #1 passes, and the presets are unchanged.

## E. Firewall port that reaches only a router → level 50: warranted and correct for every layout I built; one robustness note
Built with both engines (e_fw.js, e_flow.js):
- **PY7 alone** (p.8: R1 DHCP server on E1/1, DSW1/PCs on E1/3): old `E1/1=inside/100, E1/3=inside2/100` with **no** `same-security-traffic`. ASA blocks traffic between equal-level interfaces by default, so the relayed DHCP would have failed. New: `E1/1=dmz/50, E1/3=inside/100`. Inside→dmz is allowed and the UDP reply is stateful. The rack log at 14:21 proves DHCP from a 50-level zone works with no rule.
- **PY7+PY8 joined** (FW1 shared): new `E1/6=outside/0, E1/1=r1/50, E1/4=dmz/50, E1/3=inside/100`. That is correct. The two 50-level zones need no traffic between them.
- **PY7 + R1 AAA/syslog to a server on inside**: old used `same-security-traffic permit inter-interface`. New writes `access-list DMZ-IN … eq tacacs / syslog` plus the access-group, and warns that the ACL replaces "higher to lower" for that zone. Both are correct. The new one is 3 lines instead of 1, as the topology requires.
- **AY2024-25 Q3 joined (A3)** and **this year's layout (B)**: unchanged (cmp.js shows 0 differences). S1-Q1 / S1-combined: as in the report.
- Robustness note: the second breadth-first search (`others`) returns false as soon as it reaches a WAN segment, and returns true on the first VLAN it reaches. The result can therefore depend on order for a port whose segment has both. It would be cleaner to compute `pcs` for every port in the first pass, and then demote an inside port with `!pcs` only if another entry has `cls==='inside'&&pcs`. No past-paper layout hits this.
- Limit (unchanged from before): a "Q1 only" drawing of this year's layout, where R1 is the edge but no ISP is drawn, now gives R1's port 50 (it was 100). Strictly it should be outside/0. It is closer than before, and it is fixed by drawing the ISP.

## F. L3-switch-to-L3-switch cable becomes routed when an address is typed: warranted, but flawed (silent and no overlap check)
- Warranted: PY10 (p.11) gives DSW2 G1/0/14 10.1.2.5 on the DSW1–DSW2 link, which is a routed link. The old tool made it a trunk with HSRP.
- An explicit cable mode still wins (`mode==='trunk'` is checked first), so a trunk can be forced back.
- Problem: a stray address breaks an intended trunk **without any warning**. With A1 plus the table row `DSW1 G1/0/12 192.168.10.2/24` (f_l3.js), someone types the SVI-style address into the port row. The new tool turns the DSW1–DSW2 trunk into `no switchport / ip address 192.168.10.2 255.255.255.0`. That overlaps Vlan10 (IOS rejects it with "overlaps with Vlan10"). There are 0 warnings and all path checks are OK. The old tool kept the trunk and ignored the address. The table box even says "this port is not cabled yet", although it is cabled.
- Typing `DSW1 Vlan10 …` is safe: SVI keys are `Vlan10`, not ports. `Assume` never writes addresses on L3-L3 ports (checked).
- Fix: (a) add a note or warning: "DSW1 G1/0/12 – DSW2 G1/0/12 is a routed link because an address was typed; set the cable to Trunk if it should carry VLANs". (b) Warn, or refuse the routed role, when the typed address falls inside a VLAN/SVI subnet that either switch has. (c) Optionally require a /30 or /29 (or both ends typed) before inferring "routed".

## G. Detector regex for "spoof IP addresses out to the Internet": warranted and correct
g_det.js, old → new:
- PY3 wording "internal users from sending spoof IP addresses out to the Internet": old `-` → new `R2 → ANTI-SPOOF` (this is the real past paper p.3).
- PY8 wording "IP address spoofing out to the Internet": ANTI-SPOOF in both old and new.
- No false positives: "spoofed IP addresses **from** the Internet" gives `-`; "IP and MAC address spoofing" gives ipsgm in both; "IP spoofing attack" on a switch is unchanged.
- Still missed (both old and new): "spoof IP addresses to reach the Internet" (no "to the Internet"). This is optional to widen.

## H. Table box: PC line prefers the named or cabled switch; PC's own address stored: warranted and correct
- S1-Q1 table (h_tab.js): the old tool put the `PC-B G1/0/5 …` row on **SW1** (SW1's range G1/0/1-20 also holds port 5). That overwrote VLAN 30 with gateway 192.168.40.254 /24 and left VLAN 40 with no gateway (path check XX). The new tool puts it on SW2 / VLAN 40, keeps VLAN 30 correct, and stores PC-B = 192.168.40.40/24.
- A switch-named row searches that switch first, and a PC row searches its cabled switches first, then the old order. If the PC is not cabled yet, it falls back to the old order. It still lands on SW1 silently in that case, which is the same as before. A small improvement would be to warn when more than one switch has a range matching the port and the row cannot be resolved.
- Storing the PC's address is only for static rows. That is correct, and it lets the DAI/IPSG "static host" warning see the PC.

## I. Edge router NTP to an Internet source (no key on that server line, no `ntp authenticate`, `ntp source <inside>`): warranted and mostly correct; one real bug (No NAT); marking risk to note
Is it right to drop `ntp authenticate` on R2?
- IOS/IOS-XE documented behaviour: with `ntp authenticate`, the router synchronises only to a source whose packets carry a trusted key. A public server (time.google.com and so on) has no key NETSEC2217, so with `ntp authenticate` plus a keyless `ntp server`, R2 never syncs. Then FW1 (which syncs to R2) never syncs either, because R2 stays unsynchronised (stratum 16), and the whole task fails at demo. Leaving `ntp authenticate` off is therefore the functionally safe choice.
- R2 still answers FW1 with authenticated time: `ntp authenticate` only controls whether R2 *requires* authentication from its own sources. A request from FW1 with key 1 is answered with a MAC under key 1, because R2 holds `ntp authentication-key 1 md5 …` and `ntp trusted-key 1`. FW1 has the full set (`authenticate`, `trusted-key`, `server … key 1`). So "NTP with authentication" is met on the R2→FW1 hop, which is the only hop where both ends can share a key.
- Would a marker expect `ntp authenticate` on R2? Possibly. A marker who checks `show run | sec ntp` on R2 for the textbook three lines may look for it. I cannot confirm this from the papers. The marking is more likely functional: `show ntp status` / `show ntp associations detail` on FW1 shows synchronised and authenticated. Recommendation: keep the tool's choice, but say it in one line to the examiner if asked. **Test on the rack on Mon 30 Nov**: with `ntp authenticate` added, check whether `show ntp associations` stays unsynced (`~` with no `*`). This takes about 5 minutes and settles it for 17.12.
- `ntp source <inside port>` is valid and needed **when NAT is on**. R2's own packets leave G0/0/0 from 172.17.9.17, and NAT does not translate them. The rack proved that plain ping fails and that ping with source G0/0/1 works and appears in `show ip nat translations`. NTP from the inside address is translated the same way, as long as that subnet is in NAT-INSIDE. The tool includes the /30 links in NAT-INSIDE (S3-Q2: `permit 192.168.90.0 0.0.0.3`). The reply to FW1 also comes from G0/0/1, which is the address FW1 polls, so that is fine.
- **Bug: with No NAT ticked**, the tool still writes `ntp source GigabitEthernet0/0/1` (i_ntp.js, i_py3.js). R2's NTP then leaves from a private, untranslated address (10.1.1.101 in PY8, 192.168.2.102 in **PY3**). Replies can never come back, so R2 never syncs. PY3 is the real NTP past paper, and the new public-block warning steers the student to tick No NAT on it. So this combination is likely, not theoretical. Fix: when `cfg.noNat` is set, do not write `ntp source` (or point it at an interface whose address is in the public block, if one exists), and change the note and warning text.
- Secondary: `inP` is "first non-WAN port with an IP". If an edge router has two inside ports and the clients poll the other one, the `ntp source` changes the reply source. This is rare in the papers. Prefer the port facing the NTP clients, or skip `ntp source` when there is more than one inside port.
- About 172.17.9.18 (the ISP next hop) as the time source: the tool does **not** imply it. A blank server gives `<NTP_SERVER_IP>` plus a warning. The xcheck run and sink.js typed it ("HANDOVER T10-B convention"). Nothing shows that the rack ISP runs NTP. Treat it as unproven. A literal public IP (time.google.com 216.239.35.0 / .4; a DNS name would need `ip name-server`) is the more defensible "Internet time source", provided campus egress lets UDP 123 out. Both need `show ntp associations` on the rack before Wednesday. If neither answers, the realistic fallback is to tell the examiner. Adding `ntp master` is an extra line and contradicts "synchronising with an Internet source".
- The tool cannot keep the key when the Internet server *does* share the key (for example, a paper that gives an in-lab NTP server "on the Internet" with the key). There is no override except the Extra lines box. This is a minor gap.

## J. Transit-switch rule (L2 switch with a router/firewall neighbour and an L3 uplink outside its ranges stays transit even with PC ranges): warranted (fixes the sw2bug case), with one failure case
- It fixes the rack bug from 14:38: adding spare-port ranges on SW2 in Q3 joined rewrote the uplinks, R1 and FW1. sw2bug.js passes, and A1/A3 are unchanged.
- Failure case (j_tr.js): an access switch with PCs (SW1 G1/0/1-20 VLAN 10), R1 on a spare port (G1/0/23) and the uplink to DSW1 on G1/0/24 (outside the range). It is classed as transit. The uplink becomes `access vlan 1`, DSW1 G1/0/1 becomes routed with 192.168.10.1/24, and VLAN 10 PCs have no gateway. The path check shows **XX**, so the student would see it. No past paper has this shape (routers sit on switches without PCs: A3 SW2, senior's SW2). Without the second clause, it would trunk correctly.
- Fix (optional): keep a switch with PC ranges as transit only when none of its PC VLANs has a gateway reachable through the router/FW port. Simpler: only when the router/firewall port itself is outside every range **and** the switch has a second L3 uplink (A3 SW2 has two DSW uplinks). At least, add a Checks hint that "SW1 is treated as a transit switch".

---

## Priority list
1. **I + B together:** No NAT + Internet NTP writes `ntp source <private inside port>`, so R2 never syncs. PY3 (the real NTP paper) is exactly this case once the student follows the new No-NAT warning.
2. **B:** path checks still say "NAT" / "static NAT" and OK with No NAT ticked. There is no warning for private inside or DMZ subnets under No NAT (PY8 "Suitable IP" + Assume gives a private web server and a false OK).
3. **F:** a stray port address silently turns an intended DSW–DSW trunk into an overlapping routed port. Add a warning and an overlap check.
4. I (marking): `ntp authenticate` is absent on R2 on purpose. That is technically right, but test it on the rack and be ready to explain it. The ISP next hop 172.17.9.18 as a time source is unproven.
5. C: VLAN tracks are inert (4 extra lines) when a DSW–DSW trunk carries the VLANs. Restrict them to the no-trunk case and relabel the tick.
6. J: a rare transit misclassification (caught by the path check). A: stale help text. Detect: no ISP2 / No NAT.
