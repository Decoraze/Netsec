# v3-t2-q2-r2-scan-nonat-1c: grade

**FAIL** (3 TOOL-BUG MED). The base network (no NAT, public /29 split into two /30 on DSW2) is right; both
filters on R2 differ from what the paper asks.

Rack 1C values checked against `Lab1.6Ex` Appendix A: correct. Lab 2.3 Notes read: `established`, the four
`match-all` flag lines (`+ack`, `+rst`, `+syn +ack`, `+fin`), `no ip unreachables`.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 7 values | R2 | `ip access-list extended EDGE-IN` / ` ip access-group EDGE-IN in`; `ip access-list extended ANTI-SPOOF` / ` ip access-group ANTI-SPOOF in` | Paper: the scan filter "is named INTERNET-IN", the source filter "has the number 121". Both ticks write fixed names; no name box, no warning. Same root as `EDGE-ANTISPOOF` in the Smurf scenario | TOOL-BUG | MED |
| 2 | 2 missing / 4 interaction | R2 | ` permit icmp any 203.149.210.24 0.0.0.7 echo-reply` (only line for ping answers); missing: a line that lets the ISP router's echo reply reach 172.17.9.13 | Paper: "R2 is still able to ping the ISP router". An inbound list also filters packets addressed to R2 itself; the reply from 172.17.9.14 to 172.17.9.13 hits `deny ip any any`. The TEST STEPS say this ping "fails, and that is normal", so the student will not repair it. RACK-FACTS records the same behaviour as by design when the paper does not ask for the ping; this paper asks for it. One line fixes it: `permit icmp any host 172.17.9.13 echo-reply` (or `echo-reply` to any destination) | TOOL-BUG | MED |
| 3 | 5 placement | R2 | ` ip access-group ANTI-SPOOF in` under G0/0/1; ` 10 permit ip 192.168.99.0 0.0.0.3 any` | Paper: "configure security on R2 G0/0/0", list 121 for traffic leaving, "Only packets from your own public IP address block may leave", two lines; the link network in the list is under Not asked and check 8.6 expects DSW2's own ping to the Internet to fail. As printed the filter sits on the other port and lets the private source 192.168.99.x out to the ISP (there is no NAT here to hide it). The two /30 permits together do equal the /29 | TOOL-BUG | MED |
| 4 | 2 missing | R2 | ` permit tcp any 203.149.210.24 0.0.0.7 established` (one line for the whole block); missing: `established` for 203.149.210.28 0.0.0.3 only, and four flag lines towards PC-B | Paper: returning TCP for VLAN 10 by one line, for PC-B by its TCP flags, one line each, so the examiner can read the counts. No setting. Reachability is the same; the asked form is not there. Lines to type (Lab 2.3 Notes): `permit tcp any host 203.149.210.26 match-all +ack`, `... match-all +rst`, `... match-all +syn +ack`, `... match-all +fin` | HAND | MED |
| 5 | (steps) | builder | four `TABLE BAD` rows ("first / last usable of the lower / upper subnet"); grid VLAN 20 = 203.149.210.25/30, VLAN 10 = 203.149.210.29/30, PC-B .26, PC-A .30 | The table box cannot split the Appendix A block. The student works out the two /30 by hand and types four addresses. The rows are flagged BAD, so it cannot be missed | HAND | MED |
| 6 | (steps) | builder | VLAN 10 and VLAN 20 mode static | Otherwise the tool warns "No DHCP server". Easy | HAND | LOW |
| 7 | 5 placement | R2 | ` permit udp any eq domain 203.149.210.24 0.0.0.7` | Paper: DNS answers from 8.8.8.8 only. The source is `any`: wider than asked, still narrow (source port 53) | FLUFF | LOW |
| 8 | 7 values | DSW2 | ` name VLAN10`, ` name VLAN20` | Paper: USERS and DMZ. Fixed names, no box | FLUFF | LOW |

Checked and fine: no translation at all; R2 default route and two /30 routes through 192.168.99.2 (accepted by
the paper); DSW2 `ip routing`, routed port, SVIs .29/30 and .25/30, default route; `EDGE-IN` has www to
203.149.210.26 first, a typed-out `deny ip any any` without log, and `no ip unreachables` on G0/0/0; the source
filter ends with `deny ip any any log`.

## Is the hand work realistic in exam time?

Findings 1 to 4 together mean the student rewrites both lists. That is about 14 lines, all from Lab 2.3 / 2.4;
realistic, but the tool's two ACL blocks are then a draft, not an answer. As it should be pasted on R2:

```
ip access-list extended INTERNET-IN
 permit tcp any host 203.149.210.26 eq www
 permit tcp any 203.149.210.28 0.0.0.3 established
 permit tcp any host 203.149.210.26 match-all +ack
 permit tcp any host 203.149.210.26 match-all +rst
 permit tcp any host 203.149.210.26 match-all +syn +ack
 permit tcp any host 203.149.210.26 match-all +fin
 permit udp host 8.8.8.8 eq domain 203.149.210.24 0.0.0.7
 permit icmp any any echo-reply
 deny ip any any
ip access-list extended 121
 permit ip 203.149.210.24 0.0.0.7 any
 deny ip any any log
interface GigabitEthernet0/0/0
 ip access-group INTERNET-IN in
 ip access-group 121 out
 no ip unreachables
```

(and no `ip access-group` on G0/0/1).

## HAND STEPS the student must repeat

- Work out the split: lower 203.149.210.24/30 (VLAN 20), upper 203.149.210.28/30 (VLAN 10).
- Grid: VLAN 20 gateway 203.149.210.25/30, VLAN 10 gateway 203.149.210.29/30, DNS 8.8.8.8; PC-B
  203.149.210.26/30, PC-A 203.149.210.30/30; both VLANs mode static.
- Replace the tool's two ACL blocks on R2 by the block above.
- Ignore the TEST STEPS row that says R2's ping to 172.17.9.14 fails "and that is normal": with the echo-reply
  line it must work.
