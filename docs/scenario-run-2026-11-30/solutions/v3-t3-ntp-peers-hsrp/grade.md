# v3-t3-ntp-peers-hsrp: grade

**FAIL** (2 TOOL-BUGs, both HIGH). TOOL-BUG 2 | HAND 9 | PAPER 0 | FLUFF 3

As printed, no switch ever synchronises: DSW1 and DSW2 are refused by R1 (key mismatch), and SW1's server address does not exist.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 3 prerequisite + 4 interaction (both distribution switches) | DSW1, DSW2, SW1 | missing on DSW1 and DSW2: `interface Vlan99` with 192.168.99.2 / .3, `standby 99 ip 192.168.99.1` (priority 110 + preempt on DSW1). Missing on SW1: `ip default-gateway 192.168.99.1` | Verified: same root as in v3-t3-aaa-named-lists-sw. A VLAN that is only an access switch's management VLAN gets no SVI (and so no HSRP group) on the L3 switches, although the gateway was typed in the grid; SW1's default gateway is then not printed either. SW1's `ntp server 192.168.99.2` points at an address nobody has. The final run shows 0 warnings. | TOOL-BUG | HIGH |
| 2 | 4 interaction (NTP keys differ between the two ends) | DSW1, DSW2 (against R1) | `ntp authenticate` + `ntp server 10.0.1.1 key 1` (DSW2: `10.0.2.1 key 1`), while R1 has only `ntp master 4` | Verified in the source (line 803-804): a client with "Authenticated" ticked always prints `ntp authenticate` and ` key 1` on the server line and never looks at whether its server holds the key. R1 was unticked as the paper says, so R1 answers without a valid key and both switches stay unsynchronised. No warning. The form the paper wants (hold and trust the key, authentication off, no key on the line to R1) cannot be chosen. | TOOL-BUG | HIGH |
| 3 | 7 values | SW1, DSW1, DSW2 | `ntp authentication-key 1 md5 ...`, `ntp trusted-key 1`, `... key 1` | Paper: key number 7. The number is fixed at 1. Change it on all three devices or on none. | HAND, edit 3 to 4 lines per device, 45 s | MED |
| 4 | 2 missing | R1 | missing: `clock timezone SGT 8` | No setting. (Lab sheet line not legible in the lab text; this is the IOS form I am sure of.) | HAND, 1 line, 10 s | MED |
| 5 | 2 missing | DSW1, DSW2 | missing: `ntp peer 192.168.99.3` on DSW1, `ntp peer 192.168.99.2` on DSW2 | No peer setting (lab form: `ntp peer <ip>`). Needs finding 1 fixed first. | HAND, 2 lines, 15 s | MED |
| 6 | 2 missing | DSW1, DSW2 | missing: `ntp logging` | No setting. | HAND, 2 lines, 10 s | MED |
| 7 | 2 missing | SW1 | missing: `ntp server 192.168.99.3 key 7` | One server box only. | HAND, 1 line, 10 s | MED |
| 8 | 5 placement (caught by hand) | DSW2 | question paste put G1/0/1-10 and G1/0/11-20 on DSW2 | It also turned the DSW2 G1/0/1 row into a VLAN 10 port until the table was applied again. | HAND, 40 s | MED |
| 9 | - | all switches | TABLE BAD on all seven `VLAN n` rows | Gateways and SW1's address typed by hand. | HAND, 1 min | LOW |
| 10 | 7 values | all switches | `name VLAN10/20/99` | Paper: DATA, GUEST, MGMT. | HAND, 30 s | LOW |
| 11 | 7 values | R1 | `ip dhcp excluded-address 192.168.10.1 192.168.10.3` (and VLAN 20) | Part 3 decided .1 to .10; the three gateway addresses are out, which is what matters. | HAND, 10 s | LOW |
| 12 | 6 scope | DSW1, DSW2 | `ip route 10.0.2.0 255.255.255.252 192.168.10.3` + `... 10.0.1.1` (mirror on DSW2) | Part 3: "DSW1, DSW2: none". Harmless on the rack. | FLUFF | LOW |
| 13 | 6 scope | all switches | `spanning-tree mode rapid-pvst`, `spanning-tree vlan 10,20,99 root primary/secondary` | "Placing the spanning-tree root" is under Not asked; it is the tool's normal output for a looped HSRP design and harmless. | FLUFF | LOW |
| 14 | 8 check | R1 | proof line "stratum one higher than its server" for the master | Wrong text for a master (stratum 4, reference .LOCL.). | FLUFF | LOW |

Checked and fine: HSRP groups 10 and 20 (DSW1 110 + preempt), relays to each switch's own R1 address, two routes per VLAN on R1, `ntp master 4`, VLAN 99 allowed on all three trunks, SW1 `interface Vlan99` address.

## HAND STEPS the student must repeat
1. Remove the two ranges from DSW2, Apply the table again; grid gateways for VLAN 10/20/99; SW1 Management VLAN 99 = 192.168.99.11/24; VLAN 99 Static.
2. NTP key text NTP-pa55w0rd; R1 master stratum 4 unauthenticated; DSW1/DSW2 client (auto server); SW1 client of 192.168.99.2.
3. Fix by hand (about 4 minutes in all):
```
DSW1:  interface Vlan99
        ip address 192.168.99.2 255.255.255.0
        standby 99 ip 192.168.99.1
        standby 99 priority 110
        standby 99 preempt
        no shutdown
       no ntp authenticate            (or delete the line before pasting)
       ntp server 10.0.1.1            (no key)
       ntp authentication-key 7 md5 NTP-pa55w0rd
       ntp trusted-key 7
       ntp peer 192.168.99.3
       ntp logging
DSW2:  the same with 192.168.99.3, no priority line, ntp server 10.0.2.1, ntp peer 192.168.99.2
SW1:   ip default-gateway 192.168.99.1
       ntp authentication-key 7 md5 NTP-pa55w0rd
       ntp trusted-key 7
       ntp authenticate
       ntp server 192.168.99.2 key 7
       ntp server 192.168.99.3 key 7
R1:    clock timezone SGT 8
```
4. VLAN names.
