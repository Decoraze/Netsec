# v3-mix1-q2: grade

**FAIL** (1 TOOL-BUG, HIGH). TOOL-BUG 1 | HAND 3 | PAPER 1 | FLUFF 1

Correct and checked: Appendix A for rack 1C (f = 3: 172.17.9.13/30, ISP .14, block 203.149.210.24/29, Lab1.6Ex
p6-p7), static NAT .25, pool .29 - .30 with mask .248 and overload, both routes, FW1 names/levels/addresses,
`clear configure nat`, OUTSIDE-IN with exactly the two permits and its access-group, ICMP inspection, the
Slowloris class/policy on outside with `per-client-max 15` (errata form), ANTI-SPOOF inbound on G0/0/1 with the
link /30 permitted (FW1's NTP requests pass), Syslog host/trap/timestamps, FW1 NTP lines (errata form).

## Findings

1. **TOOL-BUG, HIGH. Rule 4 interaction (NTP keys differ between the two ends of a leg).** R2:
   `ntp authenticate` and `ntp server 0.sg.pool.ntp.org key 1`. The Internet source has no key, so R2 never
   synchronises, and FW1 (client of R2) never does either. Also missing: `ntp source GigabitEthernet0/0/1`,
   which RACK-FACTS needs so the request leaves with a translated address. Cause, read in `engine.js` line 494:
   the "Internet time source" branch runs only when the server box parses as an IP address (`ip2n(ns)`); a host
   name falls to the internal-server branch. Proven: the same driver with an IP address in the box prints
   `ntp authentication-key 1 ...`, `ntp trusted-key 1`, `ntp source GigabitEthernet0/0/1`, `ntp server <ip>`,
   no `ntp authenticate`, plus a warning. No warning is printed for the host-name case.
2. **HAND, MED, easy but on two devices. Rule 7 values.** The paper says key number 5. The tool prints key 1
   everywhere (hard-coded; only the key text can be set). Both ends agree so it synchronises, but the number is
   wrong. Change 1 to 5 in the three FW1 lines (`authentication-key`, `trusted-key`, `server ... key`) and the
   two R2 lines (`authentication-key`, `trusted-key`).
3. **HAND, LOW (only if the host name is kept).** No setting for `ip name-server 8.8.8.8` on R2. Simplest
   repair of findings 1 and 3 together: type a time server's IP address in the box instead of the name.
4. **HAND, LOW. Paste misses** (fixed by hand here): the PC-C row is BAD (gateway cell "FW1 E1/4" read as a
   port, the tool says so); "spoofed source IP addresses" did not tick ANTI-SPOOF; "first usable / last two
   usable" needs Appendix A typed by hand (the formula default is pool .25 - .29, static .30).
5. **PAPER, LOW.** (a) `NAT-INSIDE` also permits 192.168.100.0/30; the paper says "every other host of PC-C's
   network". It is needed for the rack-proven NTP form (`ntp source` inside port) and for FW1's own pings; no
   asked flow changes. (b) The paper's own NTP answer (source by name, `ip name-server 8.8.8.8`, no
   `ntp source`) conflicts with RACK-FACTS: R2's own packets leave with the ISP-link address, which does not
   reach the Internet, so the name lookup and the NTP request would both fail on the rack as the paper writes
   them.
6. **FLUFF, LOW.** FW1 `set connection conn-max 100 per-client-max 15`: the total limit of 100 is not asked
   (tool default). Harmless for the demo.

## Hand steps the student must repeat

- Grid: PC-C = 192.168.50.10/28. R2: tick ANTI-SPOOF. Appendix A typed: static .25, pool .29 - .30.
- FW1 Slowloris max per client = 15. PC-C: Syslog role. R2 Syslog: on, warnings, timestamps.
- R2 NTP client, FW1 NTP client (authenticated), NTP key text Rack1C-Time.
- By hand on R2 (finding 1), if the output is used as printed: `no ntp authenticate`, replace the server line
  by `ntp source GigabitEthernet0/0/1` + `ntp server <IP of an Internet time server>`.
- By hand (finding 2): key number 1 -> 5 on FW1 and R2.
