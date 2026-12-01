const {E,mk}=require('./h.js');
const Q1=`Set up the network topology as shown in Figure Q1 where router R1 is to function as DHCP server, DSW1 and DSW2 are distribution switches with redundancy so that if DSW1 or DSW2 is down, or any one cable between a distribution switch and SW1 is disconnected, PCs in VLAN 30 and VLAN 40 are still able to obtain IP addresses and communicate in the network. With reference to the addressing table in Table Q1, configure R1, DSW1, DSW2, SW1 and SW2 where necessary so that PC-A when connected to SW1 on any port G1/0/1-10 will obtain suitable IP addresses for VLAN 30, and when connected on any port G1/0/12-22 will obtain suitable IP addresses for VLAN 40 from the DHCP server running at router R1. In addition, configure security on SW1 to defend against internal attackers from conducting: DHCP starvation attack on VLAN 30 only ARP poisoning attack on VLAN 40 only A port shut down by an attack must recover automatically after 60 seconds.`;
const T1=`R1 G0/0/1 172.16.30.1 /28 - -
PC-A G1/0/1-10 DHCP /24 10.30.30.254 8.8.8.8
G1/0/12-22 DHCP /25 10.40.40.126 8.8.8.8`;
const Q2=`Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the given addressing table in Table Q2 so that the Web server is able to access the Internet and external users are able to visit the Web server. Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to the ISP for your network rack. Similarly, refer to Appendix A for the public IP address block allocated for your network rack. Configure R2 to use NAT pool overload with the first four usable addresses of the public IP address block, and static NAT so that the Web server is reached from the Internet at the last usable address of the block. Configure NTP so that R2 is synchronising its clock with a suitable Internet time source and FW1 is synchronising its clock with R2 using authentication key NTP2217. In addition, configure security on FW1 to defend against external attackers from conducting: Slowloris attacks on the Web server Ping sweeping and port scanning attacks Configure security on R2 to defend against anyone within the network from conducting: IP address spoofing out to the Internet`;
const T2=`R2 G0/0/0 Refer Appendix A
R2 G0/0/1 Suitable IP
FW1 E1/1 192.168.80.2/30
FW1 E1/2 Suitable IP
PC-C - 192.168.90.10/27`;
const Q3=`Connect the networks in Question 1 and Question 2 by connecting SW2 G1/0/3 to FW1 E1/3, as shown in Figure Q3, so that PC-A and PC-B in Question 1 are able to access the Internet. FW1 E1/3 takes a suitable IP address in the subnet of R1 G0/0/1. Do not remove any configuration done in Question 1 and Question 2. In addition, configure R1 so that any login at its console port is authenticated by the TACACS+ server running at the Web server using the shared key TAC2217. If the TACACS+ server cannot be reached, the local user must still be able to log in. No authorization or accounting is required.`;
const st=mk({dev:['router:R1','l2sw:SW2','l3sw:DSW1','l3sw:DSW2','l2sw:SW1','pc:PC-A','pc:PC-B','fw:FW1','router:R2','isp:ISP','server:PC-C'],
  cab:['R1 G0/0/1 ~ SW2 G1/0/24','SW2 G1/0/1 ~ DSW1 G1/0/1','SW2 G1/0/2 ~ DSW2 G1/0/1','DSW1 G1/0/24 ~ DSW2 G1/0/24','DSW1 G1/0/11 ~ SW1 G1/0/23','DSW2 G1/0/11 ~ SW1 G1/0/24','SW1 G1/0/1 ~ PC-A','SW1 G1/0/12 ~ PC-B',
       'FW1 E1/1 ~ R2 G0/0/1','R2 G0/0/0 ~ ISP','FW1 E1/2 ~ PC-C'],
  rng:['SW1 G1/0/1-10 30','SW1 G1/0/12-22 40'], set:(st)=>{ st.rack.row=1; st.rack.col='D'; st.rack.isp='1'; }});
const log=[]; const det=q=>{ st.question=q; const r=E.detect(st,q); log.push('DETECT: '+r.acts.map(a=>a.label).join(' | ')+' || hints: '+r.hints.join(' | ')); };
const tab=t=>E.applyTable(st,t).forEach(x=>log.push((x.ok?'  ok ':'  BAD ')+x.msg));
det(Q1); tab(T1); det(Q2); tab(T2); E.devByName(st,'PC-C').cfg.roles.web=true; /* hand tick, as the Checks warning says */
const D=n=>E.devByName(st,n);
// NTP by hand (Topic 3)
const n2=D('R2').cfg.t3.ntp; n2.mode='client'; n2.server='216.239.35.0'; n2.auth=true; const n1=D('FW1').cfg.t3.ntp; n1.mode='client'; n1.auth=true; st.secrets.ntpKey=st.secrets.ntpKey==='NTPKEY'?'NTP2217':st.secrets.ntpKey;
let R=E.run(st); console.log(log.join('\n')); console.log('secrets.ntpKey=',st.secrets.ntpKey,' poolUse=',st.rack.poolUse);
R.warns.forEach(w=>console.log('WARN ['+w.dev+'] '+w.m.slice(0,170)));
R.configs.forEach(k=>{ console.log('! ===== '+k.name); console.log(k.lines.filter(l=>!/^(enable|configure terminal|end)$/.test(l)).join('\n')); });
st.baseline=E.snapshot(st);
E.addCable(st,D('SW2').id,'GigabitEthernet1/0/3',D('FW1').id,'Ethernet1/3'); log.length=0; det(Q3); tab('FW1 E1/3 Suitable IP Suitable Mask'); D('PC-C').cfg.roles.tacacs=true; st.secrets.tacKey='TAC2217'; /* hand: role + key */ console.log('\n######## Q3'); console.log(log.join('\n'));
console.log('roles web=',D('PC-C').cfg.roles.web,' tacacs=',D('PC-C').cfg.roles.tacacs,' R1 aaa=',JSON.stringify(D('R1').cfg.t3.aaa),' tacKey=',st.secrets.tacKey);
R=E.run(st); R.warns.forEach(w=>console.log('WARN ['+w.dev+'] '+w.m.slice(0,170)));
R.configs.forEach(k=>{ if(k.inc&&k.inc.length){ console.log('! ===== '+k.name+' (new)'); console.log(k.inc.filter(l=>!/^(enable|configure terminal|end)$/.test(l)).join('\n')); } });
