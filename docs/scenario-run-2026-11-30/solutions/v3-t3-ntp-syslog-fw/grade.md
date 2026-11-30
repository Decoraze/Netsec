# v3-t3-ntp-syslog-fw: grade

**PASS** (no TOOL-BUG, no HIGH hand item). TOOL-BUG 0 | HAND 7 | PAPER 1 | FLUFF 2

What the tool printed works on the rack and matches RACK-FACTS: FW1 set-up (Vlan1 cleared, `clear configure nat`, three routed ports, default route), the syslog permit `permit udp host 10.1.40.2 host 172.16.60.10 eq syslog` written by the tool itself in the same list as the web permit, ICMP inspection, FW1 `ntp ... key 1 source outside`; R2 with key + trusted key and no `ntp authenticate`, `ntp source GigabitEthernet0/0/1` so its requests are translated, routes to both inside networks, `service timestamps log datetime msec`, `logging trap warnings`.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 7 values | R2, FW1 | `ntp authentication-key 1 ...`, `ntp trusted-key 1`, FW1 `ntp server 10.1.40.2 key 1 source outside` | Paper: key number 12. Fixed at 1 in the tool. Change it in all five places (2 on R2, 3 on FW1) or FW1 stops synchronising. | HAND, edit 5 lines, 30 s | MED |
| 2 | 2 missing | R2 | `ntp server 216.239.35.0` only | Missing ` prefer` on it and `ntp server 216.239.35.4`. One server box. | HAND, 2 lines, 15 s | MED |
| 3 | 2 missing | R2 | missing: `access-list 10 permit host 216.239.35.0`, `access-list 10 permit host 216.239.35.4`, `access-list 20 permit host 10.1.40.1`, `ntp access-group peer 10`, `ntp access-group serve-only 20` | Requirement 3. The tool offers serve-only for a master only. Lab form: lab3.4 Notes lines 251-253. | HAND, 5 lines, 45 s | MED |
| 4 | 2 missing | R2 | missing: `logging buffered informational` (or `logging buffered 6`), `no logging console` | Requirement 4, no setting. | HAND, 2 lines, 15 s | MED |
| 5 | 6 scope | R2 | ` permit 172.16.60.0 0.0.0.255` in NAT-INSIDE | Paper: PC-S's network is not translated. The list cannot leave a network out. PC-S is still not reachable from the Internet (dynamic translation only), so only the wording of the paper is broken. Delete the line before pasting. | HAND, delete 1 line, 5 s | LOW |
| 6 | 7 values (caught by hand) | FW1 | ticking the Syslog role on PC-S renames E1/2 to "pcs", security level 50, and drops the Vlan1 clean-up | Silent side effect; visible in the printed nameif. Set the zone back to inside / 100. | HAND, 20 s | MED |
| 7 | 7 values (caught by hand) | R2 | Appendix A typed by hand: web server 203.149.210.25, pool .26 to .30 | The tool default is the last usable address for the server (the form proven on the rack). The paper wants the first; the tool warns about the overlap with the pool, which is good. | HAND, 40 s | LOW |
| 8 | 7 values | R2 | `ip nat inside source list NAT-INSIDE pool PUBLIC overload`, ` permit 10.1.40.0 0.0.0.3` | Paper says "many-to-one through G0/0/0" for 172.16.50.0/29 only. RACK-FACTS: interface PAT does not reach the Internet on these racks, the pool does; and the link network must be translated or R2's own NTP requests (source G0/0/1) never come back. The tool's form is the one that works. | PAPER | LOW |
| 9 | 6 scope | R2 | `logging source-interface GigabitEthernet0/0/1` | Not asked, but it pins the source to 10.1.40.2, the address the FW1 rule names. | FLUFF | LOW |
| 10 | 8 check | - | test step "PC-S ping 8.8.8.8: Replies" | The paper says PC-S needs no Internet access. | FLUFF | LOW |

## HAND STEPS the student must repeat
1. Rack 1C ISP1; Appendix A boxes typed so the web server is .25 and the pool .26 to .30.
2. PC-S Syslog server role, then FW1 zone E1/2 back to inside / 100.
3. NTP key text Clock-K3y-1C; R2 client of 216.239.35.0 (authenticated kept); FW1 client (auto), authenticated.
4. R2 Syslog: warnings, source G0/0/1, timestamps.
5. Edit key 1 to 12 everywhere, delete the 172.16.60.0 line from NAT-INSIDE, then type on R2 (about 2 minutes):
```
ntp server 216.239.35.0 prefer
ntp server 216.239.35.4
access-list 10 permit host 216.239.35.0
access-list 10 permit host 216.239.35.4
access-list 20 permit host 10.1.40.1
ntp access-group peer 10
ntp access-group serve-only 20
logging buffered informational
no logging console
```
