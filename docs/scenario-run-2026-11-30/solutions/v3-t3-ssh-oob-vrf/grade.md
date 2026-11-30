# v3-t3-ssh-oob-vrf: grade

**FAIL** (1 TOOL-BUG, MED). TOOL-BUG 1 | HAND 4 | PAPER 0 | FLUFF 2

R1 itself is right and every numbered requirement maps to a setting: `vrf definition MGMT` with the IPv4 family, `vrf forwarding MGMT` before the address on G0/0/0, SSH (retries 3, time-out 60), `login local` on console and vty 0-15, SSH only, `ntp server vrf MGMT 192.168.99.2` (lab form, lab3.4 Notes line 292), `NO-USER-SSH` in on G0/0/1 (deny tcp 22 to 10.10.1.1, permit the rest, so relayed DHCP passes). `username netadmin privilege 15` is acceptable (the paper gives no enable secret; Neutral).

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 6 scope (+ 8 check) | DSW1, R2 (and the R1 test steps) | DSW1: `ip route 192.168.99.0 255.255.255.0 10.10.1.1`. R2: `ip route 10.10.1.0 255.255.255.252 192.168.99.1`, `ip route 192.168.10.0 255.255.255.0 192.168.99.1`, `ip route 192.168.20.0 255.255.255.0 192.168.99.1`. Test steps: `R1 :: ping 192.168.99.2 => !!!!!` and `ping 192.168.99.10` (need `ping vrf MGMT ...`) | Verified. The route calculation treats R1 as one router joining both sides and ignores the VRF. The paper lists exactly these routes as wrong ("A route to 192.168.99.0/24 on DSW1 ... or anywhere else"). On the rack nothing leaks (R1's two tables stay apart), so the network works, but four unasked lines contradict requirement 1 in front of the examiner, and the two printed ping checks fail as written. No warning. | TOOL-BUG | MED |
| 2 | 5 placement (caught by hand) | DSW1 | question paste put G1/0/1-10 and G1/0/11-20 on DSW1 | Remove them, Apply the table again (the G1/0/1 row had become a VLAN 10 port). | HAND, 40 s | MED |
| 3 | - | DSW1 | TABLE BAD on the two `VLAN n` rows | Gateways .254 typed in the grid. | HAND, 20 s | LOW |
| 4 | 7 values | SW1, DSW1 | `name VLAN10`, `name VLAN20` | Paper: STAFF, SALES. | HAND, 15 s | LOW |
| 5 | 7 values | R1 | `ip dhcp excluded-address 192.168.10.254` / `192.168.20.254` | Part 3 decided .250 to .254; the gateway is out. | HAND, 10 s | LOW |
| 6 | 6 scope | SW2 | whole SW2 block (`hostname SW2`, three access ports in VLAN 1, portfast) | The paper says SW2 gets no command. The block does no harm; simply do not paste it. | FLUFF | LOW |
| 7 | 8 check | R2 | proof line "stratum one higher than its server" for the master | Wrong text for a master. | FLUFF | LOW |

## HAND STEPS the student must repeat
1. Remove the two ranges from DSW1, Apply the table again; grid gateways .254.
2. Names and secrets: netadmin / Adm1n-Pa55, ict2217.lab. R1 SSH retries 3, time-out 60. R1 console "login local".
3. R1: Management port in VRF MGMT, G0/0/0, 192.168.99.1/24, "NTP and syslog also go over the VRF".
4. R2 NTP master stratum 3 unauthenticated; R1 NTP client of 192.168.99.2 unauthenticated.
5. R1 Custom ACL NO-USER-SSH on G0/0/1 in.
6. Before pasting: delete the `ip route 192.168.99.0 ...` line from DSW1 and the three `ip route` lines from R2; do not paste the SW2 block. On R1 test with `ping vrf MGMT 192.168.99.2`. (20 s)
7. VLAN names.
