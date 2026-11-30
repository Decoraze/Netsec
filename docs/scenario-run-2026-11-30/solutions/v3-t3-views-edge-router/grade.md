# v3-t3-views-edge-router: grade

**FAIL** (2 TOOL-BUGs). TOOL-BUG 2 | HAND 5 | PAPER 1 | FLUFF 0

Lab text for views (Lab3.3) is not available in ../lab-text and there is no Projects tool here; view lines judged from IOS-XE syntax I am sure of. builder.txt now carries the "part 2" block, graded below.

Correct as printed: FW1 (zones, default route, one web permit, ICMP inspection), R2 NAT (static .25, pool .26 to .30), routes, SSH block, `enable secret Root-V1ew-1C` before `aaa new-model`, `NO-SSH-IN` in on G0/0/0 (deny tcp 22 to 172.17.9.13, permit the rest). The part 2 lines themselves are valid (`parser view`, `secret`, `commands exec include all show`, `parser view SUPPORT superview`, `view SHOWVIEW`) and the instruction "enable view first" is right. vty login works without a list (with `aaa new-model` and no login list, vty falls to the local users and the console asks nothing), which happens to be what requirement 1 wants.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 3 prerequisite | R2 | `ntp server 0.sg.pool.ntp.org` with no `ip name-server` and no `ntp source GigabitEthernet0/0/1` | Verified in the source (line 798: the Internet-NTP branch needs a numeric address). With a host name the tool prints the bare line, no name server, no source port and no warning. On the rack: IOS tries to resolve the name while the paste runs, finds no server, and refuses the line (the paste also stalls for the lookup time-out). Even with a name server, the lookup and the NTP request would leave from 172.17.9.13, which the ISP does not carry (RACK-FACTS). Requirement 4 fails. With an IP typed the tool does it right (see v3-t3-ntp-syslog-fw). | TOOL-BUG | MED |
| 2 | 4 interaction | R2 | `username helpdesk view SHOWVIEW secret H3lp-Pa55` with no `aaa authorization exec default local` | Verified in the source (line 786: the line is added for privilege levels only). Under `aaa new-model` the view stored with a local user is applied at login only through exec authorization; without it helpdesk logs in as a plain level-1 user. The tool's own "user tied to the view" feature does not work as printed, and the student has no hint. | TOOL-BUG | MED |
| 3 | 2 missing | R2 | part 2 has SHOWVIEW only | Missing VERIFYVIEW (ping), CONFIGVIEW (configure terminal + interface), REBOOTVIEW (reload, exclusive), and the exclude line for show running-config in SHOWVIEW. One view only, no exclude, no exclusive. | HAND, about 14 lines, 2 min | MED |
| 4 | 2 missing | R2 | `parser view SUPPORT superview` / ` view SHOWVIEW` | SUPPORT also needs ` view VERIFYVIEW`; superview NETADMIN (four views) is missing. One superview only. | HAND, 7 lines, 1 min | MED |
| 5 | 7 values | R2 | `username helpdesk view SHOWVIEW ...`, `username engineer privilege 15 secret Eng1n33r-1C` | Paper: helpdesk in SUPPORT, engineer in NETADMIN. The view user can only be tied to the plain view. Both user lines must come after the superviews exist. | HAND, 2 lines, 30 s | MED |
| 6 | 2 missing | R2 | missing: `aaa authentication login default local`, `aaa authentication login CON-NOAUTH none`, `line console 0` / ` login authentication CON-NOAUTH` | Part 3 decided explicit lists. Behaviour is already right without them (see above), so this is about showing the lines. | HAND, 4 lines, 30 s | LOW |
| 7 | 7 values (caught by hand) | R2 | Appendix A typed by hand: web server .25, pool .26 to .30 | As in v3-t3-ntp-syslog-fw. | HAND, 40 s | LOW |
| 8 | 7 values | R2 | `ip nat inside source list NAT-INSIDE pool PUBLIC overload`, ` permit 192.168.70.0 0.0.0.3` | Paper says many-to-one "through G0/0/0". RACK-FACTS: only the pool reaches the Internet on these racks. The tool's form is the working one. | PAPER | LOW |

## HAND STEPS the student must repeat
1. Rack 1C ISP1; Appendix A boxes: web server .25, pool .26 to .30.
2. Names and secrets: edge.lab, enable secret Root-V1ew-1C, engineer / Eng1n33r-1C.
3. R2 Parser view: SHOWVIEW / Sh0w-Pa55 / "all show"; view user helpdesk / H3lp-Pa55; superview SUPPORT / Supp-Pa55.
4. R2 NTP client: type an IP address for the time source, not the name (the paper allows it as Neutral); the tool then adds `ntp source` and its warning. If the name must be shown: `ip name-server 8.8.8.8`, `ip domain lookup source-interface GigabitEthernet0/0/1`, `ntp source GigabitEthernet0/0/1`, then the `ntp server` line.
5. R2 Custom ACL NO-SSH-IN on G0/0/0 in.
6. Part 1 additions on R2 (before `enable view`), about 45 s:
```
aaa authentication login default local
aaa authentication login CON-NOAUTH none
aaa authorization exec default local
line console 0
 login authentication CON-NOAUTH
no username engineer
```
7. Part 2, typed after `enable view` + Root-V1ew-1C, replacing the printed block (about 4 minutes):
```
parser view SHOWVIEW
 secret Sh0w-Pa55
 commands exec include all show
 commands exec exclude show running-config
parser view VERIFYVIEW
 secret Ver1fy-Pa55
 commands exec include ping
parser view CONFIGVIEW
 secret C0nfig-Pa55
 commands exec include configure terminal
 commands configure include interface
parser view REBOOTVIEW
 secret Reb00t-Pa55
 commands exec include-exclusive reload
parser view SUPPORT superview
 secret Supp-Pa55
 view SHOWVIEW
 view VERIFYVIEW
parser view NETADMIN superview
 secret Net-Adm1n-1C
 view SHOWVIEW
 view VERIFYVIEW
 view CONFIGVIEW
 view REBOOTVIEW
username helpdesk view SUPPORT secret H3lp-Pa55
username engineer view NETADMIN secret Eng1n33r-1C
```
(Check the exact exclusive keyword on the device with `commands exec ?`: the lab sheet is not available here.)
