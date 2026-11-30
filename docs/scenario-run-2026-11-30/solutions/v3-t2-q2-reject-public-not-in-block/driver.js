// Solves scenarios/v3-t2-q2-reject-public-not-in-block in the HTML builder, from parts 1 to 4 of its paper.md only.
// EXPECT: reject. Built as printed, planted mistake included (the web server's public address 203.149.210.33).
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t2-q2-reject-public-not-in-block', '1C', 1);

// Part 2 and part 4: devices and cables (the outside PC is not part of the rack)
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-B'); s.device('isp', 'ISP1');
s.cable('R2', 'G0/0/0', 'ISP1', null);
s.cable('R2', 'G0/0/1', 'FW1', 'E1/1');
s.cable('FW1', 'E1/3', 'PC-B', null);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the
given addressing table in Table Q2 so that PC-B is able to access the Internet and external attacker is able to
visit the Web server hosted at PC-B.

Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to ISP1 for your
network rack. Similarly, refer to Appendix A for the public IP address block allocated for your network rack.

Address translation is done on R2. The Web server at PC-B is reachable from the Internet at the public IP address
203.149.210.33.

PC-B is able to ping hosts on the Internet.

In addition, configure security on FW1 to defend against:

- external attacker from conducting Slowloris attack on the Web server. One client may hold at most 10
  connections to the Web server at a time.

And configure security on R2 to defend against:

- internal users from sending spoof IP addresses out to the Internet

When ready, inform the examiner for demo.`);

// Part 3: Table Q2, pasted as printed
s.table(`| R2 | G0/0/0 | Refer to Appendix A | Refer to Appendix A | - | - |
| R2 | G0/0/1 | 192.168.44.1 | 255.255.255.252 | - | - |
| FW1 | E1/1 | 192.168.44.2 | 255.255.255.252 | - | - |
| FW1 | E1/3 | 192.168.55.9 | 255.255.255.248 | - | - |
| PC-B | NIC | 192.168.55.10 | 255.255.255.248 | 192.168.55.9 | 8.8.8.8 |`);

// Part 3, "Decided by the student": what the two paste boxes did not set
s.hand('Appendix A typed by hand so the web server gets the public address the paper prints (203.149.210.33)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.13/30', isp: '172.17.9.14', pub: '203.149.210.24/29', pool1: '', pool2: '', stat: '203.149.210.33' }; });
s.hand('R2: tick "PAT on the ISP interface address" (decided: the DMZ network is translated on the address of G0/0/0)', st => { s.D('R2').cfg.patIf = true; });
s.hand('FW1: Slowloris "Max per client" = 10 (the paper: one client may hold at most 10 connections)', st => { s.D('FW1').cfg.connPer = '10'; });

s.save(__dirname);
