// Album: dữ liệu hoạt ảnh và thông số, vẽ album
// ===== ALBUM: hoạt ảnh + thông số của hộ vệ, cầu thủ, zombie (kèm hiệu ứng bóng và hào quang) =====
// Mỗi mục có: danh sách hoạt ảnh để xem trực tiếp, hiệu ứng bóng (fx) nếu có, hào quang (aura) nếu có, và các dòng thông số lấy thẳng từ bảng PL / ZT / ISAGI / LV nên luôn khớp với game.
let albTab=0,albSel=0,albAn=0,albT=0;
const ALB_TABS=['Hộ vệ','Cầu thủ','Zombie'];
const vn=v=>String(Math.round(v*100)/100).replace('.',',');
const pa=(n,im,row,c0,cnt,st)=>({n,im,row,c0,cnt,st});   // st = số frame game cho mỗi khung hình (chỉ dùng để chạy hoạt ảnh)
function plE(k,acts,lines,x){const d=PL[k],r=ORDER.indexOf(k),st=k==='bomb'?10:12;
  return Object.assign({name:d.n+' (áo số '+d.num+')',anims:[pa('Đứng yên','pl',r,0,4,st)].concat(acts),
    stats:['Giá '+d.cost+' bóng vàng · hồi chiêu '+vn(d.cd/60)+' giây','Máu '+d.hp+' · mở khóa: '+LN[d.unlock]].concat(lines)},x||{});}
function zE(t,name,row,nf,lines,zsc){const d=ZT[t],idx={n:0,cone:1,bucket:2,boss:3}[t],at=LV.map((L,i)=>(L.c[idx]||0)>0?LS[i]:null).filter(Boolean).join(', ');
  return{name,zsc,anims:[pa('Đi','zb',row,0,nf,6),pa('Cắn','zb',row,0,nf,4),pa('Bị làm chậm','zb',row+3,0,nf,6)],
    stats:['Máu '+d.hp+' · tốc độ '+vn(d.sp)+' px/frame (≈'+Math.round(d.sp*60)+' px/giây)',
      t==='boss'?'Cắn: 20% máu tối đa (15% với Maldini) mỗi 0,8 giây':'Cắn: 20 sát thương mỗi 0,8 giây',
      'Xuất hiện ở: '+(at||'—')].concat(lines,['Vô tận: máu và tốc độ tăng dần theo đợt'])};}
let ALBC=null;function albData(){return ALBC||(ALBC=albBuild())}   // dựng khi mở Album lần đầu (cần ZF và ảnh đã khai báo)
function albBuild(){return [
  [{name:'Captain Tsubasa (hộ vệ)',anims:[pa('Đứng canh','mw',0,0,4,12),pa('Lao ra dọc hàng','mw',0,4,4,5)],
    stats:['Mỗi hàng 1 hộ vệ, đứng ở vạch trắng bên trái','Kích hoạt khi zombie chạm mép trái hàng đó','Lao dọc hàng 9 px/frame rồi biến mất','Zombie thường, nón, xô chạm vào: hạ ngay','Boss: chỉ bị trừ 150 máu (mỗi boss 1 lần)','Mất hộ vệ mà zombie vào mép trái = thua','Không đặt được cầu thủ vào ô có hộ vệ']}],
  [plE('mid',[pa('Tạo bóng vàng','pl',0,4,4,12)],['Cứ 8 giây tạo 1 bóng vàng (+25)','Bóng rơi từ trên xuống, chạm để nhặt','Không tấn công'],{fx:[{n:'Bóng vàng',k:'gold'}]}),
   plE('str',[pa('Sút bóng','pl',1,4,4,3.5)],['Bắn bóng 2 sát thương mỗi 1,2 giây','Chỉ bắn khi hàng có zombie phía trước','Bóng bay 6 px/frame'],{fx:[{n:'Bóng sút',k:'ball'}]}),
   plE('gk',[],['Tường chắn, không tấn công','Máu gấp hơn 5 lần cầu thủ thường']),
   plE('def',[pa('Sút bóng băng','pl',3,4,4,3.5)],['Bắn bóng băng 2 sát thương','Zombie trúng bị chậm 50% trong 4 giây','Nhịp bắn 1,2 giây'],{fx:[{n:'Bóng băng',k:'ice'}]}),
   plE('bomb',[pa('Nạp lửa rồi phát nổ','pl',4,4,4,12)],['Tự nổ sau '+vn((BOMB_IDLE+BOMB_ACT)/60)+' giây','Nổ: 65 sát thương, bán kính 150 px','Dùng 1 lần, biến mất sau khi nổ'],{fx:[{n:'Phát nổ',k:'bomb'}]}),
   plE('cap',[pa('Sút xuyên hàng','pl',5,4,4,3.5)],['Mỗi 4,5 giây sút 1 quả xuyên cả hàng','4 sát thương cho mỗi zombie bị xuyên','Hào quang: cầu thủ ở 4 ô kề bắn nhanh hơn ≈29%'],{fx:[{n:'Bóng xuyên hàng',k:'pierce'}],aura:true}),
   {name:'Isagi Yoichi (áo số 11)',anims:[pa('Đứng yên','is',0,0,4,12),pa('Chạy ngang','is',0,4,8,5),pa('Chạy chéo xuống','is',0,12,8,5),pa('Sút thường','is',0,20,5,4),pa('Direct Shot','is',0,25,6,4),
      pa('Kích hoạt Flow','is',0,31,6,6),pa('Chạy trong Flow','is',0,37,8,4),pa('Sút trong Flow','is',0,45,6,4),pa('Bị thương','is',0,51,3,6),pa('Chết','is',0,54,6,6)],
    fx:[{n:'Thường',k:'ib',row:0},{n:'Direct Shot',k:'ib',row:1},{n:'Flow thường',k:'ib',row:2},{n:'Flow Direct Shot',k:'ib',row:3}],
    stats:['Giá '+PL.isa.cost+' bóng vàng · hồi chiêu '+vn(PL.isa.cd/60)+' giây','Máu '+ISAGI.maxHp+' · tốc độ '+vn(ISAGI.speed)+' px/frame · mở khóa: '+LN[PL.isa.unlock],
      'Tự chạy, chọn mục tiêu, không lùi về sau','Không vào ô cầu thủ; hết zombie về ô gốc','Tầm nhìn ±'+ISAGI.detectC+' ô ngang, ±'+ISAGI.detectR+' ô dọc',
      'Đòn thường '+ISAGI.dmg+' ST/'+vn(ISAGI.gap/60)+'s · Direct Shot '+ISAGI.dsDmg+' ST xuyên','Hồi Direct Shot '+vn(ISAGI.dsCd/60)+'s · tầm '+ISAGI.dsRange+' px',
      'Năng lượng +5/+15/+10/+25 (đòn/DS/hạ/boss)','Flow '+(ISAGI.flowT/60)+'s: chạy '+vn(ISAGI.flowSpeed)+' · ST '+ISAGI.flowDmg+'/'+ISAGI.flowDsDmg+' · nhìn toàn sân']},
   {name:'Endou Mamoru (áo số 1)',anims:[pa('Đứng chờ','en',0,0,4,12),pa('Bắt bóng','en',0,4,4,12),pa('Thần Tay','en',1,0,8,6)],
    stats:['Giá '+PL.end.cost+' bóng vàng · đặt lại sau '+vn(PL.end.cd/60)+' giây · máu '+PL.end.hp+' · mở khóa: '+LN[PL.end.unlock],
      'Thần Tay: bắt zombie trong 2 ô phía trước, đẩy lùi 2 ô','Zombie bị choáng 2,5 giây (boss chỉ đẩy lùi 1 ô)','Thần Tay hồi '+vn(END.cd/60)+' giây, bắt 1 zombie mỗi lần',
      'Hồi 4% máu mỗi 5 giây cho cầu thủ và Isagi đứng trong 2 ô phía trước, 3 hàng']}],
  [zE('n','Zombie thường',0,ZF.n,['Hộ vệ chạm vào: bị hạ ngay'],1.35),zE('cone','Zombie đội nón',1,ZF.cone,['Hộ vệ chạm vào: bị hạ ngay'],1.35),
   zE('bucket','Zombie đội xô',2,ZF.bucket,['Hộ vệ chạm vào: bị hạ ngay'],1.35),zE('boss','Boss: cầu thủ đen khổng lồ',2,ZF.boss,['Vẽ to gấp 1,8 lần','Hộ vệ chỉ trừ 150 máu mỗi boss'],.85*1.8),
   {name:'Trọng tài (quái tinh anh)',anims:[pa('Đi','tt',0,0,4,8),pa('Lao tới','tt',0,4,2,5),pa('Thổi còi','tt',0,6,1,12),pa('Tấn công','tt',1,0,3,6),pa('Bị đẩy lùi','tt',1,4,1,12),pa('Choáng','tt',1,5,1,12)],
    stats:['Máu '+ZT.ref.hp+' · tốc độ '+vn(ZT.ref.sp)+' px/frame (≈'+Math.round(ZT.ref.sp*60)+' px/giây)',
      'Thẻ vàng: gây 30 ST (90%) + giảm 30% ST cầu thủ trong 5s',
      'Thẻ đỏ: 10% đuổi ngay 1 cầu thủ đứng trước mặt',
      'Xuất hiện ở: TK, BK, CK (vô tận từ đợt 3)',
      'Cứ 10s thổi còi rồi lao nhanh 1 ô trong 1,5s (vượt qua cầu thủ)',
      'Thần Tay: đẩy lùi 2 ô, choáng 3 giây · Hộ vệ: hạ ngay']}]];}
function fitText(s,x,y,size,maxW,col,al){g.font='bold '+size+'px Arial';while(size>10&&g.measureText(s).width>maxW){size--;g.font='bold '+size+'px Arial';}text(s,x,y,size,col,al);}
function chip(x,y,w,h,label,on,fn){g.fillStyle=on?'#e9c747':'#2d4a31';rr(x,y,w,h,8);g.fill();g.strokeStyle=on?'#fff':'#5f8a63';g.lineWidth=2;g.stroke();
  fitText(label,x+w/2,y+h/2,16,w-14,on?'#222':'#e6f2e0');btns.push({x,y,w,h,fn});}
function drawAlbSprite(a,cx,feet,zsc,narrow){const i=a.c0+Math.floor(albT/a.st)%a.cnt;
  if(a.im==='pl'&&ok(SP.pl)){const sz=narrow?150:170;g.drawImage(SP.pl,i*128,a.row*128,128,128,cx-sz/2,feet-sz*.95,sz,sz);return;}
  if(a.im==='mw'&&ok(SP.mw)){const sz=160;g.drawImage(SP.mw,i*128,0,128,128,cx-sz/2,feet-sz*.95,sz,sz);return;}
  if(a.im==='zb'&&ok(SP.zb)){const zw=SP.zb.naturalWidth/8,zh=SP.zb.naturalHeight/6,sz=118*(zsc||1.35);g.drawImage(SP.zb,i*zw,a.row*zh,zw,zh,cx-sz/2,feet-sz*110/118,sz,sz);return;}
  if(a.im==='en'&&ok(SP.en)){const sz=narrow?150:170;g.drawImage(SP.en,i*128,a.row*128,128,128,cx-sz/2,feet-sz*.95,sz,sz);return;}
  if(a.im==='tt'&&ok(SP.tt)){const sz=170;g.save();g.translate(cx,feet);g.scale(-1,1);g.drawImage(SP.tt,i*128,a.row*128,128,128,-sz/2,-sz*.95,sz,sz);g.restore();return;}
  if(a.im==='is'&&ok(SP.is)){const sz=narrow?165:190;g.drawImage(SP.is,(i%8)*100,(i>>3)*100,100,100,cx-sz/2,feet-sz*.98,sz,sz);return;}
  text('Chưa tải ảnh',cx,feet-90,16,'#aaa');}
// Hào quang của Đội trưởng (giống trong game: vòng sáng nhấp nháy phía sau cầu thủ)
function drawAlbAura(cx,feet){if(!ok(SP.ef))return;const fr=4+Math.floor(albT/10)%4,sz=188;
  g.globalAlpha=.55;g.drawImage(SP.ef,fr*128,0,128,128,cx-sz/2,feet-47-sz/2,sz,sz);g.globalAlpha=1;}
function albBurst(x,y,q,col,k){if(q<=0||q>1)return;g.globalAlpha=1-q;g.fillStyle=col;for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.arc(x+Math.cos(a)*q*28*k,y+Math.sin(a)*q*28*k,3,0,7);g.fill();}g.globalAlpha=1;}
// Hiệu ứng bóng: bay từ trái sang phải rồi trúng đích (vòng lặp ~1,8 giây)
function drawAlbFx(f,x,y,w,h,t){
  const T=t%110,p=Math.min(1,T/70),cy=y+(h-18)*.5+4,x0=x+w*.2,x1=x+w*.78,bx=x0+(x1-x0)*p,k=Math.max(.65,Math.min(1,w/150)),hit=T>=70,q=hit?(T-70)/40:0;
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  if(f.k==='gold'){const ay=y+24+(h-80)*Math.min(1,T/60);goldBall(x+w/2,ay,20*k+4,t*.04);
    if(T>=60){g.globalAlpha=Math.max(0,1-(T-60)/40);text('+25',x+w/2,ay-30-(T-60)*.5,20,'#fff');g.globalAlpha=1;}}
  else if(f.k==='bomb'){const sz=(30+T*2.2)*k;if(ok(SP.ef)){g.globalAlpha=T<85?1:Math.max(0,1-(T-85)/25);g.drawImage(SP.ef,(4+Math.min(3,Math.floor(T/10)))*128,0,128,128,x+w/2-sz/2,cy-sz/2,sz,sz);g.globalAlpha=1;}
    else{g.strokeStyle='#ffb347';g.lineWidth=5;g.beginPath();g.arc(x+w/2,cy,sz/2,0,7);g.stroke();}}
  else if(f.k==='ib'){const sz=118*k;
    if(!hit){if(ok(SP.ib))g.drawImage(SP.ib,(Math.floor(t/3)%4)*128,f.row*128,128,128,bx-sz*.74,cy-sz/2,sz,sz);else{g.fillStyle='#fff';g.beginPath();g.arc(bx,cy,8,0,7);g.fill();}}
    else if(ok(SP.ib)){const z2=100*k;g.drawImage(SP.ib,(4+Math.min(3,Math.floor((T-70)/10)))*128,f.row*128,128,128,x1-z2/2,cy-z2/2,z2,z2);}}
  else if(f.k==='ball'&&ok(SP.rb)){const sz=128*RB_S*k;
    if(!hit)g.drawImage(SP.rb,(Math.floor(t/3)%4)*128,0,128,128,bx-92*RB_S*k,cy-64*RB_S*k,sz,sz);
    else{const z2=55*k;g.drawImage(SP.rb,(4+Math.min(3,Math.floor((T-70)/10)))*128,0,128,128,x1-z2/2,cy-z2/2,z2,z2);}}
  else if(!hit){
    if(f.k==='ball'){if(ok(SP.it))g.drawImage(SP.it,64,0,64,64,bx-47*k,cy-27*k,64*k,64*k);else{g.fillStyle='#fff';g.beginPath();g.arc(bx,cy,9,0,7);g.fill();}}
    else if(f.k==='ice'){g.save();g.translate(bx,cy);g.rotate(t*.15);if(ok(SP.it))g.drawImage(SP.it,128,0,64,64,-22*k,-22*k,44*k,44*k);else{g.fillStyle='#9fdcff';g.beginPath();g.arc(0,0,9,0,7);g.fill();}g.restore();}
    else if(f.k==='pierce'){if(ok(SP.ef))g.drawImage(SP.ef,(Math.floor(t/3)%4)*128,0,128,128,bx-100*k,cy-64*k,128*k,128*k);else{g.fillStyle='#ff9d2e';g.beginPath();g.arc(bx,cy,14,0,7);g.fill();}}}
  else albBurst(x1,cy,q,f.k==='ice'?'#9fdcff':f.k==='pierce'?'#ffb347':'#fff',k);
  g.restore();}
function drawAlbum(){
  const ox=(W-900)/2;
  g.fillStyle='#17301c';g.fillRect(0,0,W,H);text('ALBUM',W/2,30,34,'#ffe27a');
  ALB_TABS.forEach((t,i)=>chip(ox+20+i*75,58,70,38,t,albTab===i,()=>{albTab=i;albSel=0;albAn=0;albT=0;}));
  const list=albData()[albTab],e=list[Math.min(albSel,list.length-1)],an=e.anims[Math.min(albAn,e.anims.length-1)],fx=e.fx||[];
  list.forEach((q,i)=>chip(ox+20,108+i*44,225,38,q.name,albSel===i,()=>{albSel=i;albAn=0;albT=0;}));
  g.fillStyle='rgba(0,0,0,.35)';rr(ox+255,52,630,470,12);g.fill();
  fitText(e.name,ox+275,76,24,590,'#fff','left');
  // khung 1: nhân vật (có hào quang nếu có); khung 2: hiệu ứng bóng
  const bx=ox+270,by=96,bh=200,w1=fx.length?180:365,cx=bx+w1/2,feet=by+176;
  g.fillStyle='#10240f';rr(bx,by,w1,bh,10);g.fill();g.strokeStyle='#5f8a63';g.lineWidth=2;g.stroke();
  g.save();rr(bx,by,w1,bh,10);g.clip();
  if(e.aura)drawAlbAura(cx,feet);
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(cx,feet-2,50,10,0,0,7);g.fill();
  drawAlbSprite(an,cx,feet,e.zsc,fx.length>0);g.restore();
  if(fx.length){const fx0=ox+455;g.fillStyle='#10240f';rr(fx0,by,180,bh,10);g.fill();g.strokeStyle='#5f8a63';g.lineWidth=2;g.stroke();
    if(fx.length===1){drawAlbFx(fx[0],fx0,by,180,bh,albT);text(fx[0].n,fx0+90,by+bh-12,15,'#ffe27a');}
    else fx.forEach((f,i)=>{const cx2=fx0+(i%2)*90,cy2=by+Math.floor(i/2)*100;drawAlbFx(f,cx2,cy2,90,100,albT+i*17);fitText(f.n,cx2+45,cy2+91,12,84,'#ffe27a');});}
  e.stats.forEach((l,i)=>fitText(l,ox+270,318+i*21,15,365,'#f2f2e0','left'));
  text('Hoạt ảnh',ox+650,100,15,'#ffe27a','left');
  e.anims.forEach((a,i)=>chip(ox+650,112+i*29,225,26,a.n,albAn===i,()=>{albAn=i;albT=0;}));
  btn(20,530,130,50,'Quay lại',()=>{scene='menu'},'#cfd8c8');}

