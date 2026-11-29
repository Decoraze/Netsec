| Sheet | Devices | Defences | Unsure |
|---|---|---|---|
| S1-Q1 | R1, FW1, DSW1, SW1, SW2 | SW1 snooping + limit rate 10; DAI VLAN 30 | DSW1–FW1 subnet, nameif `server`, E1/1 naming order |
| S1-Q2 | R2, FW1 | R2 EDGE-IN + `no ip unreachables`; FW1 www-only ACL + `icmp deny any outside` | NAT on R2; both defences may be too much |
| S2-Q1 | R1, DSW1, SW2, SW1 | SW1 snooping (uplink trusted) + limit rate | DSW1 .1/29; snooping on SW2 too? |
| S2-Q2 | R2, DSW2, DSW1, SW2 | R2 ANTI-SPOOF in on G0/0/1 | pool .33–.38; only 192.168.20.0/26 covered |
| S3-Q1 | R1, DSW1, DSW2, SW1 | snooping + limit rate; portfast + bpduguard | HSRP group 1; equal statics |
| S3-Q2 | R2, FW1 | Slowloris conn-max 100 / per-client 5; NTP key 1 | NTP source; no `ntp authenticate` on R2 |
| S4-Q1 | R1, SW1, SW2 | SW2 snooping, port-security max 1, errdisable 60 s | .190 excluded; no DNS |
| S4-Q2 | R2 (ISP2), FW1 | SYN embryonic 50/5; R2 ANTI-SPOOF | E1/4 .33; ISP2 routes the /29 |
| S5-Q1 | R1 (router-on-a-stick), SW1 | snooping, port-security + ip verify source mac-check, errdisable 40 s | none |
| S5-Q2 | R2 | EDGE-IN + no ip unreachables | none |
