# Cross-check of the 10 exam-style sets (29 Nov 2026, night)

Source: NetSec_Exam_Style_Sets_v1.pdf (S1-Q1 … S5-Q2), rack 1D. Two independent answers per sheet:
- `manual/`: written by hand from the lab conventions, without the tool.
- `tool/`: built in the tool the way the student would, re-run after the fixes below.

## Result
| Sheet | Tool | Differences from the hand answer |
|---|---|---|
| S1-Q1 | covered | Unnamed DSW1–FW1 link: tool assumes 10.255.0.0/30, hand used 10.3.2.0/30 (both suitable). FW1 port to R1: both now level 50 (tool "dmz", hand "server"). Tool uses specific routes, hand a default route on DSW1. |
| S1-Q2 | covered | No device named for the ping sweep defence: tool ticked FW1 only, hand did FW1 and R2 EDGE-IN. Your choice; both were rack-tested on 29 Nov. |
| S2-Q1 | covered | Same lines apart from names. |
| S2-Q2 | covered (typed Appendix A pool end .38 for "all usable") | Same; tool also permits the two /30 links in ANTI-SPOOF and NAT-INSIDE. |
| S3-Q1 | covered | HSRP group 50 (tool) vs 1 (hand); tool adds spanning-tree root on the HSRP active switch. |
| S3-Q2 | covered | Internet time source: tool uses the typed IP (agent typed the ISP 172.17.9.18), hand used 216.239.35.0. Both write no key and no `ntp authenticate` towards it; tool adds `ntp source <inside port>` so NAT translates R2's NTP packets. |
| S4-Q1 | covered | Same (`maximum 1` is the default). |
| S4-Q2 | covered (ISP2, No NAT) | Same. |
| S5-Q1 | **gap: router-on-a-stick** (Extra lines) | Subinterfaces and the trunk to R1 typed by hand. |
| S5-Q2 | covered | Tool also writes a 2-line SW3 config; the sheet says SW3 needs nothing, so skip it on the rack. |

## Tool faults found and fixed
1. IP + MAC spoofing with auto-recover did not write `errdisable recovery cause psecure-violation`.
2. A firewall port that reaches only a router (R1 as DHCP server) became a second "inside" at level 100, so the DHCP relay needed same-security-traffic. Now level 50.
3. An L3-switch-to-L3-switch cable with a typed address became a trunk with HSRP. Now a routed link.
4. The detector missed "sending spoof IP addresses out to the Internet".
5. The table box put a PC's line on the first switch with that port number. Now it uses the named switch, or the switch the PC is cabled to, and keeps the PC's own address.
6. Edge router syncing to an Internet NTP source: no key towards it, no `ntp authenticate`, `ntp source <inside port>`.

Regression test: `tool/xfix.js`. All other tests still pass.

Not checked on hardware: fixes 2, 3, 6.
