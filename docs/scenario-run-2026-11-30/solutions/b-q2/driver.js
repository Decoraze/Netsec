// Solves scenarios/b-q2 in the HTML builder, from the student-visible part of its paper.md only (up to "## Asked").
const { session } = require('../../builder/builder-lib.js');
const s = session('b-q2', '7E', 1);

// Figure Q2: devices and cables (ports as the figure prints them)
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-B'); s.device('isp', 'ISP');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('FW1', 'E1/1', 'R2', 'G0/1/1');
s.cable('FW1', 'E1/3', 'PC-B', null);

// The question text, pasted as it is
s.question(`Question 2
Set up the network topology as shown in Figure 2. Configure firewall FW1 and edge router R2 according to the given addressing table in Table 2 so that PC-B is able to access the Internet and external attacker is able to visit the Web server hosted at PC-B.
Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to the ISP for your network rack.
Similarly, refer to Appendix A for the public IP address block allocated for your network rack.
In addition, configure security to defend against external attackers from conducting:
- Ping sweeping and port scanning attacks
When ready, inform the examiner for demo.
Note: Please DO NOT WAIT if all examiners are temporary busy assessing the demo of other students. Proceed to attempt the other Question if not completed yet.`);

// Table Q2, pasted as printed
s.table(`| R2   | G0/0/0    | Refer Appendix A  |
|      | G0/1/1    | Suitable IP       |
| FW1  | E1/1      | 192.168.40.101/30 |
|      | E1/3      | Suitable IP       |
| PC-B | -         | 192.168.50.202/29 |`);

// Decided by the student: rack 7E read from the older Appendix A table, web server on the FIRST usable public address
s.hand('Appendix A typed by hand (older rack table, rack 7E): R2 G0/0/0 172.17.9.245/30, ISP 172.17.9.246, public block 203.149.211.232/29, web server static 203.149.211.233 (first usable)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.245/30', isp: '172.17.9.246', pub: '203.149.211.232/29', pool1: '', pool2: '', stat: '203.149.211.233' }; });
// After reading WARNINGS ("web server's public address is inside the NAT pool"): start the pool one address later
s.hand('Appendix A box: NAT pool start typed as 203.149.211.234 so the pool no longer holds the web server address .233 (fix asked by the Checks tab)', st => {
  st.rack.raw.pool1 = '203.149.211.234'; });

s.save(__dirname);
