const {E,mk}=require('./h.js');
const T1=`R1 G0/0/0 10.50.1.1 /29
R1 G0/0/1 10.50.2.1 /29
PC-A NIC DHCP /26 192.168.50.65 8.8.8.8`;
function q1(){ const st=mk({dev:['router:R1','l3sw:DSW1','l3sw:DSW2','l2sw:SW1','pc:PC-A'],cab:['R1 G0/0/0 ~ DSW1 G1/0/24','R1 G0/0/1 ~ DSW2 G1/0/24','DSW1 G1/0/11 ~ SW1 G1/0/23','DSW2 G1/0/12 ~ SW1 G1/0/24','SW1 G1/0/1 ~ PC-A'],rng:['SW1 G1/0/1-22 50 starv,bpdu'],set:(st,D)=>{ D('R1').cfg.dhcpServer=true; }}); E.applyTable(st,T1); return st; }
let st=q1(); let R=E.run(st); console.log('--- S3-Q1 static:'); R.warns.filter(w=>/equal static|question/.test(w.m)).forEach(w=>console.log(' WARN ['+w.dev+'] '+w.m));
st.opts.ospf=true; R=E.run(st); console.log('--- S3-Q1 OSPF: pull warnings =',R.warns.filter(w=>/equal static/.test(w.m)).length);
// add a DSW1-DSW2 trunk: warning should go away
st=q1(); E.addCable(st,E.devByName(st,'DSW1').id,'GigabitEthernet1/0/1',E.devByName(st,'DSW2').id,'GigabitEthernet1/0/1'); R=E.run(st); console.log('--- with DSW1-DSW2 cable: pull warnings =',R.warns.filter(w=>/equal static/.test(w.m)).length);
const q2=`Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the given addressing table in Table Q2 so that PC-B and PC-C are able to access the Internet and external attacker is able to visit the Web server hosted at PC-B. Refer to Appendix A. In addition, configure security on FW1 to defend against: external attacker from conducting Slowloris attack on the Web server`;
st=mk({dev:['fw:FW1','router:R2','isp:ISP','pc:PC-B','pc:PC-C'],cab:['FW1 E1/1 ~ R2 G0/0/1','R2 G0/0/0 ~ ISP','FW1 E1/2 ~ PC-B','FW1 E1/3 ~ PC-C']});
st.question=q2; R=E.run(st); console.log('--- Q2 nothing ticked:'); R.warns.filter(w=>/question/i.test(w.m)).forEach(w=>console.log(' WARN '+w.m));
E.detect(st,q2); R=E.run(st); console.log('--- Q2 after detect: question warnings =',R.warns.filter(w=>/question/i.test(w.m)).length);
E.devByName(st,'FW1').cfg.slow=false; R=E.run(st); console.log('--- Q2 Slowloris unticked:'); R.warns.filter(w=>/question/i.test(w.m)).forEach(w=>console.log(' WARN '+w.m));
st=E.newState(); st.question=q2; R=E.run(st); console.log('--- Q2 empty canvas:'); R.warns.filter(w=>/question/i.test(w.m)).forEach(w=>console.log(' WARN '+w.m));
