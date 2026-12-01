// Re-checks every finding of REVIEW.md against the live tool/engine.js. Usage: node recheck.js   (prints OPEN/fixed per item)
const SP='/tmp/claude-0/-home-claude/93fec407-af83-543a-b06b-f7c36c144f18/scratchpad/';
const {E,mk}=require(SP+'anew/w/h.js'); const fs=require('fs'); const recs=JSON.parse(fs.readFileSync(__dirname+'/allrecs.json'));
const QW=/^The question asks for this|^From the question/, PW=/with equal static routes/;
const res=[]; function rep(id,open,detail){ res.push((open?'OPEN  ':'fixed ')+id+(detail?'  :: '+detail:'')); }
const say=(st,d,t)=>E.run(st).demo.say.filter(x=>(!d||x.d===d)&&(!t||t.test(x.t)));
const rowsOf=src=>{ const r=recs.find(x=>x.src===src); return r?JSON.parse(r.st):null; };
// S4-Q1 state (SW2 VLAN 20, DHCP from R1 routed port, starvation + MAC flooding)
const s4=rowsOf('anew_s4'); const s4say=E.run(s4).demo.say;
const bad=s4say.find(x=>/No PC in that VLAN uses DHCP/.test(x.s)); rep('A1 S4-Q1 SW2 "No PC in that VLAN uses DHCP"',!!bad,bad&&bad.s.slice(0,90));
rep('A2 S4-Q1 MAC flooding row missing',!s4say.some(x=>/MAC flooding/.test(x.t)&&x.d==='SW2'));
// dedupe across two switches
let st=mk({dev:['router:R1','l3sw:DSW1','l2sw:SW1','l2sw:SW2','pc:PC-A','pc:PC-B'],cab:['R1 G0/0/0 ~ DSW1 G1/0/24','DSW1 G1/0/1 ~ SW1 G1/0/24','DSW1 G1/0/2 ~ SW2 G1/0/24','SW1 G1/0/1 ~ PC-A','SW2 G1/0/1 ~ PC-B'],rng:['SW1 G1/0/1-20 10 starv,bpdu','SW2 G1/0/1-20 20 starv,bpdu'],set:(st,D)=>{ D('R1').cfg.dhcpServer=true; D('SW1').cfg.errSec='30'; D('SW2').cfg.errSec='30'; }});
E.applyTable(st,'R1 G0/0/0 10.0.0.1 /30\nPC-A NIC DHCP /24 192.168.10.1\nPC-B NIC DHCP /24 192.168.20.1');
const sw2=say(st,'SW2').map(x=>x.t); rep('A3 rows dropped for 2nd switch (dedupe key t|s)',!(sw2.includes('DHCP starvation')&&sw2.includes('Auto recovery')&&sw2.includes('STP attack (BPDU guard)')),'SW2 topics: '+sw2.join(', '));
// regression-wide text bugs
let vrf=0, sysl=0, aaaDot=0, aaaLocal=0, ecL=0, priv=0, privCfg=0, port80=0;
recs.forEach(r=>{ const s=JSON.parse(r.st); const R=E.run(s); R.demo.say.forEach(x=>{ if(/gets its time from vrf/.test(x.s)) vrf++; if(/syslog server (dmz|outside|inside|<NAMEIF>)\b/.test(x.s)) sysl++; if(/\. and records what they do/.test(x.s)) aaaDot++; if(x.t==='Privilege level') priv++; });
  R.configs.forEach(K=>{ if(K.lines.some(l=>/^privilege exec level/.test(l))) privCfg++; if(K.type==='fw'&&K.lines.length&&K.lines.every(l=>!/^aaa-server/.test(l))&&R.demo.say.some(x=>x.t==='AAA'&&x.d===K.name&&/server/.test(x.s))) aaaLocal++;
    if(K.lines.some(l=>/^icmp deny any outside/.test(l))&&K.lines.some(l=>/permit tcp any host \S+ eq https/.test(l))&&R.demo.say.some(x=>x.d===K.name&&/only that port \(80\)/.test(x.s))) port80++; }); });
rep('A4 NTP "gets its time from vrf."',vrf>0,vrf+' rows'); rep('A5 ASA syslog server = nameif',sysl>0,sysl+' rows'); rep('A6 AAA ". and records"',aaaDot>0,aaaDot+' rows');
rep('A7 AAA row claims a server on FW with LOCAL only',aaaLocal>0,aaaLocal+' configs'); rep('A8 Privilege row missing',priv<privCfg/2,priv+' rows for '+privCfg+' configs with privilege exec');
rep('A10 FW scan row says only port 80 while https is open',port80>0,port80+' configs');
// EtherChannel PAgP
st=mk({dev:['router:R1','l3sw:DSW1','l2sw:SW1','pc:PC-A'],cab:['R1 G0/0/0 ~ DSW1 G1/0/24','DSW1 G1/0/11 ~ SW1 G1/0/23','DSW1 G1/0/13 ~ SW1 G1/0/21','SW1 G1/0/1 ~ PC-A'],rng:['SW1 G1/0/1-20 50'],set:(st,D)=>{ D('DSW1').cfg.ecMode='desirable'; D('SW1').cfg.ecMode='desirable'; }});
const ec=say(st,null,/EtherChannel/)[0]; rep('A9 EtherChannel PAgP described as LACP',!!(ec&&/LACP/.test(ec.s)),ec&&ec.s.slice(0,80));
// qCheck
const pages=fs.readFileSync(__dirname+'/sheets/all.txt','utf8').split('\f'); const txt=i=>pages[i].replace(/\s+/g,' ');
st=mk({dev:['router:R1','l3sw:DSW1','l2sw:SW1','l2sw:SW2','pc:PC-A','pc:PC-B'],cab:['R1 G0/0/0 ~ DSW1 G1/0/23','DSW1 G1/0/3 ~ SW2 G1/0/1','SW2 G1/0/2 ~ SW1 G1/0/2','SW1 G1/0/3 ~ PC-A','SW2 G1/0/3 ~ PC-B'],rng:['SW1 G1/0/3-24 10 starv,rogue','SW2 G1/0/3-24 20 starv,rogue'],set:(st,D)=>{ D('R1').cfg.dhcpServer=true; }}); st.question=txt(3);
let w=E.run(st).warns.filter(x=>QW.test(x.m)).map(x=>x.m); rep('B1 S2-Q1 done by hand still warns',w.length>0,w.length+': '+w.map(m=>m.slice(0,70)).join(' | '));
const p5=require(__dirname+'/cap2/pynew_py5.json')[0]; st=JSON.parse(p5.st); E.detect(st,p5.q); st.devices.forEach(d=>(d.cfg.ranges||[]).forEach(x=>x.d.starv=true)); st.question=p5.q; w=E.run(st).warns.filter(x=>QW.test(x.m)).map(x=>x.m); rep('B2 PY5 starvation ticked still warns',w.length>0,w.join(' | ').slice(0,120));
const T1='R1 G0/0/0 10.50.1.1 /29\nR1 G0/0/1 10.50.2.1 /29\nPC-A NIC DHCP /26 192.168.50.65 8.8.8.8';
st=mk({dev:['router:R1','l3sw:DSW1','l3sw:DSW2','l2sw:SW1','pc:PC-A'],cab:['R1 G0/0/0 ~ DSW1 G1/0/24','R1 G0/0/1 ~ DSW2 G1/0/24','DSW1 G1/0/11 ~ SW1 G1/0/23','DSW2 G1/0/12 ~ SW1 G1/0/24','SW1 G1/0/1 ~ PC-A'],rng:['SW1 G1/0/1-11 50 starv,bpdu','SW1 G1/0/12-22 50 starv,bpdu'],set:(st,D)=>{ D('R1').cfg.dhcpServer=true; }}); E.applyTable(st,T1); st.question=txt(5);
w=E.run(st).warns.filter(x=>QW.test(x.m)); rep('B3 S3-Q1 range split in two, both ticked, still warns',w.length>0,w.length+' warnings');
const qx='Configure R1 as the DHCP server for VLAN 20. The addresses 192.168.20.1 to 192.168.20.50 are kept for fixed hosts and must not be handed out.';
st=mk({dev:['router:R1','l3sw:DSW1','l2sw:SW1','pc:PC-A'],cab:['R1 G0/0/1 ~ DSW1 G1/0/24','DSW1 G1/0/1 ~ SW1 G1/0/24','SW1 G1/0/1 ~ PC-A'],rng:['SW1 G1/0/1-23 20'],set:(st,D)=>{ D('R1').cfg.dhcpServer=true; }}); E.applyTable(st,'R1 G0/0/1 10.0.0.1 /30\nPC-A NIC DHCP /24 192.168.20.254'); st.vlans['20'].excl='192.168.20.1 - 192.168.20.50'; st.question=qx;
w=E.run(st).warns.filter(x=>QW.test(x.m)); rep('B4 keep-out typed with spaces warns',w.length>0);
const qy='R1 is the DHCP server for the LAN on G0/0/1. The addresses 10.9.9.1 to 10.9.9.20 are reserved for servers and must not be handed out.';
st=mk({dev:['router:R1','pc:PC-A'],cab:['R1 G0/0/1 ~ PC-A'],set:(st,D)=>{ D('R1').cfg.dhcpServer=true; }}); E.applyTable(st,'R1 G0/0/1 10.9.9.254 /24\nPC-A NIC DHCP /24 10.9.9.254'); E.detect(st,qy); st.question=qy;
w=E.run(st).warns.filter(x=>QW.test(x.m)); rep('B5 exclPending warns forever after Detect',w.length>0);
st=mk({dev:['router:R1','l2sw:SW1','l2sw:SW2','pc:PC-A'],cab:['R1 G0/0/1 ~ SW1 G1/0/24','SW1 G1/0/23 ~ SW2 G1/0/24','SW1 G1/0/1 ~ PC-A'],rng:['SW1 G1/0/1-20 10']}); st.question='In addition, configure security on SW2 to defend against internal attackers from conducting: MAC flooding attack.';
w=E.run(st).warns.filter(x=>QW.test(x.m)); rep('B6 missed: attack on a switch with no range',w.length===0);
// pullCheck
st=E.preset('A1'); const d1=E.devByName(st,'DSW1').id, d2=E.devByName(st,'DSW2').id; st.cables=st.cables.filter(c=>!((c.a.dev===d1&&c.b.dev===d2)||(c.a.dev===d2&&c.b.dev===d1)));
rep('C1 missed: route via HSRP VIP, active switch has one downlink',!E.run(st).warns.some(x=>/pull|one cable|black/i.test(x.m)));
const py2=rowsOf('pynew_py2'); rep('C2 PY2 past paper gets two near-identical pull warnings',E.run(py2).warns.filter(x=>PW.test(x.m)).length>1);
console.log(res.join('\n'));
