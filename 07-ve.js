// Hàm vẽ: nền, intro, cầu thủ, màn chơi, menu, thanh trên
// ===== HÀM VẼ CƠ BẢN =====
function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function text(s,x,y,size,col,al){g.font='bold '+size+'px Arial';g.fillStyle=col||'#fff';g.textAlign=al||'center';g.textBaseline='middle';g.fillText(s,x,y);}
function goldBallV(x,y,r,a){g.save();g.translate(x,y);g.rotate(a||0);g.fillStyle='#ffd23d';g.beginPath();g.arc(0,0,r,0,7);g.fill();
  g.strokeStyle='#c98a0a';g.lineWidth=2;g.stroke();g.fillStyle='#b8780a';g.beginPath();
  for(let i=0;i<5;i++){const t=i*Math.PI*2/5-Math.PI/2;g.lineTo(Math.cos(t)*r*.45,Math.sin(t)*r*.45);}g.closePath();g.fill();g.restore();}
function inRect(x,y,a,b,w,h){return x>=a&&x<=a+w&&y>=b&&y<=b+h}
function btn(x,y,w,h,label,fn,col){g.fillStyle=col||'#e9c747';rr(x,y,w,h,12);g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.stroke();
  text(label,x+w/2,y+h/2,Math.min(26,h*.4),'#222');btns.push({x,y,w,h,fn});}

function drawRedCardBtn(x,y,w,h,active){
  g.fillStyle=active?'#7a1c1c':'#5c3d22';
  rr(x,y,w,h,8);g.fill();
  g.strokeStyle=active?'#ffdf6b':'#c9a66b';
  g.lineWidth=active?3:2;g.stroke();

  g.save();
  g.translate(x+w/2,y+h/2-(active?6:0));
  g.rotate(active?-0.18:-0.1);

  g.fillStyle='rgba(0,0,0,0.35)';
  rr(-11,-15,24,34,4);g.fill();

  g.fillStyle='#e52521';
  rr(-13,-17,24,34,4);g.fill();
  g.strokeStyle='#ffffff';g.lineWidth=2;g.stroke();

  g.fillStyle='rgba(255,255,255,0.25)';
  rr(-10,-14,7,16,2);g.fill();
  g.restore();

  if(active)text('HỦY',x+w/2,y+h-10,11,'#ffdf6b');
}

// ===== VẼ INTRO (không bỏ qua được) =====
function drawIntro(){
  const p=Math.min(1,introT/INTRO_FRAMES);
  const bg=g.createLinearGradient(0,0,W,H);
  bg.addColorStop(0,'#f4f5f7');bg.addColorStop(0.55,'#e6e8ec');bg.addColorStop(1,'#d4d8df');
  g.fillStyle=bg;g.fillRect(0,0,W,H);

  const cx=W/2,cy=H/2-18;
  const logoIn=Math.min(1,Math.max(0,(introT-35)/35));
  const easeOut=1-Math.pow(1-logoIn,3);

  // Các đường kẻ & vòng cung chuyển động phía sau
  g.save();g.translate(cx,cy);
  const sweep=(introT/INTRO_FRAMES)*Math.PI*2;
  g.strokeStyle='rgba(120,128,140,.35)';g.lineWidth=3;
  g.beginPath();g.arc(0,0,155,sweep-1.1,sweep+0.25);g.stroke();

  g.strokeStyle='rgba(195,38,48,.55)';g.lineWidth=4;
  g.beginPath();g.arc(0,0,136,-sweep*0.8,-sweep*0.8+1.35);g.stroke();

  const lineLen=Math.min(1,introT/50)*460;
  g.strokeStyle='rgba(45,52,65,.22)';g.lineWidth=2;
  g.beginPath();g.moveTo(-lineLen/2,lineLen*0.35);g.lineTo(lineLen/2,-lineLen*0.35);g.stroke();

  // Huy hiệu tròn trung tâm
  g.save();g.scale(0.75+0.25*easeOut,0.75+0.25*easeOut);g.globalAlpha=easeOut;
  g.fillStyle='#ffffff';g.beginPath();g.arc(0,0,98,0,Math.PI*2);g.fill();
  g.lineWidth=11;g.strokeStyle='#d6dae0';g.stroke();
  g.lineWidth=2.5;g.strokeStyle='#9ea5b0';
  g.beginPath();g.arc(0,0,84,0,Math.PI*2);g.stroke();

  // Chữ PVZ SPORT
  g.font='italic 900 44px Arial,sans-serif';
  g.fillStyle='#c81e2b';g.textAlign='center';g.textBaseline='middle';
  g.fillText('PVZ',0,-14);

  g.font='800 22px Arial,sans-serif';
  g.fillStyle='#19325b';
  g.fillText('SPORT',0,22);
  g.restore();g.restore();

  // Dòng chữ xuất hiện ở nửa sau intro
  const subIn=Math.min(1,Math.max(0,(introT-165)/35));
  if(subIn>0){
    g.save();g.globalAlpha=subIn;
    g.font='800 24px Arial,sans-serif';
    g.fillStyle='#1f2937';g.textAlign='center';g.textBaseline='middle';
    g.fillText('PVZ SPORT TO THE GAME',cx,cy+148+(1-subIn)*12);
    g.restore();
  }

  // Mờ dần vào menu ở cuối intro
  if(p>0.88){
    g.fillStyle='rgba(23,48,28,'+((p-0.88)/0.12)+')';
    g.fillRect(0,0,W,H);
  }
}

// ===== VẼ CẦU THỦ (có hoạt ảnh) =====
function drawPlayerV(k,x,y,s,p){const d=PL[k],t=p?p.t:0,an=p?p.anim:0,pop=p?p.pop:1,role=d.role;
  g.save();g.translate(x,y+Math.sin(t*.08)*2*s);g.scale(s*pop,s*pop*(1+Math.sin(t*.08)*.02));
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(0,40,20,6,0,0,7);g.fill();
  g.fillStyle='#f0c090';g.fillRect(-11,20,8,18);g.fillStyle='#222';g.fillRect(-13,34,13,6);
  g.save();g.translate(5,20);g.rotate(an>0?-Math.sin(an/14*Math.PI)*1.1:0);g.fillStyle='#f0c090';g.fillRect(-3,0,8,18);g.fillStyle='#222';g.fillRect(-3,15,13,6);g.restore();
  g.strokeStyle='#1d1d1d';g.lineWidth=2.5;g.fillStyle=d.kit;rr(-16,-10,32,34,8);g.fill();g.stroke();
  text(d.num,0,7,18,'#fff');
  g.fillStyle='#f0c090';g.beginPath();g.arc(0,-26,14,0,7);g.fill();g.stroke();
  g.fillStyle='#2a1a10';g.beginPath();g.arc(0,-28,14,Math.PI,0);g.fill();
  g.fillStyle='#222';g.fillRect(2,-27,3,5);g.fillRect(8,-27,3,5);
  if(role==='make')goldBall(22,2-(an>0?an*.6:0),9,t*.05);
  if(role==='shoot'){g.fillStyle='#fff';g.strokeStyle='#222';g.lineWidth=2;g.beginPath();g.arc(24+(an>0?(14-an)*1.5:0),34,7,0,7);g.fill();g.stroke();}
  if(role==='wall'){g.fillStyle='#f08a1c';g.beginPath();g.arc(-22,0,9,0,7);g.arc(22,0,9,0,7);g.fill();g.stroke();}
  if(role==='ice'){g.fillStyle='#bfe9ff';for(let i=0;i<4;i++){g.beginPath();g.arc(-18+i*12,38+Math.sin(t*.1+i)*3,3,0,7);g.fill();}}
  if(role==='bomb'){g.fillStyle='#ff7a2a';g.beginPath();g.arc(22,-4,6+Math.sin(t*.3)*2,0,7);g.fill();}
  if(p&&p.hit>0){g.fillStyle='rgba(255,255,255,.5)';rr(-16,-10,32,34,8);g.fill();}
  g.restore();}

function drawZV(z){const x=z.x,y=TOP+z.row*CELL+50,w=Math.sin(z.ph+frame*.12);
  g.save();g.translate(x,y-Math.abs(w)*3);g.rotate(w*.07);
  g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(0,38,22,6,0,0,7);g.fill();
  g.font='52px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#000';g.fillText('🧟',0,0);
  if(z.type==='cone'){g.fillStyle='#f08a1c';g.beginPath();g.moveTo(-13,-20);g.lineTo(13,-20);g.lineTo(0,-50);g.closePath();g.fill();}
  if(z.type==='bucket'){g.fillStyle='#9aa4ad';rr(-15,-42,30,22,4);g.fill();}
  if(z.slow>0){g.fillStyle='rgba(120,200,255,.35)';g.beginPath();g.arc(0,0,26,0,7);g.fill();}
  if(z.hit>0){g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.arc(0,0,26,0,7);g.fill();}
  if(z.hp<z.max){g.fillStyle='#333';g.fillRect(-20,-56,40,5);g.fillStyle='#e74747';g.fillRect(-20,-56,40*Math.max(0,z.hp/z.max),5);}
  g.restore();}

// ===== VẼ MÀN CHƠI =====
function goldBall(x,y,r,a){if(!ok(SP.it))return goldBallV(x,y,r,a);const z=r*2.3;
  g.save();g.translate(x,y);g.rotate(a||0);g.drawImage(SP.it,0,0,64,64,-z/2,-z/2,z,z);g.restore();}
function drawEndou(x,y,s,p){if(!ok(SP.en))return drawPlayerV('end',x,y,s,p);
  const gh=p&&p.gh>0,row=gh?1:0;let f;
  if(gh)f=Math.min(7,Math.floor((END.gh-p.gh)/(END.gh/8)));else f=Math.floor((p?p.t:0)/12)%4;
  const sz=135*s*.74;g.save();g.translate(x,y+40*s);if(p)g.scale(p.pop,p.pop);   // .74: sprite Endou cao hơn cầu thủ khác nên thu về cùng cỡ
  g.drawImage(SP.en,f*128,row*128,128,128,-sz/2,-sz*.95,sz,sz);
  if(p&&p.hit>0){g.globalCompositeOperation='lighter';g.globalAlpha=.45;g.drawImage(SP.en,f*128,row*128,128,128,-sz/2,-sz*.95,sz,sz);}
  g.restore();}
function drawPlayer(k,x,y,s,p){if(k==='end')return drawEndou(x,y,s,p);if(!ok(SP.pl))return drawPlayerV(k,x,y,s,p);
  // spritesheet cầu thủ: mỗi khung 128x128, cột 0-3 đứng yên, cột 4-7 hành động
  const row=ORDER.indexOf(k),t=p?p.t:0,sz=135*s;let f=Math.floor(t/12)%4;
  if(p&&p.anim>0){const L=k==='mid'?MAKE_ANIM:14;f=4+Math.min(3,Math.floor((L-p.anim)/(L/4)));}
  if(p&&k==='bomb')f=t<BOMB_IDLE?Math.floor(t/10)%4:4+Math.min(3,Math.floor((t-BOMB_IDLE)/(BOMB_ACT/4)));
  g.save();g.translate(x,y+40*s);if(p)g.scale(p.pop,p.pop);
  g.drawImage(SP.pl,f*128,row*128,128,128,-sz/2,-sz*.95,sz,sz);
  if(p&&p.hit>0){g.globalCompositeOperation='lighter';g.globalAlpha=.45;g.drawImage(SP.pl,f*128,row*128,128,128,-sz/2,-sz*.95,sz,sz);}
  g.restore();}
function drawRef(z){const y=TOP+z.row*CELL+92,sz=MW_SZ;
  if(!ok(SP.tt)){return drawZV(z);}
  let row=0,f=Math.floor((frame+z.ph*10)/8)%4;
  if(z.kbT>0){row=1;f=4;}
  else if(z.stun>0){row=1;f=5;}
  else if(z.whistleT>0){row=0;f=6;}
  else if(z.chargeT>0){row=0;f=4+Math.floor(frame/5)%2;}
  else if(z.eat){row=1;f=Math.floor((frame+z.ph*10)/6)%3;}
  const sh=z.eat?Math.sin(frame*.9)*2:0;
  g.save();g.translate(z.x+sh,y);g.scale(-1,1);
  g.drawImage(SP.tt,f*128,row*128,128,128,-sz/2,-sz*.95,sz,sz);
  if(z.slow>0){g.globalAlpha=.35;g.fillStyle='#58b8f0';g.fillRect(-26,-92,52,88);g.globalAlpha=1;}
  if(z.hit>0){g.globalCompositeOperation='lighter';g.globalAlpha=.45;g.drawImage(SP.tt,f*128,row*128,128,128,-sz/2,-sz*.95,sz,sz);}
  g.globalCompositeOperation='source-over';g.globalAlpha=1;g.restore();
  if(z.hp<z.max){g.fillStyle='#333';g.fillRect(z.x-22,y-96,44,6);g.fillStyle='#e74747';g.fillRect(z.x-22,y-96,44*Math.max(0,z.hp/z.max),6);}}
const ZF={n:8,cone:8,bucket:5,boss:5};   // số khung chạy của từng loại trong zombie.png (lưới 8 cột x 6 hàng, hàng 3-5 là bản đóng băng; kích thước ô tự lấy theo ảnh)
function drawZ(z){if(z.type==='ref')return drawRef(z);if(!ok(SP.zb))return drawZV(z);
  const zw=SP.zb.naturalWidth/8,zh=SP.zb.naturalHeight/6,nf=ZF[z.type],sc=z.type==='boss'?1.8:1,row=({n:0,cone:1,bucket:2,boss:2})[z.type]+(z.slow>0?3:0);
  const f=Math.floor((frame+z.ph*10)/(z.eat?4:6))%nf,y=TOP+z.row*CELL+92,sh=z.eat?Math.sin(frame*.9)*2:0;
  g.save();g.translate(z.x+sh,y);g.drawImage(SP.zb,f*zw,row*zh,zw,zh,-59*sc,-110*sc,118*sc,118*sc);
  if(z.hit>0){g.globalCompositeOperation='lighter';g.globalAlpha=.45;g.drawImage(SP.zb,f*zw,row*zh,zw,zh,-59*sc,-110*sc,118*sc,118*sc);}
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  if(z.hp<z.max){g.fillStyle='#333';g.fillRect(-20*sc,-102*sc,40*sc,6);g.fillStyle='#e74747';g.fillRect(-20*sc,-102*sc,40*sc*Math.max(0,z.hp/z.max),6);}
  g.restore();}
// Vạch trắng đánh dấu vị trí hộ vệ cuối hàng (sáng khi còn hộ vệ, mờ khi đã dùng)
function drawDefLine(){for(let r=0;r<ROWS;r++){g.fillStyle='rgba(255,255,255,'+(mowers.some(m=>m.row===r)?.9:.3)+')';g.fillRect(70,TOP+r*CELL+6,4,CELL-12);}}
function drawBoard(){
  if(boardReady)g.drawImage(boardImg,0,TOP,W,H-TOP);
  else for(let r=0;r<ROWS;r++)for(let q=0;q<COLS;q++){g.fillStyle=(r+q)%2?'#80c454':'#8bcf5d';g.fillRect(q*CELL,TOP+r*CELL,CELL,CELL);}
  g.strokeStyle='rgba(30,80,20,.15)';g.lineWidth=1;
  for(let r=0;r<ROWS;r++)for(let q=0;q<COLS;q++)g.strokeRect(q*CELL,TOP+r*CELL,CELL,CELL);}

// Bóng lửa xanh của Tiền đạo: bay (4 khung lặp) và nổ khi trúng; ô 128 vẽ với hệ số RB_S, tâm bóng nằm tại s.x (muốn to/nhỏ hơn thì đổi RB_S)
const RB_S=.7;
function drawRonBall(s){const cy=TOP+s.row*CELL+50,f=Math.floor(s.a/.9)%4,z=128*RB_S;g.drawImage(SP.rb,f*128,(s.v||0)*128,128,128,s.x-92*RB_S,cy-64*RB_S,z,z);}
function drawRonFx(){if(!ok(SP.rb))return;for(const q of rbFx){g.drawImage(SP.rb,(4+Math.min(3,q.t>>2))*128,q.v*128,128,128,q.x-27,q.y-27,55,55);}}
// Bóng bật ngược của Endou sau Thần Tay: dùng hiệu ứng bóng xuyên hàng của Myth (hieu-ung.png), bật ra xa Endou rồi dừng dần
function drawEndBall(b){const f=Math.floor(b.t/3)%4,sz=90,cy=TOP+b.row*CELL+50;
  if(ok(SP.ef))g.drawImage(SP.ef,f*128,0,128,128,b.x-sz/2,cy-sz/2,sz,sz);
  else{g.fillStyle='#ff9d2e';g.beginPath();g.arc(b.x,cy,12,0,7);g.fill();}}
function drawPierce(s){const cy=TOP+s.row*CELL+50,f=Math.floor(s.a/3)%4;
  if(ok(SP.ef))g.drawImage(SP.ef,f*128,0,128,128,s.x-100,cy-64,128,128);
  else{g.fillStyle='#ff9d2e';g.beginPath();g.arc(s.x,cy,16,0,7);g.fill();}}
function drawAura(p){if(!ok(SP.ef))return;const f=4+Math.floor(frame/10)%4;
  g.globalAlpha=.55;g.drawImage(SP.ef,f*128,0,128,128,p.col*CELL+50-80,TOP+p.row*CELL+55-80,160,160);g.globalAlpha=1;}
function drawMower(m){const fy=TOP+m.row*CELL+92;
  if(!ok(SP.mw)){g.fillStyle='#fff';g.beginPath();g.arc(m.x,fy-30,18,0,7);g.fill();return;}
  const f=m.run?4+Math.floor(m.t/5)%4:Math.floor(m.t/12)%4,sz=MW_SZ;
  g.drawImage(SP.mw,f*128,0,128,128,m.x-sz/2,fy-sz*.95,sz,sz);}
const MW_SZ=122;     // cỡ CHUẨN trên sân (khung hộ vệ Captain Tsubasa). Mọi cầu thủ và Isagi đều vẽ bằng đúng cỡ này.
const FIELD_S=MW_SZ/135;   // cầu thủ thường: sz = 135*FIELD_S = MW_SZ   // cỡ cầu thủ trên sân (đơn vị: tỉ lệ so với ô 135px)
function drawWorld(){
  g.save();if(shake>0)g.translate((rnd()-.5)*shake*.6,(rnd()-.5)*shake*.6);
  drawBoard();drawDefLine();
  for(let r=0;r<ROWS;r++){
    for(const m of mowers)if(m.row===r&&!m.run)drawMower(m);
    for(const p of pl)if(p.row===r&&p.k==='cap')drawAura(p);
    for(const p of pl)if(p.row===r){drawPlayer(p.k,p.col*CELL+50,TOP+r*CELL+55,FIELD_S,p);
      g.fillStyle='#333';g.fillRect(p.col*CELL+25,TOP+r*CELL+92,50,5);g.fillStyle='#48d348';g.fillRect(p.col*CELL+25,TOP+r*CELL+92,50*Math.max(0,p.hp/PL[p.k].hp),5);}
    for(const z of zs)if(z.row===r)drawZ(z);for(const m of mowers)if(m.row===r&&m.run)drawMower(m);
    if(isagi&&isaRow()===r)drawIsagi();}
  drawIsaFx();
  if(removeMode){
    g.strokeStyle='rgba(229,37,33,0.9)';g.lineWidth=3;
    for(const p of pl){rr(p.col*CELL+8,TOP+p.row*CELL+8,CELL-16,CELL-16,10);g.stroke();}
  }
  for(const b of endBalls)drawEndBall(b);
  for(const s of shots){if(s.pierce){drawPierce(s);continue;}if(!s.ice&&ok(SP.rb)){drawRonBall(s);continue;}const y=TOP+s.row*CELL+50;g.save();g.translate(s.x,y);if(s.ice||!ok(SP.it))g.rotate(s.a);
    if(ok(SP.it)){if(s.ice)g.drawImage(SP.it,128,0,64,64,-22,-22,44,44);else g.drawImage(SP.it,64,0,64,64,-47,-27,64,64);}else{g.fillStyle=s.ice?'#9fdcff':'#fff';g.strokeStyle='#222';g.lineWidth=2;g.beginPath();g.arc(0,0,9,0,7);g.fill();g.stroke();}
    if(!ok(SP.it)){g.fillStyle='#222';g.beginPath();g.arc(3,2,3,0,7);g.fill();}g.restore();}
  drawRonFx();
  for(const b of balls){const pulse=Math.sin(b.t*.1)*2;g.fillStyle='rgba(255,220,50,.25)';g.beginPath();g.arc(b.x,b.y,26+pulse,0,7);g.fill();
    goldBall(b.x,b.y,20+pulse*.5,b.t*.04);}
  for(const q of parts){g.globalAlpha=Math.max(0,q.l/30);g.fillStyle=q.c;g.beginPath();g.arc(q.x,q.y,4,0,7);g.fill();}g.globalAlpha=1;
  for(const q of rings){g.globalAlpha=Math.max(0,q.l/26);g.strokeStyle='#ffb347';g.lineWidth=6;g.beginPath();g.arc(q.x,q.y,q.r,0,7);g.stroke();}g.globalAlpha=1;
  for(const q of txts){g.globalAlpha=Math.min(1,q.l/25);text(q.s,q.x,q.y,22,'#fff');}g.globalAlpha=1;
  g.restore();}

function drawBar(){
  if(ok(SP.bn))g.drawImage(SP.bn,0,0,W,TOP);else{g.fillStyle='#4a3018';g.fillRect(0,0,W,TOP);g.fillStyle='#7a4f27';g.fillRect(0,78,W,16);g.fillStyle='#5b3a1c';g.fillRect(0,94,W,6);}
  const sw=slotW(),bw=sw-4,mx=bw/2;
  vis().forEach((k,i)=>{const x=10+i*sw,d=PL[k],on=!removeMode&&sel===k;
    g.fillStyle=on?'#ffe27a':'#d9cfa8';rr(x,6,bw,88,8);g.fill();g.strokeStyle=on?'#fff':'#7a6a3a';g.lineWidth=3;g.stroke();
    const ic=sw<70?.36:.42;   // cầu thủ trên thanh: thu nhỏ theo độ rộng ô để không tràn khỏi thẻ
    if(k==='isa')drawIsagi({x:x+mx,y:42,s:ic,icon:true});else drawPlayer(k,x+mx,42,ic,null);
    goldBall(x+mx-19,82,7);text(d.cost,x+mx-6,82,15,'#222','left');
    if(gold<d.cost){g.fillStyle='rgba(0,0,0,.3)';rr(x,6,bw,88,8);g.fill();}
    if(cds[k]>0){g.fillStyle='rgba(0,0,0,.55)';g.fillRect(x+2,8,bw-4,84*cds[k]/d.cd);text(Math.ceil(cds[k]/60)+'s',x+mx,50,sw<70?15:18);}});
  goldBall(542,26,13);text(gold,560,26,22,'#fff','left');
  text(endless?'Đ'+wave:LS[lv],532,62,15,'#fff','left');
  g.fillStyle='#222';g.fillRect(566,56,86,12);g.fillStyle='#e74747';g.fillRect(566,56,86*Math.min(1,killed/curL().n),12);

  // 1. Nút Thẻ Đỏ - đuổi/gỡ cầu thủ
  drawRedCardBtn(660,14,54,68,removeMode);

  // 2. Nút Âm thanh
  g.fillStyle='#456b49';rr(720,14,48,68,8);g.fill();text(muted?'🔇':'🔊',744,48,20);

  // 3. Nút Chơi lại
  g.fillStyle='#456b49';rr(774,14,48,68,8);g.fill();text('↻',798,48,24,'#fff');

  // 4. Nút Tạm dừng / Tiếp tục
  g.fillStyle=paused?'#e8bc35':'#456b49';rr(828,14,62,68,8);g.fill();text(paused?'▶':'⏸',859,48,24,paused?'#222':'#fff');
}

function overlay(a){g.fillStyle='rgba(0,0,0,'+a+')';g.fillRect(0,0,W,H);}
function drawPlay(){
  drawWorld();drawBar();drawIsaHud();
  if(noticeT>0&&scene==='play'){g.fillStyle='rgba(0,0,0,.7)';rr(280,108,340,40,8);g.fill();text(notice,450,128,18);}
  if(paused&&scene==='play'){
    overlay(.65);
    text('TẠM DỪNG',450,185,46,'#fff');
    btn(300,240,300,62,'Tiếp tục',()=>{paused=false;},'#79c850');
    btn(300,316,300,58,endless?'Chơi lại vô tận':'Chơi lại màn này',()=>{start(lv,endless);},'#e9c747');
    btn(300,388,300,58,endless?'Về menu':'Chọn màn / Menu',()=>{if(endless)saveEndless();paused=false;scene=endless?'menu':'levels';},'#cfd8c8');
    audioBtns(458);
    if(endless)text('Tiến độ vô tận đã tự động lưu',450,524,14,'#a8e6a3');
  }
  if(scene==='win'){overlay(.7);text(lv===5?'VÔ ĐỊCH!':'CHIẾN THẮNG!',450,220,50,'#ffe27a');text('Zombie đã hạ: '+killed,450,275,24);
    if(lv<5)btn(300,320,300,70,'Tiếp: '+LN[lv+1],()=>start(lv+1));btn(300,405,300,60,'Chọn màn',()=>{scene='levels'},'#cfd8c8');}
  if(scene==='lose'){overlay(.75);text('THUA RỒI!',450,220,50,'#ff8a7a');text(endless?'Vô tận: vượt qua '+(wave-1)+' đợt · Kỷ lục '+(sv.best||0)+' đợt':'Zombie đã vào khung thành',450,275,24);
    btn(300,320,300,70,'Chơi lại',()=>start(lv,endless));btn(300,405,300,60,endless?'Về menu':'Chọn màn',()=>{scene=endless?'menu':'levels'},'#cfd8c8');}}

function drawMenu(){
  g.fillStyle='#17301c';g.fillRect(0,0,W,H);if(boardReady){g.globalAlpha=.5;g.drawImage(boardImg,0,50,W,500);g.globalAlpha=1;}
  goldBall(450,100,40,frame*.01);text('PVZ BÓNG ĐÁ',450,185,58,'#fff');text('Bảo vệ khung thành khỏi zombie!',450,232,22,'#e9e9c8');
  btn(350,268,200,64,'CHƠI',()=>{scene='levels'});
  if(sv.endlessSave){
    btn(240,342,205,64,'TIẾP TỤC Đ'+sv.endlessSave.wave,()=>loadEndless(),'#5fd38d');
    btn(455,342,205,64,'VÔ TẬN MỚI',()=>start(5,true),'#7fd0ff');
  }else{
    btn(350,342,200,64,'VÔ TẬN',()=>start(5,true),'#7fd0ff');
  }
  btn(350,416,200,64,'ALBUM',()=>{scene='album';albTab=0;albSel=0;albAn=0;albT=0;},'#d9b6ff');
  if(sv.best)text('Kỷ lục vô tận: '+sv.best+' đợt',450,500,16,'#e9e9c8');
  audioBtns(520);}
function drawLevels(){
  g.fillStyle='#17301c';g.fillRect(0,0,W,H);text('Chọn vòng đấu',450,110,44);
  const UH={1:'Mở khóa: Neymar',2:'Mở khóa: Pelé',3:'Mở khóa: Myth & Endou',4:'Mở khóa: Isagi Yoichi',5:'Boss: 3 cầu thủ đen khổng lồ'};
  for(let i=0;i<LN.length;i++){const x=70+(i%3)*260,y=190+Math.floor(i/3)*150,ok=i<sv.unlocked;
    btn(x,y,240,120,ok?LN[i]:'🔒 '+LN[i],ok?()=>start(i):null,ok?'#e9c747':'#777');
    if(UH[i])text(UH[i],x+120,y+100,14,ok?'#3a2d00':'#444');}
  btn(20,520,130,56,'Quay lại',()=>{scene='menu'},'#cfd8c8');}

function draw(){
  btns=[];g.clearRect(0,0,W,H);
  if(scene==='intro')drawIntro();
  else if(scene==='menu')drawMenu();
  else if(scene==='levels')drawLevels();
  else if(scene==='album')drawAlbum();
  else drawPlay();}

