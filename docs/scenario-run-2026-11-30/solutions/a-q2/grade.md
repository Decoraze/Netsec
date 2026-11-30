# a-q2: PASS

Counts: TOOL-BUG 0 | HAND 3 | PAPER 2 | FLUFF 1

Rack 7E checked by hand against Lab1.6Ex Appendix A (p6-p7): n=75, f=75-28-6=41, 41x4=164 -> 172.17.9.164/30,
R2 = .165, ISP = .166; 41x8=328 -> q=1, m=72 -> 203.149.211.72/29. Printed values match.

## PAPER
1. MED. R2 `interface GigabitEthernet0/1/1` (address, `ip nat inside`, `ip access-group ANTI-SPOOF in`). The paper's
   figure and table print G0/1/1, but RACK-FACTS: G0/1/1 is the lab management port and is never used for a paper.
   The tool prints the config as asked AND warns to move the cable to G0/0/1. Correct behaviour; the scenario
   contradicts RACK-FACTS. On the day: follow the printed paper, or the warning if the port turns out to be the
   management one.
2. LOW. "Asked" wants many-to-one translation "through G0/0/0" and lists "a translation pool" under Not asked. The
   tool prints `ip nat pool PUBLIC 203.149.211.74 203.149.211.78 netmask 255.255.255.248` +
   `ip nat inside source list NAT-INSIDE pool PUBLIC overload`. RACK-FACTS: interface PAT does not reach the
   Internet on these racks, the pool on the public block does. The tool's way is the one that works.

## FLUFF
- LOW. FW1 `set connection conn-max 100 per-client-max 10`: only the per-client limit (10) is asked; conn-max 100
  is the tool default. Valid Slowloris form (errata), a total cap of 100 does not hurt the demo.

## HAND (all LOW, all the student's own number choices, the defaults would also be valid)
- Appendix A typed by hand so the web server is the first usable public address 203.149.211.73 (formula mode
  uses the last, .78).
- FW1 Slowloris per-client maximum 10 (default 5).
- NAT pool moved to 203.149.211.74 - .78 (the Checks tab asked for it once .73 was the server).

## Checked and correct
FW1: `clear configure nat` first; E1/1 outside/0 192.168.40.101/30; E1/3 `no switchport`, dmz/50,
192.168.50.201/29; `route outside 0.0.0.0 0.0.0.0 192.168.40.102`; the permit names the REAL address
192.168.50.202 `eq www` and has its `access-group ... in interface outside`; own policy on outside for the limit,
matching only web traffic to PC-B; `inspect icmp` added to global_policy; no rule on dmz, no NAT on FW1.
R2: static 192.168.50.202 <-> 203.149.211.73 outside the pool; default route to 172.17.9.166; route to
192.168.50.200/29 via 192.168.40.101; ANTI-SPOOF inbound on the inside port (pre-NAT addresses, right side),
permits 192.168.50.200/29 (+ the firewall link, Neutral), `deny ip any any log`.

## Hand steps the student must repeat
The three HAND items above (builder), then on PC-B: 192.168.50.202 / 255.255.255.248 / gw 192.168.50.201 / DNS 8.8.8.8.
