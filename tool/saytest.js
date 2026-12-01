const {E,mk,rep}=require('./h.js');
function pr(tag,st){ const R=E.run(st); console.log('######## '+tag+' ('+R.demo.say.length+' rows)'); R.demo.say.forEach(x=>console.log('['+x.t+'] '+x.d+': '+x.s)); }
const T1=`R1 G0/0/0 10.50.1.1 /29
R1 G0/0/1 10.50.2.1 /29
PC-A NIC DHCP /26 192.168.50.65 8.8.8.8`;
let st=mk({dev:['router:R1','l3sw:DSW1','l3sw:DSW2','l2sw:SW1','pc:PC-A'],cab:['R1 G0/0/0 ~ DSW1 G1/0/24','R1 G0/0/1 ~ DSW2 G1/0/24','DSW1 G1/0/11 ~ SW1 G1/0/23','DSW2 G1/0/12 ~ SW1 G1/0/24','SW1 G1/0/1 ~ PC-A'],rng:['SW1 G1/0/1-22 50 starv,bpdu'],set:(st,D)=>{ D('R1').cfg.dhcpServer=true; }});
E.applyTable(st,T1); pr('S3-Q1',st);
const T2=`R2 G0/0/0 Refer Appendix A
R2 G0/0/1 Suitable IP
FW1 E1/1 192.168.90.2/30
FW1 E1/2 Suitable IP
FW1 E1/3 Suitable IP
PC-B - 172.16.20.10/28
PC-C - 172.16.30.100/24`;
st=mk({dev:['fw:FW1','router:R2','isp:ISP','pc:PC-B','pc:PC-C'],cab:['FW1 E1/1 ~ R2 G0/0/1','R2 G0/0/0 ~ ISP','FW1 E1/2 ~ PC-B','FW1 E1/3 ~ PC-C'],set:(st,D)=>{ D('PC-B').cfg.roles.web=true; D('FW1').cfg.slow=true; st.secrets.ntpKey='NETSEC2217'; const n=D('R2').cfg.t3.ntp; n.mode='client'; n.server='216.239.35.0'; n.auth=true; const f=D('FW1').cfg.t3.ntp; f.mode='client'; f.auth=true; }});
E.applyTable(st,T2); pr('S3-Q2',st);
['A1','A2','B'].forEach(p=>{ try{ pr('preset '+p,E.preset(p)); }catch(e){ console.log('preset',p,'ERR',e.message); } });
