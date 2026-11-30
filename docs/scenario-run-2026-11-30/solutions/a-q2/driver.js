// Solves scenarios/a-q2 in the HTML builder, from the "Question" part of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('a-q2', '7E', 1);   // Appendix A, rack 7E, ISP1 (R2 G0/0/0 to the first left-most ID port)

// Figure Q2 and the cables line: devices and cables
s.device('fw', 'FW1'); s.device('router', 'R2'); s.device('pc', 'PC-B'); s.device('isp', 'ISP');
s.cable('FW1', 'E1/1', 'R2', 'G0/1/1');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('FW1', 'E1/3', 'PC-B', null);

// The paper, pasted as it is
s.question(`Rack 7E

Question 2

Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the
given addressing table in Table Q2 so that PC-B is able to access the Internet and external attacker is able to
visit the Web server hosted at PC-B.

Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to the ISP for
your network rack.

Similarly, refer to Appendix A for the public IP address block allocated for your network rack.

Figure Q2 in words:

- FW1 E1/1 connects to R2 G0/1/1.
- R2 G0/0/0 connects to the Internet (ISP).
- FW1 E1/3 connects to PC-B / Web server.

| Device | Interface | IP Address/Mask   |
|--------|-----------|-------------------|
| R2     | G0/0/0    | Refer Appendix A  |
| R2     | G0/1/1    | Suitable IP       |
| FW1    | E1/1      | 192.168.40.101/30 |
| FW1    | E1/3      | Suitable IP       |
| PC-B   | -         | 192.168.50.202/29 |

In addition, configure security on FW1 to defend against:

1. external attacker from conducting Slowloris attack on the Web server

And configure security on R2 to defend against:

2. internal users (PC-B) from sending spoof IP addresses out to the Internet

When ready, inform the examiner for demo.`);

// Table Q2, pasted as printed
s.table(`| R2     | G0/0/0    | Refer Appendix A  |
| R2     | G0/1/1    | Suitable IP       |
| FW1    | E1/1      | 192.168.40.101/30 |
| FW1    | E1/3      | Suitable IP       |
| PC-B   | -         | 192.168.50.202/29 |`);

// By hand: values from "Decided by the student" that the paste boxes did not set
s.hand('Appendix A typed by hand so the web server gets the FIRST usable public address (203.149.211.73), rack 7E values', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.165/30', isp: '172.17.9.166', pub: '203.149.211.72/29', pool1: '', pool2: '', stat: '203.149.211.73' }; });
s.hand('FW1: Slowloris "per client" maximum = 10 (decided)', st => { s.D('FW1').cfg.connPer = '10'; });
// After the first run the Checks tab said the static .73 is inside the pool .73-.77: the pool is moved to the rest of the block
s.hand('Appendix A box: NAT pool 203.149.211.74 - 203.149.211.78 (keeps the web server address .73 out of the pool, as the warning asks)', st => {
  st.rack.raw.pool1 = '203.149.211.74'; st.rack.raw.pool2 = '203.149.211.78'; });

s.save(__dirname);
