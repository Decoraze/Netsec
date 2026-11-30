# Run sheet: final rack check, Mon 30 Nov 2026 evening (rack 1D)

Goal: prove on real devices every claim the tool makes that has not been seen on hardware yet. Lab closes 22:00; there is no lab tomorrow.

Use the newest `ict2217-topology-config-builder.html` (GitHub main, commit 90871f1 or later). Stop after any block: they are in priority order.

| Block | What it proves | Time |
|---|---|---|
| 0 | Clean start | 10 min |
| 1 | Three-question paper with tonight's new logic: router-on-a-stick, firewall outside on E1/6, NTP both devices, "To update" join | 40 min |
| 2 | Attacks against Block 1: what the proof table says will happen | 25 min |
| 3 | Past paper PY3 layout: web server on its own public address, smaller NAT pool | 20 min |
| 4 | Two leftover line sets: RADIUS, scan shun | 10 min |

If you only have 45 minutes: Block 0, Block 1, then tests 2.1 and 2.2.

## Claims being tested

| # | Claim | Block | Proven when |
|---|---|---|---|
| C1 | The firewall block pastes cleanly from a fresh reload when outside is not on E1/1 (tool clears E1/1 first) | 1 | no `ERROR:` in the paste; `show nameif` lists E1/6 outside |
| C2 | Router-on-a-stick: subinterfaces, trunk, two DHCP pools | 1 | PC-A and PC-B get addresses in their VLANs and ping each other |
| C3 | DHCP snooping and DAI work with the router on a trunk | 1 | bindings listed; DAI Active on both VLANs |
| C4 | NTP lines written by the tool: R2 from the Internet, FW1 from R2 with a key | 1 | both `show ntp status` say synchronized |
| C5 | "To update" join: only new lines, firewall names do not move | 1 | no `ERROR:`; PC-A reaches 8.8.8.8 |
| C6 | Firewall ping sweep: its own outside pings fail, PCs still work | 1 | FW1 `ping 172.16.8.1` fails, `show arp` has the entry, PC-C pings 8.8.8.8 |
| C7 | DHCP starvation attack is stopped and the port recovers after 30 s | 2 | err-disabled, then `%PM-4-ERR_RECOVER` |
| C8 | ARP poisoning attack is dropped | 2 | DAI Dropped count rises; victim's `arp -a` unchanged |
| C9 | Ping sweep and port scan from outside find only port 80 | 2 | nmap output |
| C10 | SYN flood and Slowloris limits act | 2 | `show service-policy` counters; page still opens |
| C11 | Web server on its own public address with NAT for the rest (PY3) | 3 | PC-C pings 8.8.8.8 with no NAT entry; pool is .33 to .35 |
| C12 | RADIUS and scan-shun lines are accepted | 4 | no rejected line |

## Block 0: clean start (10 min)

1. `reload` on SW1, SW2, DSW1, R1, R2, FW1. Answer **no** to save. Every device. Wait for the `RACK-1D-...` prompts.
2. Unplug every cable you added today. Leave the lab's grey cable in G0/1/1 on R1 and R2.
3. Open the new tool file. Press **New**. Rack **1D**, ISP **1**, mode **Real rack**.
4. On your laptop's Kali VM, check the attack tools exist:
   ```
   which yersinia arpspoof macof hping3 slowhttptest nmap
   ```
   Six paths = all there. Note any that is missing; skip that attack later.
5. PCs: two Windows Acers = PC-A and PC-B (DHCP, Wi-Fi off). The Kali USB Acer = PC-C, the web server. Your laptop's Kali VM = the attacker.

## Block 1: three-question paper (40 min)

### 1a. Canvas for Question 1 and Question 2

Devices: R1, SW1, PC-A, PC-B, FW1, R2, ISP, PC-C (a server).

Cables:

| From | To |
|---|---|
| R1 G0/0/1 | SW1 G1/0/24 |
| PC-A | SW1 G1/0/1 |
| PC-B | SW1 G1/0/13 |
| FW1 E1/6 | R2 G0/0/1 |
| FW1 E1/4 | PC-C |
| R2 G0/0/0 | ISP (rack panel ID009) |

Ticks:
- **SW1:** port range `G1/0/1-12` VLAN 10, and `G1/0/13-23` VLAN 20. On both ranges tick DHCP starvation and ARP poisoning. Auto-recover after (s): `30`.
- **R1:** DHCP server for the PC VLANs.
- **PC-C:** Web role.
- **FW1:** ping sweep / port scan, SYN flood, Slowloris. Topic 3: NTP client.
- **R2:** Topic 3: NTP client, server `216.239.35.0`.

Table box, paste and Apply:
```
R1 G0/0/1.10 192.168.14.1 /25
R1 G0/0/1.20 192.168.14.129 /25
PC-A NIC DHCP /25 192.168.14.1
PC-B NIC DHCP /25 192.168.14.129
R2 G0/0/0 Refer Appendix A
R2 G0/0/1 Suitable IP
FW1 E1/6 172.16.8.2/30
FW1 E1/4 Suitable IP
PC-C NIC 192.168.60.100/26
```
All nine rows must say OK. Checks: only the NTP note and the "assumed NTP key" note are expected.

What the configs must contain (look before you paste):
- **R1:** `interface GigabitEthernet0/0/1.10`, `encapsulation dot1Q 10`, `ip address 192.168.14.1 255.255.255.128`; the same for `.20` with 192.168.14.129; two DHCP pools.
- **SW1:** G1/0/24 is `switchport mode trunk`, `allowed vlan 10,20`, `ip dhcp snooping trust`, `ip arp inspection trust`.
- **FW1:** starts with `interface Ethernet1/1` / `no nameif` / `no security-level` / `no ip address`, then E1/6 `nameif outside`.
- **R2:** 172.17.9.17, pool 203.149.210.33 to .37, static .38 for 192.168.60.100.

### 1b. Paste and test

Paste SW1, R1, R2, FW1 (FW1: type `enable` and `configure terminal` by hand first). Watch each paste for `%` or `ERROR:` lines. Paste me any.

| # | Where | Command | Must show |
|---|---|---|---|
| 1 | FW1 | `show nameif` | Ethernet1/6 outside 0; Ethernet1/4 dmz 50; no Ethernet1/1 line |
| 2 | SW1 | `show interfaces status \| include connected` | Gi1/0/1 VLAN 10, Gi1/0/13 VLAN 20, Gi1/0/24 trunk |
| 3 | R1 | `show ip interface brief` | G0/0/1 up/up no address; G0/0/1.10 192.168.14.1 up/up; G0/0/1.20 192.168.14.129 up/up |
| 4 | PC-A | `ipconfig /release` then `ipconfig /renew` | 192.168.14.2 to .126, gateway 192.168.14.1 |
| 5 | PC-B | `ipconfig /release` then `ipconfig /renew` | 192.168.14.130 to .254, gateway 192.168.14.129 |
| 6 | PC-A | `ping <PC-B address>` | replies |
| 7 | SW1 | `show ip dhcp snooping binding` | both PCs listed |
| 8 | SW1 | `show ip arp inspection vlan 10,20` | both Enabled, Active |
| 9 | SW1 | `show errdisable recovery` | dhcp-rate-limit Enabled; Timer interval 30 seconds |
| 10 | R2 | `ping 172.17.9.18` | replies |
| 11 | R2 | `ping 8.8.8.8 source GigabitEthernet0/0/1` | replies |
| 12 | FW1 | `ping 172.16.8.1` | **fails: that is correct** (`icmp deny any outside`) |
| 13 | FW1 | `show arp` | an `outside 172.16.8.1` entry |
| 14 | PC-C (Kali) | set 192.168.60.100/26, gateway 192.168.60.65 (lines in the tool's PC setup card), `ping -c 3 8.8.8.8` | replies |
| 15 | Phone, campus Wi-Fi | open `http://203.149.210.38` | the page |
| 16 | Phone | ping 203.149.210.38 | no reply |
| 17 | R2 | `show ntp associations` (wait 1 to 3 min) | `*` before 216.239.35.0 |
| 18 | FW1 | `show ntp status` (wait 3 to 5 min after R2) | Clock is synchronized, stratum 3, reference is 172.16.8.1 |

### 1c. Question 3: join with "To update"

1. In the tool's Results step, press **Mark these configs as already typed**.
2. Add one cable: **R1 G0/0/0 to FW1 E1/2**. Table box:
   ```
   R1 G0/0/0 10.3.3.1/30
   FW1 E1/2 Suitable IP
   ```
3. Tick **Show only the new lines**. Expected new lines only:
   - **R1:** G0/0/0 10.3.3.1 and `ip route 0.0.0.0 0.0.0.0 10.3.3.2`
   - **FW1:** `interface Vlan1` / `no nameif` ..., then E1/2 `nameif inside` 10.3.3.2, two `route inside` lines
   - **R2:** three more NAT-INSIDE permits and three routes
   - **SW1:** nothing
4. Paste the update blocks. Then:

| # | Where | Command | Must show |
|---|---|---|---|
| 19 | FW1 | `show nameif` | Ethernet1/2 inside 100 added; outside and dmz unchanged |
| 20 | PC-A | `ping 8.8.8.8` | replies |
| 21 | PC-B | `ping 8.8.8.8` | replies |
| 22 | R2 | `show ip nat translations` | 192.168.14.x shown as 203.149.210.33 |

Keep Block 1 running for Block 2.

## Block 2: attacks (25 min)

One attack at a time. Each stops by itself. The commands are also in the tool: Results, Verify + demo, proof table.

### Inside attacks: Kali VM bridged, laptop cabled to SW1 G1/0/5 (VLAN 10)

Get an address first: `sudo nmcli device set eth0 managed yes ; sudo nmcli device connect eth0 ; ip -br addr`.

**2.1 DHCP starvation (C7)**
```
sudo timeout 10 yersinia dhcp -attack 1 -interface eth0
```
SW1: `show interfaces status err-disabled` must list Gi1/0/5 with `dhcp-rate-limit`. Within about 30 s the console prints `%PM-4-ERR_RECOVER` and the port is `connected` again. PC-A can still renew. R1 `show ip dhcp binding` holds only the real PCs.
If the port never shuts: paste me `show ip dhcp snooping statistics` and `show interfaces status | include 1/0/5`.

**2.2 ARP poisoning (C8).** PC-A's address from test 4:
```
sudo timeout 30 arpspoof -i eth0 -t <PC-A address> 192.168.14.1
```
SW1 console prints `%SW_DAI-4-DHCP_SNOOPING_DENY` lines. `show ip arp inspection statistics vlan 10`: Dropped rises. On PC-A, `arp -a` still shows the same MAC for 192.168.14.1 as before the attack (note it first).

### Outside attacks: Kali VM set to NAT, laptop on campus Wi-Fi, cable unplugged

Check you are outside: `curl -sI http://203.149.210.38 | head -1` gives `HTTP/1.1 200 OK`.

**2.3 Ping sweep and port scan (C9)**
```
sudo nmap -sn -PE 203.149.210.32/29
sudo nmap -sS -p 1-1024 203.149.210.38
```
The sweep finds no host (or only what the ISP itself answers). The scan shows `80/tcp open` and the rest filtered. FW1 `show access-list OUTSIDE-IN`: hit count on the www line only.

**2.4 SYN flood (C10)**
```
sudo timeout 20 hping3 -S -p 80 --flood 203.149.210.38
```
During the 20 s, open the page from your phone: it still loads. FW1 `show service-policy interface outside`: embryonic counters and drops rise.

**2.5 Slowloris (C10)**
```
slowhttptest -c 50 -H -i 10 -r 10 -t GET -u http://203.149.210.38/ -x 24 -p 3 -l 60
```
The tool reports `service available: YES`. FW1 `show conn address 192.168.60.100` never shows more than 5 connections from one address.

Note: campus Wi-Fi may itself filter floods. If 2.4 or 2.5 shows no counters moving on FW1, that is the campus network, not your config. Write "blocked before the rack" and move on.

## Block 3: past paper PY3 layout (20 min)

Reload FW1 and R2 without saving (R1 and SW1 can stay). New canvas: FW1, R2, ISP, PC-C (server, Web role).

Cables: FW1 E1/1 to R2 G0/0/1; FW1 E1/2 to PC-C; R2 G0/0/0 to ISP (ID009).

Ticks: FW1 Slowloris; R2 inside users spoofing out (ANTI-SPOOF). Topic 3 NTP as in Block 1 if you want to see it again; not needed.

Table box:
```
R2 G0/0/0 Refer Appendix A
R2 G0/0/1 Suitable IP
FW1 E1/1 192.168.2.101/30
FW1 E1/2 203.149.210.38/30
PC-C NIC 203.149.210.37/30
```
(PY3 gives PC-C "public block + 5" with a /30. On rack 1D that is 203.149.210.37, and the firewall port takes .38.)

The configs must contain:
- **R2:** `ip nat pool PUBLIC 203.149.210.33 203.149.210.35`, NAT-INSIDE with 192.168.2.100 0.0.0.3 only, **no** `ip nat inside source static` line, `ip route 203.149.210.36 255.255.255.252 192.168.2.101`, ANTI-SPOOF permitting 203.149.210.36 0.0.0.3 and 192.168.2.100 0.0.0.3.
- **FW1:** no E1/1 clearing block (outside is on E1/1 here); permit www to 203.149.210.37.
- Checks: one warning that inside addresses are in the public block. That is expected here.

| # | Where | Command | Must show |
|---|---|---|---|
| 23 | PC-C | set 203.149.210.37/30, gateway 203.149.210.38; `ping -c 3 8.8.8.8` | replies |
| 24 | R2 | `show ip nat translations` | no entry for 203.149.210.37 |
| 25 | FW1 | `ping 8.8.8.8` | replies (FW1's link address is translated to .33) |
| 26 | Phone | open `http://203.149.210.37` | the page |
| 27 | R2 | `show access-lists ANTI-SPOOF` | permit lines counting |

## Block 4: leftover lines (10 min)

**RADIUS on R2.** In the tool: R2, Topic 3, AAA on, server type RADIUS, scope vty, server IP `203.149.210.37`. Paste the new lines. `show aaa servers` lists the RADIUS server. No rejected line is the pass.

**Scan shun on FW1.** In the tool: FW1, tick ping sweep / port scan and the shun option. Paste the new lines. `show running-config threat-detection` shows `threat-detection scanning-threat shun`. No rejected line is the pass.

## Pack up

1. `reload` every device, **no** to save.
2. Grey lab cables still in G0/1/1 on R1 and R2. Your cables out of ID009 and the rack.
3. Laptop: VM adapter back to what you normally use; network adapter automatic; Wi-Fi on.
4. Return the Kali USB.

## What to send me

Any `%` or `ERROR:` line from a paste, and any test whose result differs from "Must show", with the test number.
