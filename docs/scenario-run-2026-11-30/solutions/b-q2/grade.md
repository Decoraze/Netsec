# b-q2 grade

**PASS** | TOOL-BUG 0 | HAND 2 | PAPER 3 | FLUFF 1

Every asked item is printed and correct: FW1 factory NAT cleared, E1/1 outside/0 192.168.40.101/30, E1/3 routed dmz/50
192.168.50.201/29, default route to .102, one permit `tcp any host 192.168.50.202 eq www` (real address, bound inbound on
outside), `inspect icmp`; R2 addresses, NAT inside/outside, static 192.168.50.202 <-> 203.149.211.233, default route to
172.17.9.246, route to 192.168.50.200/29 via 192.168.40.101. No Paper A defence (Slowloris, anti-spoof) leaked in.
Rack values checked against the paper's older table (7E): .245 / .246 / 203.149.211.232/29: correct.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 6 scope | FW1 | `icmp deny any outside` | The paper wants "no command beyond the base" and lists "ICMP rules for the firewall's own interface" as not asked. RACK-FACTS lists this line as proven on the rack (nmap: 0 hosts up), so it is an accepted second way to show the ping-sweep defence. Side effect is stated correctly in the test steps (FW1's own pings out of outside fail). | PAPER | LOW |
| 2 | 6 scope / 7 values | R2 | `ip nat pool PUBLIC 203.149.211.234 203.149.211.237 ...` + `... pool PUBLIC overload` | The paper's plan is many-to-one "through G0/0/0" and lists "a translation pool" as not asked. RACK-FACTS: interface PAT does not reach the Internet on these racks, the pool on the public block does. The tool's form is the one that works. | PAPER | LOW |
| 3 | 5 placement | R2 | `interface GigabitEthernet0/1/1` (inside port) | The figure names G0/1/1; RACK-FACTS says that port is the lab management port. The tool warns and tells the student to move to G0/0/1. Paper vs rack, not a tool fault. | PAPER | MED (ask the examiner) |
| 4 | 6 scope | R2 | ` permit 192.168.40.100 0.0.0.3` in NAT-INSIDE | The R2-FW1 link is translated too. Harmless (lets FW1 itself out). | FLUFF | LOW |

Checked and fine: the pool (.234-.237) no longer holds the static .233; `no switchport` on E1/1 is a no-op on a routed
port; the ACL names the real address (R2 untranslates first); the "FW1 ping fails, use show arp" test text is right.

## HAND STEPS the student must repeat

1. (HAND, MED, easy) Appendix A typed by hand: edge 172.17.9.245/30, ISP 172.17.9.246, public 203.149.211.232/29, static
   203.149.211.233. Only needed because this paper uses the older rack table; with the current Appendix A the rack label
   fills it.
2. (HAND, LOW, easy; the Checks tab asks for it) NAT pool start typed as 203.149.211.234 so the static address is outside
   the pool.
