# d-ntp: builder notes

Paper layout: old format. Driver built from "## Question" only. NTP sits on top of a-q2, so the driver repeats
solutions/a-q2 step for step, then `s.baseline()`, then the NTP question. Pasted for the NTP part: "Rack 7E"
through "When ready, inform the examiner for demo." (not the "Demo" note under it).

Rack: `session('d-ntp', '7E', 1)`.
Devices: 2 configured (FW1, R2) + PC-B + ISP.

## By-hand steps (7 in the driver: 3 repeated from a-q2, 4 new)
Repeated from a-q2: typed Appendix A with static .73; FW1 per-client max 10; pool .74-.78 (see a-q2/notes.md).
New:
- Appendix A box typed again. The NTP paste starts "Rack 7E", which put Appendix A back on the formula; the first
  run's update changed R2's static NAT to .78 and the pool to .73-.77 ("no longer in the full config: ..."). Same
  behaviour as in a-q3.
- Secrets: NTP key = SUPERSECRET (given by the paper; tool default NTPKEY).
- R2 Topic 3 NTP: client, "Authenticated (key 1)" ticked, NTP server = 0.sg.pool.ntp.org (decided). Auth stays
  ticked because R2 must hold key 1 to serve FW1; "The server also has the key" left unticked (the Internet
  source has no key).
- FW1 Topic 3 NTP: client, authenticated, NTP server = 192.168.40.102 (decided: R2 towards FW1).

## BAD table rows
none

## Question detect (NTP paste)
Ticked: "Rack 7E -> Appendix A set" only (overrode the typed Appendix A). Hint: "Syslog / NTP / ... tick them under
Topic 3 on the device". Nothing NTP-related is ticked by the paste.

## Warnings (1)
- [R2] G0/1/1 is the lab management port (same as a-q2; kept because the paper prints G0/1/1).
- No warning about R2's NTP server (see glance).

## Gaps
- GAP: name server 8.8.8.8 on R2 ("Decided": 0.sg.pool.ntp.org resolved through 8.8.8.8). No setting for a DNS
  server / domain lookup on a router.
- GAP: a host name as the NTP server. The box is "NTP server IP"; with a name in it the engine cannot see that the
  source is on the Internet (`ip2n` fails), so it takes the keyed-server branch instead of the "Internet source"
  branch.

## Glance
- UPDATE R2: `ntp authenticate` + `ntp server 0.sg.pool.ntp.org key 1` and NO `ntp source G0/1/1`. That
  contradicts "authentication between FW1 and R2 only": R2 will refuse the unkeyed pool server, and without
  ntp source its packets leave from the ISP-link address that NAT does not translate. R2 (and so FW1) would not
  sync as built. The builder printed no warning for it.
- UPDATE FW1: key 1 SUPERSECRET, trusted-key 1, authenticate, `ntp server 192.168.40.102 key 1 source outside`:
  as decided.
- TO UPDATE holds only NTP lines (after the Appendix A retype); the a-q2 part is unchanged.
