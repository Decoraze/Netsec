# v3-t3-views-edge-router: builder notes

Rack: `session(..., '1C', 1)`, then Appendix A typed by hand (raw) so the web server gets .25. Devices 2 configured (R2, FW1) + PC-C, PC-B, ISP.

## By-hand steps (6 `s.hand`)
- Appendix A typed: edge 172.17.9.13/30, ISP 172.17.9.14, block .24/29, static .25 (part 3: the web server gets the first usable address).
- Names and secrets: domain edge.lab, enable secret Root-V1ew-1C, local user engineer / Eng1n33r-1C.
- R2 Parser view: view SHOWVIEW (Sh0w-Pa55, "all show"), user tied to the view helpdesk / H3lp-Pa55, superview SUPPORT (Supp-Pa55). This is the closest fit to requirement 3: the tool has one view, one superview and one view user.
- R2 NTP: client of 0.sg.pool.ntp.org, authentication unticked.
- R2 Custom ACL NO-SSH-IN on G0/0/0 in: deny TCP to 172.17.9.13 port 22, permit the rest (requirement 2).
- Appendix A pool typed as .26 to .30, after the warning that the web server .25 was inside the pool .25-.29.
- SSH on R2 and the web role on PC-B were ticked by the question paste. The FW1 zones (inside 100, dmz 50) were guessed right.

## NOT IN builder.txt: the parser views (page "Part 2" box)
`builder-lib.js` `save()` prints `c.lines` only, not `c.part2`. The page shows part 2 separately. The driver printed it to the console:
```
configure terminal
parser view SHOWVIEW
 secret Sh0w-Pa55
 commands exec include all show
 exit
username helpdesk view SHOWVIEW secret H3lp-Pa55
parser view SUPPORT superview
 secret Supp-Pa55
 view SHOWVIEW
 exit
end
```
A grader reading only builder.txt will see no views. That is a gap in the test harness, not the tool.

## BAD table rows
- none

## Warnings (final run)
- none

## GAPs
- GAP: only one view. VERIFYVIEW (ping), CONFIGVIEW (configure terminal + interface) and REBOOTVIEW (reload, `commands exec include exclusive`) are missing.
- GAP: no exclude line in a view. SHOWVIEW gets "all show", which includes show running-config; the paper excludes it.
- GAP: only one superview. NETADMIN (Net-Adm1n-1C) is missing, and SUPPORT holds SHOWVIEW only, not VERIFYVIEW.
- GAP: the view user is tied to the plain view, not to a superview. helpdesk lands in SHOWVIEW instead of SUPPORT. engineer is written as `privilege 15`, not `view NETADMIN`.
- GAP: no `aaa authorization exec default local`. Without it, a `username ... view` user is not placed in the view at login ("R2's own user list decides"). The tool adds it only for privilege levels.
- GAP: no explicit login lists. Part 3 decided a default list of local users plus CON-NOAUTH (none) on the console. The tool writes `aaa new-model` with no `aaa authentication login` line and nothing on line con 0.
- GAP: no `ip name-server 8.8.8.8` / `ip domain lookup` for the NTP server name.

## At a glance
- `ntp server 0.sg.pool.ntp.org` will not resolve without a name server, so IOS refuses the line. Even with an IP address, there is no `ntp source G0/0/1`, so requests leave from 172.17.9.13. That address does not reach the Internet on these racks (RACK-FACTS). The tool's Internet-NTP branch (ntp source plus a warning) only fires when the server is typed as an IP. With a name there is silently no warning and no flow check.
- vty has no `login local`. It relies on `aaa new-model` with no default list, which works on IOS but is not what part 3 decided.
