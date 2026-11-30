# v3-t3-ntp-syslog-fw: builder notes

Rack: `session(..., '1C', 1)`, then Appendix A typed by hand (raw) so the web server gets .25. Devices 2 configured (R2, FW1) + PC-S, PC-B, ISP.

## By-hand steps (8 `s.hand`)
- Appendix A typed: edge 172.17.9.13/30, ISP 172.17.9.14, block 203.149.210.24/29, static 203.149.210.25 (part 3: the web server gets the first usable address). The tool default puts the web server on the last usable address, .30.
- PC-S: ticked the Syslog server role.
- Names and secrets: NTP key text Clock-K3y-1C.
- R2 NTP: client of 216.239.35.0 (one server box), authentication kept on so R2 holds the key.
- FW1 NTP: client, server on auto (it resolved to R2's 10.1.40.2), authentication on. The source "outside" was written by itself.
- R2 Syslog: level warnings, server PC-S (from its role), source G0/0/1, timestamps on.
- Appendix A pool typed as .26 to .30, after the warning that the web server .25 was inside the pool .25-.29.
- FW1 Zones: E1/2 renamed inside, level 100. Ticking the Syslog role on PC-S had made it "pcs" at level 50, and the `interface Vlan1 / no nameif` block was then dropped.
- The FW1 permit for syslog from 10.1.40.2 to PC-S was written by itself from the syslog flow.

## BAD table rows
- none

## Warnings (final run)
- R2: the NTP server 216.239.35.0 is on the Internet; `ntp authenticate` is left out on purpose. This is informational and matches part 3 ("R2 holds key 12 and trusts it").

## GAPs
- GAP: only one NTP server. The second Internet server 216.239.35.4 and `prefer` on 216.239.35.0 are missing.
- GAP: the NTP key number is fixed at 1; the paper asks for key 12 (FW1 and R2).
- GAP: no `ntp access-group peer 10` / `serve-only 20` with standard lists 10 and 20 on R2 (requirement 3). Serve-only exists only for an NTP master.
- GAP: no `logging buffered informational` and no `no logging console` on R2 (requirement 4).
- GAP: NAT-INSIDE cannot leave out a subnet. It also covers 172.16.60.0/24 (PC-S) and 10.1.40.0/30; part 3 says PC-S's network is not translated.

## At a glance
- The test steps expect "PC-S ping 8.8.8.8: Replies", but part 1 says PC-S does not need Internet access. This is harmless but not what the paper wants.
- Ticking a server role on the inside PC changed the firewall zone guess to a level-50 zone named after the PC. The student has to fix it by hand.
