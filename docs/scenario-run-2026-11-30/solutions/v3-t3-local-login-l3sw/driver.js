// Solves scenarios/v3-t3-local-login-l3sw in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t3-local-login-l3sw', null);   // no ISP, no Appendix A

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/2');
s.cable('DSW1', 'G1/0/23', 'SW1', 'G1/0/23');
s.cable('SW1', 'G1/0/5', 'PC-A', null);
s.cable('SW1', 'G1/0/15', 'PC-B', null);

// Part 1 / 4: access port ranges on SW1
s.range('SW1', 'G1/0/2-12', 30);
s.range('SW1', 'G1/0/14-22', 40);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q1 where distribution switch DSW1 is to function as DHCP server and
as gateway, so that any PC including PC-A connected to any port G1/0/2 - 12 (VLAN 30, USERS) or any port
G1/0/14 - 22 (VLAN 40, ADMIN) on access switch SW1 is able to obtain suitable IP address from the DHCP server at
DSW1. PC-B is the administrator's PC and keeps the fixed address in Table Q1. R1 is the router towards the rest of
the campus: configure a default route on DSW1 pointing to R1, and static routes on R1 to both VLANs.

In addition, secure the login to DSW1:

1. Enable SSH version 2 on DSW1 (domain name sit.lab, RSA key of 2048 bits). All remote login lines of DSW1
   accept SSH only and ask for a user name and password kept on DSW1.
2. Create user sysadmin with secret Sys-Adm1n-22, stored with the scrypt hash. User helpdesk is an old account
   that keeps a plain password H3lp-D3sk (a password, not a secret).
3. The secret for privileged mode is Pr1v-Pa55, stored with the SHA-256 hash.
4. The console of DSW1 asks for one shared password Con-Pa55 and no user name.
5. No password may be readable in clear text in the configuration of DSW1.
6. Slow down password guessing: DSW1 waits 2 seconds between login attempts, and after 3 failed logins within
   30 seconds it accepts no login for 120 seconds. During these 120 seconds PC-B must still be able to log in.
7. Every failed login and every successful login is logged on DSW1. Log messages must not break up a command
   that is being typed at the console.
8. So that the login log carries the right time: R1 is the time source (NTP master, stratum 5) and announces the
   time by NTP broadcast on its link to DSW1. DSW1 only listens to these broadcasts on that link. No time server
   is configured on DSW1.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/1 | 172.16.0.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/2 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 30 | 172.16.30.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 40 | 172.16.40.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 172.16.30.1 | 8.8.8.8 |
| PC-B | NIC | 172.16.40.10 | 255.255.255.0 | 172.16.40.1 | 8.8.8.8 |`);

// By hand: fixes after reading the QUESTION and TABLE lines
s.hand('DSW1: remove the two ranges the question paste added there (G1/0/2-12 and G1/0/14-22 are SW1 ports; DSW1 G1/0/2 is the routed link to R1). Then press Apply on the table again', st => {
  s.D('DSW1').cfg.ranges = []; });
s.table(`| R1 | G0/0/1 | 172.16.0.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/2 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 30 | 172.16.30.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 40 | 172.16.40.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 172.16.30.1 | 8.8.8.8 |
| PC-B | NIC | 172.16.40.10 | 255.255.255.0 | 172.16.40.1 | 8.8.8.8 |`);
s.vlan(30, { gw: '172.16.30.1', prefix: '24' });   // TABLE BAD rows: typed into the VLAN grid
s.vlan(40, { gw: '172.16.40.1', prefix: '24' });
s.hand('Grid VLAN 40: select "DHCP" (the row of PC-B set it to static; part 1: any PC on G1/0/14-22 gets an address from DSW1)', st => {
  st.vlans['40'].mode = 'dhcp'; delete st.vlans['40'].byPc; });

// By hand: part 1 requirements the paste boxes do not tick
s.hand('Names and secrets: local user sysadmin / Sys-Adm1n-22, enable secret Pr1v-Pa55, domain sit.lab (requirements 1, 2, 3)', st => {
  st.secrets.user = 'sysadmin'; st.secrets.pass = 'Sys-Adm1n-22'; st.secrets.enable = 'Pr1v-Pa55'; st.secrets.domain = 'sit.lab'; });
s.hand('DSW1 Login protection: tick "Hide passwords in the config (service password-encryption)" (requirement 5)', st => { s.D('DSW1').cfg.t3.login.pwEnc = true; });
s.hand('DSW1 Login protection: tick "Block after repeated failures", block for 120 s, 3 attempts, within 30 s (requirement 6)', st => {
  const l = s.D('DSW1').cfg.t3.login; l.block = true; l.blockFor = '120'; l.attempts = '3'; l.within = '30'; });
s.hand('DSW1 Login protection: tick "Log failed logins" and "Log successful logins" (requirement 7)', st => {
  const l = s.D('DSW1').cfg.t3.login; l.failLog = true; l.okLog = true; });
s.hand('DSW1 Custom ACL: standard PERMIT-ADMIN, "permit 172.16.40.10" (part 3: who is let in during the 120 s). No place to apply it (quiet-mode is not in the list), left "not applied yet"', st => {
  s.D('DSW1').cfg.acls.push({ name: 'PERMIT-ADMIN', kind: 'standard', rules: 'permit 172.16.40.10', port: '', dir: 'in' }); });
s.hand('R1 Topic 3 NTP: "This device is the NTP server (master)", stratum 5, untick "Authenticated (key 1)" (requirement 8 gives no key)', st => {
  const n = s.D('R1').cfg.t3.ntp; n.mode = 'master'; n.stratum = '5'; n.auth = false; });

s.save(__dirname);
