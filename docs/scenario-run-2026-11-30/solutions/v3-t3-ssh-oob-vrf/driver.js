// Solves scenarios/v3-t3-ssh-oob-vrf in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t3-ssh-oob-vrf', null);   // no ISP, no Appendix A

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('router', 'R2'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('l2sw', 'SW2');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('pc', 'PC-M');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/1');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/3', 'PC-A', null);
s.cable('SW1', 'G1/0/12', 'PC-B', null);
s.cable('R1', 'G0/0/0', 'SW2', 'G1/0/1');
s.cable('R2', 'G0/0/1', 'SW2', 'G1/0/2');
s.cable('PC-M', null, 'SW2', 'G1/0/3');

// Part 1 / 4: access port ranges on SW1
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW1', 'G1/0/11-20', 20);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server and DSW1 is the
distribution switch, so that any PC including PC-A connected to any port G1/0/1 - 10 (VLAN 10, STAFF) or any port
G1/0/11 - 20 (VLAN 20, SALES) on access switch SW1 is able to obtain suitable IP address from the DHCP server at R1.
The partial addressing table is shown in Table Q1. Use static routes.

In addition, the network devices are to be managed over a separate management network 192.168.99.0/24. SW2 is left
unconfigured (factory defaults) and only joins the three management cables.

1. R1 G0/0/0 is the management port of R1. Keep it in a separate routing table (VRF) named MGMT, so that user
   traffic and management traffic cannot cross over on R1.
2. Enable SSH version 2 on R1: domain name ict2217.lab, RSA key of 2048 bits, at most 3 authentication retries,
   timeout 60 seconds. The network engineer logs in with user name netadmin and secret Adm1n-Pa55, kept on R1.
   All remote login lines of R1 accept SSH only. The console of R1 asks for the same user name and password.
3. An SSH session to R1 can be opened from the management network only. No PC in VLAN 10 or VLAN 20 is able to
   open an SSH session to R1. Everything else these PCs can do now must still work.
4. R2 is the time server of the management network (NTP master, stratum 3). R1 is synchronising its clock with R2
   over the management network.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/1 | 10.10.1.1 | 255.255.255.252 | - | - |
| R1 | G0/0/0 | 192.168.99.1 | 255.255.255.0 | - | - |
| R2 | G0/0/1 | 192.168.99.2 | 255.255.255.0 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 192.168.10.254 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 192.168.20.254 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 192.168.10.254 | 8.8.8.8 |
| PC-B | NIC | DHCP | 255.255.255.0 | 192.168.20.254 | 8.8.8.8 |
| PC-M | NIC | 192.168.99.10 | 255.255.255.0 | 192.168.99.1 | - |`);

// By hand: fixes after reading the QUESTION and TABLE lines
s.hand('DSW1: remove the two ranges the question paste added there (G1/0/1-10 and G1/0/11-20 are SW1 ports; DSW1 G1/0/1 is the routed link to R1). Then press Apply on the table again', st => {
  s.D('DSW1').cfg.ranges = []; });
s.table(`| R1 | G0/0/1 | 10.10.1.1 | 255.255.255.252 | - | - |
| R1 | G0/0/0 | 192.168.99.1 | 255.255.255.0 | - | - |
| R2 | G0/0/1 | 192.168.99.2 | 255.255.255.0 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 192.168.10.254 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 192.168.20.254 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 192.168.10.254 | 8.8.8.8 |
| PC-B | NIC | DHCP | 255.255.255.0 | 192.168.20.254 | 8.8.8.8 |
| PC-M | NIC | 192.168.99.10 | 255.255.255.0 | 192.168.99.1 | - |`);
s.vlan(10, { gw: '192.168.10.254', prefix: '24' });   // TABLE BAD rows: typed into the VLAN grid
s.vlan(20, { gw: '192.168.20.254', prefix: '24' });

// By hand: part 1 requirements the paste boxes do not tick
s.hand('Names and secrets: local user netadmin / Adm1n-Pa55, domain ict2217.lab (requirement 2)', st => {
  st.secrets.user = 'netadmin'; st.secrets.pass = 'Adm1n-Pa55'; st.secrets.domain = 'ict2217.lab'; });
s.hand('R1 Topic 3 SSH: SSH login retries 3, SSH time-out 60 s (requirement 2)', st => {
  const x = s.D('R1').cfg.t3.ssh; x.on = true; x.retries = '3'; x.sshTimeout = '60'; });
s.hand('R1 Login protection: tick "Console asks for the local username (login local)" (requirement 2)', st => { s.D('R1').cfg.t3.login.conLocal = true; });
s.hand('R1 Topic 3: tick "Management port in VRF MGMT", port G0/0/0, IP/prefix 192.168.99.1/24, tick "NTP and syslog also go over the VRF" (requirements 1 and 4)', st => {
  const v = s.D('R1').cfg.t3.vrf; v.on = true; v.port = 'G0/0/0'; v.ip = '192.168.99.1/24'; v.svc = true; });
s.hand('R2 Topic 3 NTP: "the NTP server (master)", stratum 3, untick "Authenticated (key 1)" (requirement 4 gives no key)', st => {
  const n = s.D('R2').cfg.t3.ntp; n.mode = 'master'; n.stratum = '3'; n.auth = false; });
s.hand('R1 Topic 3 NTP: "an NTP client", NTP server IP 192.168.99.2, untick "Authenticated (key 1)" (requirement 4; part 3: R2 at 192.168.99.2 inside VRF MGMT)', st => {
  const n = s.D('R1').cfg.t3.ntp; n.mode = 'client'; n.server = '192.168.99.2'; n.auth = false; });
s.hand('R1 Custom ACL: extended NO-USER-SSH on G0/0/1 in: "deny tcp any 10.10.1.1 22", "permit ip any any" (requirement 3; part 3: on R1, port towards DSW1, packets coming in)', st => {
  s.D('R1').cfg.acls.push({ name: 'NO-USER-SSH', kind: 'extended', rules: 'deny tcp any 10.10.1.1 22\npermit ip any any', port: 'GigabitEthernet0/0/1', dir: 'in' }); });

s.save(__dirname);
