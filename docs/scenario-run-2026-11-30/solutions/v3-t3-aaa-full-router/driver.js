// Solves scenarios/v3-t3-aaa-full-router in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t3-aaa-full-router', null);   // no ISP, no Appendix A

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('pc', 'PC-T'); s.device('pc', 'PC-R');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/24');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/1');
s.cable('SW1', 'G1/0/2', 'PC-A', null);
s.cable('SW1', 'G1/0/10', 'PC-B', null);
s.cable('SW1', 'G1/0/18', 'PC-T', null);
s.cable('SW1', 'G1/0/19', 'PC-R', null);

// Part 1 / 4: access port ranges on SW1
s.range('SW1', 'G1/0/2-9', 10);
s.range('SW1', 'G1/0/10-17', 20);
s.range('SW1', 'G1/0/18-23', 60);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server and DSW1 is the
distribution switch, so that any PC including PC-A connected to any port G1/0/2 - 9 (VLAN 10, OFFICE) or any port
G1/0/10 - 17 (VLAN 20, ADMIN) on access switch SW1 is able to obtain suitable IP address from the DHCP server at
R1. Ports G1/0/18 - 23 of SW1 are VLAN 60 (AAA) for the two server PCs PC-T and PC-R, which keep the fixed
addresses in Table Q1. The partial addressing table is shown in Table Q1. Use static routes.

PC-T runs a TACACS+ server (TACACS.net) and PC-R runs a RADIUS server (freeRADIUS). Both are already set up and
accept R1 at 192.168.0.1 with the shared keys below. PC-T holds user tacuser (password Tac-Pa55, privilege level
15). PC-R holds user raduser (password Rad-Pa55, privilege level 5).

In addition, configure R1 as follows:

1. Enable SSH version 2 on R1 (domain name campus.lab, RSA key of 2048 bits). All remote login lines of R1 accept
   SSH only.
2. Every login on R1 (console and remote lines) is checked by the TACACS+ server on PC-T first (key
   Tplus-K3y-1C); if it does not answer, by the RADIUS server on PC-R (UDP port 1812 for authentication, UDP port
   1813 for accounting, key Rad-K3y-1C); if neither answers, by the users kept on R1.
3. Privilege levels on R1:
   - the ping command needs level 5; the password for level 5 is Lvl5-Pa55
   - the reload command needs level 10; the password for level 10 is Lvl10-Pa55
   - users kept on R1: GUEST (secret Gu3st-Pa55) at level 1, SUPPORT (secret Supp0rt-Pa55) at level 5, ADMIN
     (secret Adm1n-Pa55) at level 15
4. A user who logs in from a remote line enters directly at the privilege level given by whoever checked the
   login: the TACACS+ server, then the RADIUS server, then R1's own user list.
5. Records: the start and the end of every login session on R1 are recorded at the TACACS+ server, or at the
   RADIUS server if the TACACS+ server does not answer. Every level 15 command is recorded at the TACACS+ server
   once it has run.
6. Log messages of R1 of severity 5 (notifications) and more serious can be watched from an SSH session to R1.
7. PCs in VLAN 10 must not be able to reach VLAN 60 in any way. All other traffic must work as before. Configure
   this on DSW1.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/1 | 192.168.0.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/24 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 192.168.10.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 192.168.20.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 60 | 192.168.60.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 192.168.10.1 | 8.8.8.8 |
| PC-B | NIC | DHCP | 255.255.255.0 | 192.168.20.1 | 8.8.8.8 |
| PC-T | NIC | 192.168.60.11 | 255.255.255.0 | 192.168.60.1 | - |
| PC-R | NIC | 192.168.60.12 | 255.255.255.0 | 192.168.60.1 | - |`);

// By hand: fixes after reading the QUESTION and TABLE lines
s.hand('DSW1: remove the two port ranges the question paste put there (G1/0/2-9 and G1/0/10-17 belong to SW1, part 1 says "on access switch SW1")', st => {
  s.D('DSW1').cfg.ranges = []; });
s.hand('SW1 Topic 3: untick "AAA on this device" (the question paste ticked it; part 1 puts AAA on R1 only)', st => { s.D('SW1').cfg.t3.aaa.on = false; });
s.vlan(10, { gw: '192.168.10.1', prefix: '24' });   // TABLE BAD rows: typed into the VLAN grid
s.vlan(20, { gw: '192.168.20.1', prefix: '24' });
s.vlan(60, { gw: '192.168.60.1', prefix: '24' });

// By hand: what the paste boxes did not set, from part 1 and part 3
s.hand('PC-T: tick the role "TACACS+ server"; PC-R: tick the role "RADIUS server" (part 1: PC-T runs TACACS.net, PC-R runs freeRADIUS)', st => {
  s.D('PC-T').cfg.roles.tacacs = true; s.D('PC-R').cfg.roles.radius = true; });
s.hand('Names and secrets: domain name campus.lab, TACACS+ key Tplus-K3y-1C, RADIUS key Rad-K3y-1C, local user ADMIN / Adm1n-Pa55 (level 15 user of requirement 3)', st => {
  st.secrets.domain = 'campus.lab'; st.secrets.tacKey = 'Tplus-K3y-1C'; st.secrets.radKey = 'Rad-K3y-1C'; st.secrets.user = 'ADMIN'; st.secrets.pass = 'Adm1n-Pa55'; });
s.hand('R1 Topic 3: SSH on (requirement 1)', st => { s.D('R1').cfg.t3.ssh.on = true; });
s.hand('R1 Topic 3 AAA: press "TACACS+ -> RADIUS -> local" (console + vty), keep "Fall back to the local user" (requirement 2)', st => {
  const a = s.D('R1').cfg.t3.aaa; a.on = true; a.srv = 'both'; a.scope = 'all'; a.fallback = true; });
s.hand('R1 Topic 3 AAA: tick "Authorization: EXEC sessions" (requirement 4)', st => { s.D('R1').cfg.t3.aaa.authzExec = true; });
s.hand('R1 Topic 3 AAA: tick "Accounting: record sessions" (TACACS+ then RADIUS) and "Accounting: every level-15 command (TACACS+)" (requirement 5)', st => {
  const a = s.D('R1').cfg.t3.aaa; a.acctExec = true; a.acctTac = false; a.acctCmd = true; });
s.hand('R1 Topic 3 Privilege level: user SUPPORT, level 5, password Supp0rt-Pa55, command "ping", enable secret for level 5 = Lvl5-Pa55 (requirement 3)', st => {
  const p = s.D('R1').cfg.t3.priv; p.on = true; p.user = 'SUPPORT'; p.level = '5'; p.pass = 'Supp0rt-Pa55'; p.cmds = 'ping'; p.enLevel = true; p.enPass = 'Lvl5-Pa55'; });
s.hand('DSW1 Custom ACL: extended VLAN10-NO-AAA, "deny ip 192.168.10.0/24 192.168.60.0/24" then "permit ip any any", applied to Vlan10 in (requirement 7, part 3: on DSW1 for packets coming in from VLAN 10)', st => {
  s.D('DSW1').cfg.acls.push({ name: 'VLAN10-NO-AAA', kind: 'extended', rules: 'deny ip 192.168.10.0/24 192.168.60.0/24\npermit ip any any', port: 'Vlan10', dir: 'in' }); });

s.hand('Grid VLAN 60: select "Static" (part 3: pools for VLAN 10 and VLAN 20 only; ticking the server roles had turned VLAN 60 back to DHCP)', st => {
  st.vlans['60'].mode = 'static'; delete st.vlans['60'].byPc; });

s.save(__dirname);
