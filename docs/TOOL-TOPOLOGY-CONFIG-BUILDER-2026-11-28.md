# Topology → Config builder (built 28 Nov 2026, revised the same day after two review agents)

**File:** `ict2217-topology-config-builder.html` (one file, about 200 KB, works with no internet). Sent to Aurelius in the chat on 28 Nov. Built from `BUILD-SPEC-TOPOLOGY-CONFIG-TOOL-2026-11-28.md`. To change the tool in a new chat, attach the HTML file: all the code is inside it.

## What it does
1. Drag devices onto a canvas (router, L3 switch, L2 switch, firewall, PC, server, ISP, attacker).
2. Cable: click device A, pick its port, click device B, pick its port. Real rack ports are built in (C9200L, C9300L, FPR1010, C8200L). A Packet Tracer toggle switches the port names.
3. Right-click a device: port ranges and VLANs, defences per range, router and firewall tasks, Topic 3 (secure management), server roles.
4. Addresses: paste the paper's table or type in the grid. "Suitable IP" and "Refer Appendix A" are filled in (teal) with the rule shown.
5. Results: one config per device with Copy, a checks tab (warnings, path check, list of lines added automatically and why), addressing table, verify + demo steps, printable written answer.

Extras: question-text detector (ticks what it finds, each tick can be undone), "Mark these configs as already typed" then "Show only the new lines" for the next question, autosave, export and import, presets (Past Q1, Past Q2, Past Q1+Q2+Q3, This year).

## Test results (driven through the real page, empty canvas each time)
| Scenario | Result | Effort |
|---|---|---|
| S1: past Q1 (VLANs, DHCP on R1, HSRP, starvation, DAI) | pass | 6 drags, 30 clicks |
| S2: past Q2 (firewall, NAT, web server, Slowloris, anti-spoof) | pass | 4 drags, 16 clicks |
| S2-alt: ping sweep / port scan version | pass | 4 drags, 16 clicks |
| S3: join Q1 and Q2 with one cable, new lines only | pass | 4 clicks |
| S4: this year's layout, all by hand, no detector | pass | 10 drags, 59 clicks |

No page errors and no network requests. Tested in Chromium only.

## Revision 2 (28 Nov, afternoon): changes after two independent review agents

Two agents tested the first build: one used the presets on the leaked AY2024-25 paper (hybrid), one built everything by hand from an empty canvas as a first-time user. Both found the presets match the paper exactly, every requirement met, and no syntax errors. They also found these problems, now fixed:

| Problem | Fix |
|---|---|
| Q1 says "if DSW1 or DSW2 is down" it must still work. R1 had one static route through each L3 switch, so replies could go to the dead one. FW1 (Q3) pointed at DSW1 only. | "Uplink HSRP" is now **Auto**: DSW1 and DSW2 routed ports get `standby 1 ip <last usable>` (192.168.30.86 in the past paper); R1 and FW1 route to that virtual address. Right-click an L3 switch to turn it off (gives the old cheat-sheet routes). |
| Q3's new lines removed a route on the DSWs (`no ip route 0.0.0.0 0.0.0.0 192.168.30.81`), but the paper says "Do not remove existing configurations". | An L3 switch no longer gets a default route when there is no ISP (Q1 never needed it). Q3 now only adds `ip route 0.0.0.0 0.0.0.0 192.168.30.84`. |
| On a reset firewall, `enable` and `configure terminal` ask questions that swallow pasted lines. | Copy leaves out those two lines (tick-box, on by default). They are greyed out in the card with "type this yourself". Copy also adds one extra Enter on IOS devices to confirm the save prompt. |
| A factory-default FPR1010 has `nat (any,outside) dynamic interface`, which blocks outside users from a server behind the firewall. | Firewall configs start with `clear configure nat` (real rack mode only). Harmless if the rule is not there. |
| HSRP addresses overflowed when the gateway is the last usable address (.254 gave .255 and the next subnet). | They count down instead (.252 and .253). |
| A VLAN prefix box showed "/24" but was empty, so nothing was generated. | Gateway typed with no prefix now assumes /24 and says so in Checks. |
| "Add port range": the cursor landed in the VLAN box and a port range typed there was accepted silently. | Cursor lands in Ports with the text selected; a non-number in VLAN turns red and is reported. |
| "Past Q1+Q2+Q3" showed everything, not what Q3 adds. | That preset now loads with Q1 and Q2 marked as already typed and "Show only the new lines" ticked. |
| Smaller: cable mode stayed on after a right-click; "How to use it" could not be brought back; host roles were collapsed on PCs. | Right-click leaves cable mode; Help button; roles always visible. A rack reminder was added to the Appendix A box (racks are first come, first served). |

Not changed (deliberate, both agents called them harmless extras): `enable secret` with AAA, every inside subnet in NAT-INSIDE, `spanning-tree mode rapid-pvst`.

## Time estimate against the 1 h 30 (from counted actions, not timed on a rack)

Counts measured by the agents: Q1 by hand = 6 drags, 7 cables, 15 clicks, 84 typed characters (151 config lines over 5 devices). Q2 = 4 drags, 3 cables, 10 clicks, 35 characters (67 lines, 2 devices). Q3 = 1 cable, 2 clicks. This year's layout = 10 drags, 10 cables, 20 clicks, 90 characters (185 lines, 5 devices). Model: 4 s per drag, 12 s per cable, 3 s per click, 0.5 s per character, plus reading and checking time.

| | Leaked paper, hybrid (preset, check, paste) | Unseen paper, pure tool (by hand) |
|---|---|---|
| Tool: read paper, build, check | ~10 min | ~20 min |
| Cable the rack | ~10 min | ~10 min |
| Paste configs (13 pastes) | ~20 min | ~20 min |
| PC setup + verify | ~16 min | ~16 min |
| Demo with examiner | ~15 min | ~15 min |
| Total | ~70 min | ~80 min |

This year's single layout by hand: about 47 minutes.

## Still not covered by the tool
- Kali attack commands for the demo (the prof's notice says to bring the Kali USB). They are in the lab notes.
- PC and server settings, rack cabling, verification on the devices.

## Revision 3 (Sun 29 Nov, morning): coverage audit by four agents

Four agents compared the tool with every Topic 1, 2 and 3 lab sheet and with every past paper on file.

**Rule found in the Lab 2.2 sheet:** do NOT enter `write memory` or `copy running-config startup-config` on any device without being told to; "violators will have marks deducted". The tool no longer ends configs with the save command. Tick "End with the save command (only if told to save)" in Results when the paper says to save.

Added or fixed:
- **Custom ACLs** (Lab 2.1, Lab 1.7) on routers, L3 switches and the firewall: short rule form (`permit tcp 192.168.10.0/24 192.168.2.100 80`) is expanded to the full line with wildcard (mask on the ASA), then applied to an interface, zone or the vty lines.
- **Extra lines** box on every device for anything not covered.
- Switches: "Make this switch the spanning-tree root" (root guard adds it by itself), separate VLAN for unused ports when double tagging is on (native 999, unused 100, both editable), SPAN source/destination, warning when a static-IP host sits on a DAI / IP Source Guard port, port-security maximum only when a number is given, management port uses the built-in `Mgmt-vrf` on Catalyst switches.
- Routers: anti-spoofing is one ACL per inside port (past paper output unchanged); ping sweep / port scan ACL also works on a router with no ISP link (cable an Attacker to the port); bogon list as in Lab 2.4 Figure 8; PAT-on-interface case fixed.
- Firewall: limits for SYN flood / Slowloris are fields; same-security tick; a zone typed as "outside" gets the web permit; shun line.
- Topic 3: accounting matches Lab 3.4 (both servers, `stop-only` for commands) with a "TACACS+ only" tick; console `login local`; `service password-encryption`; SSH retries and time-out; syslog source interface; NTP client can use a neighbour that syncs upstream.
- Warnings when the web server's public address is inside the NAT pool.

- Verify + demo tab now starts with **PC and server setup**: for every PC and server, the Kali lines and the Windows lines with the real address, mask and gateway, plus `sudo systemctl start apache2` for a web server (Lab 2.6 step 1.6: PC-B web server runs on Kali). Added 29 Nov 10:15.

- **First / last usable shortcut** (29 Nov 10:30): in any address box or VLAN gateway box type `192.168.30.80/29 last` (or `first`) and press Enter; the tool writes the real address. The word alone works when the row already has an address and prefix. The table-paste box reads "(first usable)", "(last usable)" when the network is on the same line, and "(use appropriate IP addresses)" as automatic.

Past papers (verdicts from the agent): AY2024-25 Q1, Q2, Q3 and the ping sweep version: fully answered. Senior's actual Dec 2024 rack exam (R1 cabled straight to both DSWs, zone "web"): fully answered. This year's written paper: fully answered. AY2024-25 written ("PC-B reaches the web server but not the Internet"): needs a custom ACL (now possible in the tool). ICT2203 Q2 and a second senior's notes: fully answered. ICT1010 (router-on-a-stick, ISP router, loopback): not answerable, prerequisite module.

Still by hand (Extra lines box): OSPF, EtherChannel, router-on-a-stick, loopbacks, more than one privilege user or parser view, `clock timezone`, `ntp peer`, HSRP group number or priority other than the defaults, a custom DHCP exclusion range.

Known limit: in the senior's Dec 2024 layout (no DSW1-DSW2 cable), pulling the SW1-DSW1 cable can leave R1 sending some replies to DSW1. Static routes cannot fix that. Test on the rack if that layout appears.

## Deliberate differences from the Variant B runbook
- `enable secret` is written when AAA is on (Master Blocks T4-a).
- NAT-INSIDE lists every inside subnet (Master Blocks checklist).
- R1 also gets a route to the DSW1–FW1 /30.
- FW1 starts with `clear configure nat` (revision 2).

## Not yet proven on hardware (check on the rack Sun 29 / Mon 30 Nov)
- ASA Topic 3 lines (from Master Blocks T2, T8, T9-ASA, T10-B).
- DHCP relay through the firewall (relies on the relay using the SVI address as source).
- Uplink HSRP (revision 2, automatic): power off DSW1, then DSW2, and check DHCP renew and pings each time.
- `clear configure nat` and pasting from `hostname` on a reset FPR1010.
- Packet Tracer toggle does not rename ports already on the canvas.

## Open question for Aurelius
The prof's notice (see `PROF-IMPLEMENTATION-PRACTICAL-NOTICE-2026-11-26.md`) allows "any reference materials" on his own laptop. Aurelius reads that as covering the tool.
