// Solves scenarios/v3-t2-q2-fw-scan-pat-1c in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t2-q2-fw-scan-pat-1c', '1C', 1);

// Part 2 and part 4: devices and cables
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('isp', 'ISP');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('R2', 'G0/0/1', 'FW1', 'E1/1');
s.cable('FW1', 'E1/3', 'PC-B', null);
s.cable('FW1', 'E1/5', 'PC-A', null);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the partial addressing table in Table Q2 so that PC-A and PC-B are able to access the Internet and external users are able to visit the Web server hosted at PC-B.
Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to ISP1 for your network rack. Similarly, refer to Appendix A for the public IP address block allocated for your network rack.
Address translation is done on R2. The Web server at PC-B is reachable from the Internet at the first usable IP address of your public IP address block. Users of the inside network (PC-A) share the IP address of R2 G0/0/0 when they access the Internet.
In addition:
1. PC-A is able to visit the Web server at PC-B, and PC-A is able to ping PC-B and hosts on the Internet.
2. PC-B is not able to ping PC-A or to open any connection to PC-A.
3. External users are able to open the Web page (HTTP) at PC-B only. Nothing else may enter from the Internet.
Configure security on FW1 to defend against external attackers from conducting:
- Ping sweeping and port scanning attacks
When ready, inform the examiner for demo.`);

// Part 3: Table Q2, pasted as printed
s.table(`| R2 | G0/0/0 | Refer to Appendix A | Refer to Appendix A | - | - |
| R2 | G0/0/1 | Suitable IP | 255.255.255.252 | - | - |
| FW1 | E1/1 | 192.168.31.6 | 255.255.255.252 | - | - |
| FW1 | E1/3 | Suitable IP | 255.255.255.240 | - | - |
| FW1 | E1/5 | 192.168.35.1 | 255.255.255.0 | - | - |
| PC-A | NIC | 192.168.35.10 | 255.255.255.0 | 192.168.35.1 | 8.8.8.8 |
| PC-B | NIC | 192.168.33.18 | 255.255.255.240 | 192.168.33.30 | 8.8.8.8 |`);

// Part 3, "Decided by the student": what the two paste boxes did not set
s.address('FW1', 'E1/3', '192.168.33.30', 28);                       // PC-B's gateway in Table Q2
s.hand('R2: tick "PAT on the ISP interface" (the paper: inside users share the address of R2 G0/0/0)', st => { s.D('R2').cfg.patIf = true; });
s.hand('Appendix A typed by hand so the web server gets the FIRST usable public address (203.149.210.25)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.13/30', isp: '172.17.9.14', pub: '203.149.210.24/29', pool1: '', pool2: '', stat: '203.149.210.25' }; });

s.save(__dirname);
