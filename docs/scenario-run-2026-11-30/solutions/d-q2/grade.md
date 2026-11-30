# d-q2 grade

**FAIL** | TOOL-BUG 1 | HAND 4 | PAPER 1 | FLUFF 1

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 4 interaction (NTP keys differ between the two ends) + 3 prerequisite | R2 | `ntp authenticate` and `ntp server 0.sg.pool.ntp.org key 1`; missing: `ip name-server 8.8.8.8` | Verified in engine.js line 494: the "Internet time source" branch (no `ntp authenticate`, no key on the server line) is taken only when the server box holds an IP address (`ip2n(ns)!==null`). A host name falls into the authenticated branch. The pool server does not have key 1, so R2 never syncs and FW1 (which syncs from R2) never syncs either. There is also no setting for a name server (0 hits for `name-server` in the engine), so the name does not even resolve. The lab example (lab 3.4/3.5 Notes: R1 has only `ntp authentication-key` + `ntp trusted-key` and a plain `ntp server 0.sg.pool.ntp.org`) and RACK-FACTS both show the right form. No warning is printed and the proof row promises "Clock is synchronized". | TOOL-BUG | HIGH |
| 2 | 8 check / paper design | R2 | `ntp server <Internet>` with "No NAT" | With no NAT, R2's own addresses are 172.27.47.153 and 192.168.2.102, both private. RACK-FACTS: "With no NAT, ping 8.8.8.8 from a private link address fails by design" and "the ISP only carries the public block". On today's racks R2 therefore cannot reach any Internet time source in this design, whatever the NTP lines are. This comes from the old ICT2203 paper (its ISP link was reachable), not from the tool; but the tool's proof row "R2: Clock is synchronized" contradicts its own test text two lines above ("pings from R2 fail and that is normal"). Worth a warning in the tool when "No NAT" and an Internet NTP source meet on the edge router. | PAPER | HIGH for the NTP marks on a current rack |
| 3 | 6 scope | FW1 | `set connection conn-max 100 per-client-max 10` | `per-client-max 10` is the asked limit (option confirmed in lab-errata). `conn-max 100` is the builder default, not asked; it caps the whole site at 100 connections. | FLUFF | LOW |

Checked and fine: no NAT lines anywhere and FW1's factory NAT cleared; route to 129.126.164.156/30 via 192.168.2.101;
ANTI-SPOOF inbound on G0/0/1 permits PC-C's /30 and the FW1 link (so FW1's NTP to R2 passes) and denies the rest;
FW1 permit to 129.126.164.157 tcp/80 with its access-group; Slowloris as its own policy on outside, global policy keeps
`inspect icmp`; FW1 NTP lines match lab-errata (key 1, trusted, authenticate, server R2 key 1 source outside); key
number and string agree on R2 and FW1. Rack values x = 20: .153 / .154 / 129.126.164.152/29 / .157 / .158: correct.

## HAND STEPS the student must repeat

1. (HAND, MED) Addresses typed by hand: Appendix A boxes (edge 172.27.47.153/29, ISP .154, public 129.126.164.152/29),
   grid R2 G0/0/0, FW1 E1/1 (the table says "FW", canvas says FW1), PC-C 129.126.164.157/30. Note: the two formula cells
   were marked "TABLE ok" but read as 172.27.47.8 and 129.126.164.8: an "ok" that is wrong. Only this old paper has
   formula cells.
2. (HAND, MED, needs thought) R2: tick "No NAT" (PC-C carries a public address; the question never says "without NAT").
3. (HAND, MED, the paste gives a hint) NTP: key SUPERSECRET in Names and secrets; R2 = NTP client of the Internet source;
   FW1 = NTP client with authentication, server left empty (R2 is picked).
   **To avoid finding 1: type an IP address, not a name, in R2's server box.** If a name must be used, fix R2 by hand:
   delete `ntp authenticate`, change the server line to `ntp server 0.sg.pool.ntp.org` (no `key 1`), add
   `ip name-server 8.8.8.8` before it.
4. (HAND, LOW, easy) FW1 Slowloris per-client limit = 10; PC-C: tick the Web server role (the Checks tab asks for it).
