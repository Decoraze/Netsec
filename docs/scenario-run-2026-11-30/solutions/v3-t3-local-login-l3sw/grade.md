# v3-t3-local-login-l3sw: grade

**FAIL** (1 TOOL-BUG). TOOL-BUG 1 | HAND 12 | PAPER 0 | FLUFF 1

About half of what the paper asks on DSW1 has no setting in the tool. None of the hand items alone stops the network, but together they are roughly 15 lines (3 to 4 minutes) and nothing on the Checks tab reminds the student.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 2 missing | DSW1 | missing: `enable secret Pr1v-Pa55` (typed in "Names and secrets", not printed) | Verified in the source (line 764): the enable secret is printed only when AAA or a parser view is on. With SSH + local login it is silently dropped, no warning. Requirement 3 is lost and a student who typed the value will not look for it. (sysadmin still reaches privileged mode because the tool gives it privilege 15.) | TOOL-BUG | MED |
| 2 | 7 values | DSW1 | `username sysadmin privilege 15 secret Sys-Adm1n-22` | Paper: scrypt hash, and no privilege 15 (check 5: the user reaches privileged mode with Pr1v-Pa55). Wanted: `username sysadmin algorithm-type scrypt secret Sys-Adm1n-22`; and for #1 `enable algorithm-type sha256 secret Pr1v-Pa55`. Edit before pasting. | HAND, 2 lines, 30 s | MED |
| 3 | 2 missing | DSW1 | missing: `username helpdesk password H3lp-D3sk` | One local user only. | HAND, 1 line, 10 s | MED |
| 4 | 2 missing | DSW1 | missing: `line console 0` / ` password Con-Pa55` / ` login` / ` logging synchronous` | No console-password setting (only "login local", the opposite) and no synchronous logging. | HAND, 4 lines, 25 s | MED |
| 5 | 2 missing | DSW1 | missing: `login delay 2` | No setting. | HAND, 1 line, 5 s | MED |
| 6 | 2 missing | DSW1 | missing: `login quiet-mode access-class PERMIT-ADMIN` | The ACL is printed (Custom ACL) but cannot be tied to quiet mode; the tool warns "not applied to any interface", which is the wrong hint here. Without it PC-B is locked out too (check 10). | HAND, 1 line, 10 s | MED |
| 7 | 2 missing | R1, DSW1 | missing on R1 G0/0/1: `ntp broadcast`; on DSW1 G1/0/2: `ntp broadcast client` | No broadcast mode. DSW1 was left without NTP (a client tick would print the `ntp server` line the paper forbids). | HAND, 4 lines, 25 s | MED |
| 8 | 2 missing | DSW1 | missing: `ip route 0.0.0.0 0.0.0.0 172.16.0.1` | The paper asks for it by name; the tool writes a default route only towards an ISP. All checks still pass without it. | HAND, 1 line, 10 s | MED |
| 9 | 5 placement (caught by hand) | DSW1 | question paste put G1/0/2-12 and G1/0/14-22 on DSW1 | Same as the other papers; it also turned VLAN 30 into a /30 until the table was applied again. | HAND, 40 s | MED |
| 10 | 3 prerequisite (caught by hand) | DSW1 | PC-B's fixed-address row sets VLAN 40 to static | No pool for VLAN 40 until it is set back to DHCP (the tool says so in the TABLE line). | HAND, 1 click | MED |
| 11 | - | DSW1 | TABLE BAD on the two `VLAN n` rows | Gateways typed in the grid. | HAND, 20 s | LOW |
| 12 | 7 values | SW1, DSW1 | `name VLAN30`, `name VLAN40` | Paper: USERS, ADMIN. | HAND, 15 s | LOW |
| 13 | 7 values | DSW1 | `ip dhcp excluded-address 172.16.30.1`, `172.16.40.1`, `172.16.40.10` | Part 3 decided .1 to .10; the gateway and PC-B are out, which is what check 4 needs. | HAND, 10 s | LOW |
| 14 | 8 check | R1 | proof line "Clock is synchronized, with a stratum one higher than its server" | R1 is the master: it shows stratum 5 and reference .LOCL. Same text is printed for every master. | FLUFF | LOW |

Checked and fine: SSH block, `login local` + SSH only on vty 0-15, `service password-encryption`, `login block-for 120 attempts 3 within 30`, both login log lines, `ntp master 5`, routes on R1, no relay, pools on DSW1.

## HAND STEPS the student must repeat
1. Remove the two ranges from DSW1, Apply the table again; type the VLAN 30/40 gateways; VLAN 40 back to DHCP.
2. Names and secrets: sysadmin / Sys-Adm1n-22, enable Pr1v-Pa55, sit.lab.
3. DSW1 Login protection: password-encryption, block 120/3/30, log failed and successful logins. Custom ACL PERMIT-ADMIN (standard, permit host 172.16.40.10), left unapplied.
4. R1 NTP master, stratum 5, authentication off.
5. Edit the sysadmin line, then type on DSW1 (3 to 4 minutes):
```
username sysadmin algorithm-type scrypt secret Sys-Adm1n-22
username helpdesk password H3lp-D3sk
enable algorithm-type sha256 secret Pr1v-Pa55
login delay 2
login quiet-mode access-class PERMIT-ADMIN
ip route 0.0.0.0 0.0.0.0 172.16.0.1
line console 0
 password Con-Pa55
 login
 logging synchronous
interface GigabitEthernet1/0/2
 ntp broadcast client
```
and on R1: `interface GigabitEthernet0/0/1` / ` ntp broadcast`.
6. VLAN names.
