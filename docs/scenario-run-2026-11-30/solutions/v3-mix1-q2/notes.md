# v3-mix1-q2: builder notes

Run: `node solutions/v3-mix1-q2/driver.js`. 2 device blocks (FW1, R2), 0 warnings after the hand steps. Rack: `session(..., '1C', 1)`. The external attacker (a PC of another rack, "not configured") was not placed.

## By-hand steps (9)
1. Grid: PC-C = 192.168.50.10/28, because its table row was BAD (see below).
2. R2: ticked "Inside users spoofing IPs out to the Internet (ANTI-SPOOF)". The paste did not catch "sending spoofed source IP addresses out to the Internet" (the word "source" breaks its pattern).
3. Typed Appendix A: edge 172.17.9.13/30, ISP 172.17.9.14, block 203.149.210.24/29, pool .29-.30, static .25. The paper wants the web server on the first usable address and the shared addresses on the last two. The formula default is pool .25-.29 with static .30.
4. FW1 Slowloris "Max per client" = 15 (part 3). "Max connections" left at the default 100.
5. PC-C: ticked the Syslog server role.
6. R2 Topic 3 Syslog: on, level warnings, timestamps on. The server comes from PC-C's role.
7. R2 Topic 3 NTP: client, server `0.sg.pool.ntp.org` (part 3), "Authenticated (key 1)" left at its default (ticked).
8. FW1 Topic 3 NTP: client, server on auto (it resolves to R2 192.168.100.2), authenticated.
9. Names and secrets: NTP key = Rack1C-Time.

## BAD table rows
- `| PC-C | NIC | 192.168.50.10 | 255.255.255.240 | FW1 E1/4 | 8.8.8.8 |`: "no switch has a port range for E1/4 yet". The gateway column "FW1 E1/4" is read as a port. Typed by hand (step 1).

## Warnings
None after the fixes. Before step 1 there were three: no subnet for FW1 E1/4 - PC-C, no syslog server IP, and Slowloris needs the web server IP.

## Gaps
- GAP: NTP key number 5. The tool always writes key 1 (`ntp authentication-key 1`, `ntp trusted-key 1`, `... key 1`); only the key string can be set.
- GAP: no setting for a name server or domain lookup on R2 (`ip name-server 8.8.8.8`), which the hostname time source needs (part 3).

## At a glance
- R2 NTP looks wrong: `ntp authenticate` plus `ntp server 0.sg.pool.ntp.org key 1`. The Internet source has no key, so R2 never syncs and FW1 then gets no time. The tool's Internet-source handling (key and trusted-key only, no authenticate, `ntp source` inside) applies only when the server box holds an IP address, not a hostname.
- NAT-INSIDE also permits 192.168.100.0/30 (the R2-FW1 link). The paper says "every other host of PC-C's network".
- The web server's static NAT is .25 and the pool is .29-.30, as the paper asks (via the typed Appendix A).
