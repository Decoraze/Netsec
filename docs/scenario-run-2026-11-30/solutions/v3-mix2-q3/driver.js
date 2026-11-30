// Solves scenarios/v3-mix2-q3 in the HTML builder, from parts 1 to 4 of its paper.md only.
// Question 3 joins Questions 1 and 2: their steps are repeated on the same canvas, then the baseline is taken
// ("Show only the new lines"), then Question 3's own steps.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-mix2-q3', '1C', 2);

/* ================= Question 1 (v3-mix2-q1), as solved there ================= */
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/24');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/1');
s.cable('SW1', 'G1/0/3', 'PC-A', null);
s.cable('SW1', 'G1/0/20', 'PC-B', null);
s.range('SW1', 'G1/0/2-12', 30);
s.range('SW1', 'G1/0/13-22', 40);
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1 where switch DSW1 is the distribution switch and switch SW1
is the access switch. DSW1 is to function as the DHCP server for VLAN 30 (STAFF) and router R1 is to function
as the DHCP server for VLAN 40 (LAB).

Configure router R1 and switches DSW1 and SW1 with reference to the given addressing table in Table Q1 so that
any PC connected to any port G1/0/2 - 12 (VLAN 30) or any port G1/0/13 - 22 (VLAN 40) on SW1 is able to obtain
a suitable IP address and to ping the PCs in the other VLAN. The first 10 usable IP addresses of each VLAN
must not be handed out.

PC-B is a host with a fixed IP address in VLAN 40. It is always connected to SW1 G1/0/20 and must keep
working. Its address must not be handed out to another PC.

R1 and DSW1 are to exchange their routes using OSPF in area 0. Do not configure any static route. OSPF
messages must not be sent towards the PCs.

In addition, configure security on switch SW1 to defend against internal attacker from conducting:

1. MAC flooding attack from any port G1/0/2 - 12. One port may serve at most 2 devices. If an attack is
   detected, the interface should be shut down, but should automatically recover after 30 seconds.
2. ARP poisoning attack in VLAN 40.

When ready, inform the examiner for demo.`);
s.table(`| R1 | G0/0/1 | 172.16.0.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/24 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 30 | 192.168.30.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 40 | 192.168.40.129 | 255.255.255.128 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 192.168.30.1 | 8.8.8.8 |
| PC-B | NIC | 192.168.40.200 | 255.255.255.128 | 192.168.40.129 | 8.8.8.8 |`);
s.vlan(40, { mode: 'dhcp' });
s.hand('Tick "Routing by OSPF area 0" (Q1: OSPF area 0 between R1 and DSW1)', st => { st.opts.ospf = true; });
s.hand('SW1 range G1/0/13-22 (VLAN 40): untick "MAC flooding" that the question paste ticked there (Q1: G1/0/2-12 only)', st => {
  s.D('SW1').cfg.ranges.filter(r => String(r.vlan) === '40').forEach(r => { r.d.mac = false; }); });
s.hand('SW1: "Port-security max" = 2 (Q1 attack 1)', st => { s.D('SW1').cfg.psMax = '2'; });
s.hand('SW1: "Hosts with a static IP" add PC-B 192.168.40.200, MAC 3C52.82AA.40C8, VLAN 40, port G1/0/20 (Q1 part 3)', st => {
  s.D('SW1').cfg.staticHosts.push({ ip: '192.168.40.200', mac: '3C52.82AA.40C8', vlan: '40', port: 'G1/0/20' }); });

/* ================= Question 2 (v3-mix2-q2), as solved there ================= */
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-C'); s.device('isp', 'ISP');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('R2', 'G0/0/1', 'FW1', 'E1/1');
s.cable('FW1', 'E1/2', 'PC-C', null);
s.question(`Rack 1C

Question 2

Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the
given addressing table in Table Q2 so that PC-C is able to ping and browse the Internet and external attacker
is able to visit the Web server hosted at PC-C. Nothing else may enter from the Internet.

Connect R2 G0/0/0 to ISP2. Refer to Appendix A at the end of the paper for the interface IP address of R2
G0/0/0 connecting to ISP2 for your network rack, and for the public IP address block allocated by ISP2 to your
network rack. FW1 E1/2 and PC-C use IP addresses of this public block as stated in Table Q2. No address
translation is to be configured in this question.

Configure R2 for remote management:

- Remote login to R2 is by SSH version 2 only, with the local user netadmin and password Rack1C@ssh. Use
  ict2217.lab as the domain name. Telnet must be refused.
- R2 must accept SSH from PC-C only. PC-C logs in at the IP address of R2 G0/0/1. SSH to R2 from the Internet
  or from any other IP address must be refused.
- If 3 login attempts fail within 60 seconds, R2 must refuse every login attempt for the next 120 seconds.

In addition, configure security on FW1 to defend against external attacker from conducting:

1. TCP SYN flooding attack on the Web server
2. Ping sweeping and port scanning attacks on the network behind FW1

When ready, inform the examiner for demo.`);
s.table(`| R2 | G0/0/0 | Refer to Appendix A (ISP2) | Refer to Appendix A | - | - |
| R2 | G0/0/1 | 10.2.0.2 | 255.255.255.252 | - | - |
| FW1 | E1/1 | Suitable IP | 255.255.255.252 | - | - |
| FW1 | E1/2 | First usable IP of the public block (Appendix A, ISP2) | 255.255.255.248 | - | - |
| PC-C | NIC | Last usable IP of the public block (Appendix A, ISP2) | 255.255.255.248 | FW1 E1/2 | 8.8.8.8 |`);
s.address('FW1', 'E1/2', '129.126.142.25', 29);
s.address('PC-C', null, '129.126.142.30', 29);
s.hand('R2: tick "No NAT" (Q2: no address translation in this question)', st => { s.D('R2').cfg.noNat = true; });
s.hand('Names and secrets: username netadmin, password Rack1C@ssh, domain ict2217.lab (Q2)', st => {
  st.secrets.user = 'netadmin'; st.secrets.pass = 'Rack1C@ssh'; st.secrets.domain = 'ict2217.lab'; });
s.hand('R2 Topic 3 SSH: tick "Only this network may connect (MGMT-ONLY)" = 129.126.142.30/32 (PC-C only)', st => {
  const x = s.D('R2').cfg.t3.ssh; x.on = true; x.acl = true; x.aclNet = '129.126.142.30/32'; });
s.hand('R2 Topic 3: tick "Block after repeated failures": 3 attempts within 60 s, block for 120 s', st => {
  const l = s.D('R2').cfg.t3.login; l.block = true; l.attempts = '3'; l.within = '60'; l.blockFor = '120'; });
s.hand('FW1: SYN flood "Max half-open" = 100, "Max half-open per client" = 10 (Q2 part 3)', st => { const c = s.D('FW1').cfg; c.synMax = '100'; c.synPer = '10'; });

/* ================= Question 3 ================= */
s.baseline();

// Part 4: the one new cable
s.cable('FW1', 'E1/8', 'R1', 'G0/0/0');

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 3

Join the networks of Question 1 and Question 2 with one new cable from FW1 E1/8 to R1 G0/0/0, without removing
anything configured in Question 1 and Question 2, according to the addressing table in Table Q3, so that:

1. Any PC in VLAN 30 or VLAN 40, including PC-A and PC-B, is able to ping and browse the Internet. The PCs
   keep their private IP addresses: R2 translates VLAN 30 and VLAN 40 to the IP address of its own interface
   G0/0/0. PC-C keeps its public IP address and is not translated.
2. PC-A (VLAN 30) is able to open the Web server at PC-C. Hosts in VLAN 40, including PC-B, are NOT able to
   open the Web server at PC-C (TCP port 80); everything else they could do before must still work. Configure
   this rule on DSW1.
3. PC-C is not able to start any connection to VLAN 30 or VLAN 40.
4. R2 still accepts SSH from PC-C only: PC-A and PC-B must be refused.

OSPF stays between R1 and DSW1 only. FW1 and R2 use static routes. R1 and DSW1 each use a static default route
towards the firewall.

Everything demonstrated in Question 1 and Question 2 must still work.

When ready, inform the examiner for demo.`);

// Part 3: Table Q3, pasted as printed
s.table(`| FW1 | E1/8 | 172.16.1.1 | 255.255.255.252 | - | - |
| R1 | G0/0/0 | Suitable IP | 255.255.255.252 | - | - |`);

// By hand: what the two paste boxes did not set
s.hand('R2: untick "No NAT" and tick "PAT on the ISP interface address" (requirement 1: the VLANs are translated to the address of R2 G0/0/0)', st => {
  const c = s.D('R2').cfg; c.noNat = false; c.patIf = true; });
s.hand('DSW1: add ACL VLAN40-NO-WEB (extended): deny tcp 192.168.40.128/25 to 129.126.142.30 eq 80, then permit ip any any; applied on Vlan40, in (requirement 2, part 3: DSW1, VLAN 40 interface, packets coming in from the PCs)', st => {
  s.D('DSW1').cfg.acls.push({ name: 'VLAN40-NO-WEB', kind: 'extended', rules: 'deny tcp 192.168.40.128/25 129.126.142.30 eq 80\npermit ip any any', port: 'Vlan40', dir: 'in' }); });

s.save(__dirname);
