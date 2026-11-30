// Solves scenarios/v3-mix2-q2 in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-mix2-q2', '1C', 2);

// Part 2 and part 4: devices and cables (the external attacker is a PC of another rack: not placed)
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-C'); s.device('isp', 'ISP');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('R2', 'G0/0/1', 'FW1', 'E1/1');
s.cable('FW1', 'E1/2', 'PC-C', null);

// Part 1: the question text, pasted as it is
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

// Part 3: Table Q2, pasted as printed
s.table(`| R2 | G0/0/0 | Refer to Appendix A (ISP2) | Refer to Appendix A | - | - |
| R2 | G0/0/1 | 10.2.0.2 | 255.255.255.252 | - | - |
| FW1 | E1/1 | Suitable IP | 255.255.255.252 | - | - |
| FW1 | E1/2 | First usable IP of the public block (Appendix A, ISP2) | 255.255.255.248 | - | - |
| PC-C | NIC | Last usable IP of the public block (Appendix A, ISP2) | 255.255.255.248 | FW1 E1/2 | 8.8.8.8 |`);

// By hand: the BAD rows typed into the grid (values from part 3), and what the paste boxes did not set
s.address('FW1', 'E1/2', '129.126.142.25', 29);                     // first usable of the ISP2 block (Table Q2, part 3)
s.address('PC-C', null, '129.126.142.30', 29);                        // last usable of the ISP2 block (Table Q2, part 3)
s.hand('R2: tick "No NAT" (part 1: no address translation in this question; PC-C uses the public block)', st => { s.D('R2').cfg.noNat = true; });
s.hand('Names and secrets: username netadmin, password Rack1C@ssh, domain ict2217.lab (the paper)', st => {
  st.secrets.user = 'netadmin'; st.secrets.pass = 'Rack1C@ssh'; st.secrets.domain = 'ict2217.lab'; });
s.hand('R2 Topic 3 SSH: tick "Only this network may connect (MGMT-ONLY)" = 129.126.142.30/32 (PC-C only)', st => {
  const x = s.D('R2').cfg.t3.ssh; x.on = true; x.acl = true; x.aclNet = '129.126.142.30/32'; });
s.hand('R2 Topic 3: tick "Block after repeated failures": 3 attempts within 60 s, block for 120 s', st => {
  const l = s.D('R2').cfg.t3.login; l.block = true; l.attempts = '3'; l.within = '60'; l.blockFor = '120'; });
s.hand('FW1: SYN flood "Max half-open" = 100, "Max half-open per client" = 10 (part 3)', st => { const c = s.D('FW1').cfg; c.synMax = '100'; c.synPer = '10'; });

s.save(__dirname);
