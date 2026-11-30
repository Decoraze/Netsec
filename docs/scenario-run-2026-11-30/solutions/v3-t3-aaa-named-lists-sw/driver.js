// Solves scenarios/v3-t3-aaa-named-lists-sw in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t3-aaa-named-lists-sw', null);   // no ISP, no Appendix A

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('server', 'SRV');
s.cable('R1', 'G0/0/0', 'DSW1', 'G1/0/1');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('DSW1', 'G1/0/10', 'SRV', null);
s.cable('SW1', 'G1/0/2', 'PC-A', null);
s.cable('SW1', 'G1/0/9', 'PC-B', null);

// Part 1 / 4: access port ranges
s.range('SW1', 'G1/0/1-8', 10);
s.range('SW1', 'G1/0/9-16', 20);
s.range('DSW1', 'G1/0/10-12', 50);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server and DSW1 is the
distribution switch, so that any PC including PC-A connected to any port G1/0/1 - 8 (VLAN 10, STAFF) or any port
G1/0/9 - 16 (VLAN 20, ADMIN) on access switch SW1 is able to obtain suitable IP address from the DHCP server at R1.
PC-B is the administrator's PC and keeps the fixed address in Table Q1. SRV is a server PC on DSW1 G1/0/10
(VLAN 50, SERVERS, ports G1/0/10 - 12 of DSW1). The partial addressing table is shown in Table Q1. Use static
routes.

In addition, configure remote management of the access switch SW1:

1. SW1 has the management address in Table Q1 (VLAN 99, MGMT) and must be reachable from every VLAN.
2. Enable SSH version 2 on SW1 (domain name netsec.lab, RSA key of 2048 bits). All remote login lines of SW1
   accept SSH only.
3. Logins on SW1 are checked by the TACACS+ server running on SRV (TACACS.net), shared key Tac-K3y-2217. SRV is
   already set up: it accepts SW1 at its management address with this key and holds the user tacadmin with
   password Tac-Pa55.
   - Remote login lines: a method list named VTY-AUTH. The TACACS+ server first; if it does not answer, the user
     kept on SW1, with the user name checked case-sensitively.
   - Console: a method list named CON-AUTH. The TACACS+ server first; if it does not answer, the secret for
     privileged mode is accepted as the login password.
   - Use these two named lists only.
4. The user kept on SW1 is localadmin with secret L0cal-Pa55. The secret for privileged mode is En4ble-2217.
5. Only PC-B is able to open an SSH session to SW1; no other PC and no server is. All other traffic must work as
   before. Configure this on DSW1.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/0 | 10.0.0.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 10.0.10.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 10.0.20.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 50 | 10.0.50.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 99 | 10.0.99.1 | 255.255.255.0 | - | - |
| SW1 | VLAN 99 | 10.0.99.2 | 255.255.255.0 | 10.0.99.1 | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 10.0.10.1 | 8.8.8.8 |
| PC-B | NIC | 10.0.20.10 | 255.255.255.0 | 10.0.20.1 | 8.8.8.8 |
| SRV | NIC | 10.0.50.10 | 255.255.255.0 | 10.0.50.1 | - |`);

// By hand: fixes after reading the QUESTION and TABLE lines
s.hand('DSW1: remove the two ranges the question paste added there (G1/0/1-8 = VLAN 10, G1/0/9-16 = VLAN 20 are SW1 ports; DSW1 G1/0/1 is the routed link to R1). Then press Apply on the table again', st => {
  s.D('DSW1').cfg.ranges = s.D('DSW1').cfg.ranges.filter(r => String(r.vlan) === '50'); });
s.table(`| R1 | G0/0/0 | 10.0.0.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 10.0.10.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 10.0.20.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 50 | 10.0.50.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 99 | 10.0.99.1 | 255.255.255.0 | - | - |
| SW1 | VLAN 99 | 10.0.99.2 | 255.255.255.0 | 10.0.99.1 | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 10.0.10.1 | 8.8.8.8 |
| PC-B | NIC | 10.0.20.10 | 255.255.255.0 | 10.0.20.1 | 8.8.8.8 |
| SRV | NIC | 10.0.50.10 | 255.255.255.0 | 10.0.50.1 | - |`);
// TABLE BAD rows (DSW1 VLAN 10/20/50/99, SW1 VLAN 99): typed into the VLAN grid and SW1's management box
s.vlan(10, { gw: '10.0.10.1', prefix: '24' });
s.vlan(20, { gw: '10.0.20.1', prefix: '24' });
s.vlan(50, { gw: '10.0.50.1', prefix: '24' });
s.vlan(99, { gw: '10.0.99.1', prefix: '24' });
s.hand('SW1 Switch-wide options: Management VLAN 99, IP/prefix 10.0.99.2/24 (Table Q1 row SW1 VLAN 99, requirement 1)', st => {
  s.D('SW1').cfg.mgmtVlan = '99'; s.D('SW1').cfg.mgmtIp = '10.0.99.2/24'; });
s.address('SW1', 'Vlan99', '10.0.99.2', 24);   // warning "SW1 Vlan99 has no IP address yet": typed in the addressing grid as well
s.hand('Grid VLAN 20: select "DHCP" (the table row of PC-B set it to static; part 1: any PC on G1/0/9-16 gets an address from R1). VLAN 50 and VLAN 99: select "Static" (part 3: pools for VLAN 10 and 20 only)', st => {
  st.vlans['20'].mode = 'dhcp'; delete st.vlans['20'].byPc;
  st.vlans['50'].mode = 'static'; delete st.vlans['50'].byPc;
  st.vlans['99'].mode = 'static'; delete st.vlans['99'].byPc; });
s.hand('SRV: tick the role "TACACS+ server" (warning: TACACS+ has no server IP; part 1: SRV runs TACACS.net)', st => { s.D('SRV').cfg.roles.tacacs = true; });
s.hand('Names and secrets: local user localadmin / L0cal-Pa55, enable secret En4ble-2217, TACACS+ key Tac-K3y-2217, domain netsec.lab (requirements 2, 3, 4)', st => {
  st.secrets.user = 'localadmin'; st.secrets.pass = 'L0cal-Pa55'; st.secrets.enable = 'En4ble-2217'; st.secrets.tacKey = 'Tac-K3y-2217'; st.secrets.domain = 'netsec.lab'; });
s.hand('DSW1 Custom ACL: extended SSH-TO-SW1, "permit tcp host 10.0.20.10 host 10.0.99.2 22", "deny tcp any host 10.0.99.2 22", "permit ip any any", applied to Vlan99 out (requirement 5, part 3: where packets leave into VLAN 99)', st => {
  s.D('DSW1').cfg.acls.push({ name: 'SSH-TO-SW1', kind: 'extended', rules: 'permit tcp host 10.0.20.10 host 10.0.99.2 22\ndeny tcp any host 10.0.99.2 22\npermit ip any any', port: 'Vlan99', dir: 'out' }); });

s.save(__dirname);
