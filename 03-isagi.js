// Isagi Yoichi: triệu hồi, di chuyển, mục tiêu, Direct Shot, Flow, vẽ
// ===== ISAGI YOICHI (hồ sơ V1.1) =====
// Hệ thống độc lập: Isagi không nằm trong mảng pl (không đứng theo ô), có tọa độ x/y riêng. Đơn vị thời gian: frame (60 = 1 giây).
// Khung trong isagi.png: idle 0-3 | chạy 4-11 | chạy chéo 12-19 | sút thường 20-24 | Direct Shot 25-30 | kích hoạt Flow 31-36 | chạy Flow 37-44 | sút Flow 45-50 | bị thương 51-53 | chết 54-59
const ISAGI={maxHp:500,speed:1.4,flowSpeed:2.2,dmg:3,flowDmg:4,gap:108,flowGap:72,dsDmg:10,flowDsDmg:15,dsCd:420,dsRange:330,dsSpeed:12,
  hitRange:300,detectC:3,detectR:3,scan:15,maxEn:100,flowT:600};
const IH={x:W-290,y:540,w:280,h:52};   // bảng năng lượng + nút Absolute Adaptation (góc dưới phải sân)
function slotW(){const n=vis().length;return n<=8?Math.min(88,Math.floor((W-430)/n)):68}   // tận dụng chiều ngang sân 11 cột để thẻ cầu thủ rộng, dễ nhìn
function zy(z){return TOP+z.row*CELL+50}
function isaRow(){return Math.max(0,Math.min(ROWS-1,Math.floor((isagi.y-TOP)/CELL)))}
const ISA_M=18;   // lề an toàn (px) giữa Isagi và ô có cầu thủ
// Khoảng cách có dấu từ điểm (x,y) tới ô cầu thủ gần nhất (âm = đang nằm trong ô cầu thủ)
function plClear(x,y){let m=9999;for(const p of pl){if(p.hp<=0)continue;const l=p.col*CELL,t=TOP+p.row*CELL;m=Math.min(m,Math.max(l-x,x-l-CELL,t-y,y-t-CELL));}return m}
// Khoảng cách chuẩn hóa tới zombie gần nhất (<1 nghĩa là đang chồng lên zombie)
function zclear(x,y){let m=9;for(const z of zs){if(z.hp<=0)continue;const b=z.type==='boss';m=Math.min(m,Math.hypot((z.x-x)/(b?65:38),(zy(z)-y)/(b?60:40)));}return m}
function spawnIsagi(r,col){
  if(isagi){sfxDeny();return say('Chỉ được một Isagi trên sân!');}
  const d=PL.isa;if(d.unlock>lv)return;
  if(cds.isa>0){sfxDeny();return say('Đang hồi chiêu!');}
  if(gold<d.cost){sfxDeny();return say('Không đủ bóng vàng!');}
  const x=col*CELL+50,y=TOP+r*CELL+50;
  if(getPl(r,col)){sfxDeny();return say('Ô này đã có cầu thủ!');}
  if(zclear(x,y)<1){sfxDeny();return say('Ô này có zombie!');}
  gold-=d.cost;cds.isa=d.cd;
  isagi={x,y,hp:ISAGI.maxHp,en:0,flow:0,fon:0,dir:1,t:0,atkT:60,dsT:0,tg:null,scanT:0,path:[],pathT:0,run:false,gc:null,home:{r,c:col},homing:false,vx:0,vy:0,atk:null,hit:0,dying:0,ycT:0};   // home: ô người chơi đặt Isagi, quay về đây khi hết zombie
  burst(x,y,'#4aa3ff',16);sfxPlant('isa');say('Isagi Yoichi xuất hiện!');}
function isaTouch(z){return isagi&&!isagi.dying&&isagi.x<z.x+10&&z.x-isagi.x<(z.type==='boss'?95:52)&&Math.abs(zy(z)-isagi.y)<42}
function isaCol(){return Math.max(0,Math.min(COLS-1,Math.floor(isagi.x/CELL)))}
// Phát hiện zombie trong vùng ±2 ô ngang và ±2 ô dọc quanh ô Isagi đang đứng (Flow: toàn sân)
function isaValid(z){return z.hp>0&&z.x<W-5&&(isagi.flow>0||(Math.abs(Math.floor(z.x/CELL)-isaCol())<=ISAGI.detectC&&Math.abs(z.row-isaRow())<=ISAGI.detectR))}
// Meta Vision: điểm ưu tiên mục tiêu
function calculateTargetScore(z){let s={n:10,cone:20,bucket:30,ref:42,boss:50}[z.type]||10;
  if(z.x<220)s+=40;   // gần vạch trái (khung thành)
  s-=Math.min(10,5*pl.filter(p=>p.row===z.row&&p.col*CELL<z.x&&['shoot','ice','cap'].includes(PL[p.k].role)).length);   // đã có cầu thủ khác bắn
  return s-Math.min(30,Math.hypot(z.x-isagi.x,zy(z)-isagi.y)/20);}
function scanIsagiTargets(){const a=isagi;let best=null,bs=-1e9;
  for(const z of zs){if(!isaValid(z))continue;const s=calculateTargetScore(z);if(s>bs){bs=s;best=z;}}
  if(a.tg&&isaValid(a.tg)&&bs<calculateTargetScore(a.tg)+15)return;   // không đổi mục tiêu nếu chưa có mối đe dọa đáng kể hơn
  if(best!==a.tg){a.tg=best;a.path=[];a.pathT=0;a.gc=null;}}
function lineClear(x0,y0,x1,y1){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/15);for(let i=1;i<=n;i++){const px=x0+(x1-x0)*i/n,py=y0+(y1-y0)*i/n;if(zclear(px,py)<1.1||plClear(px,py)<ISA_M)return false;}return true}
// Tìm đường: đi thẳng nếu thông thoáng, nếu không thì A* trên lưới 5x9 (ô có zombie bị chặn, cho đi chéo), điểm cuối là tọa độ thực
function findIsagiPath(gx,gy){const a=isagi;if(lineClear(a.x,a.y,gx,gy))return[{x:gx,y:gy}];
  const bl=new Set();for(const z of zs)if(z.hp>0&&z.x>=0&&z.x<W)bl.add(z.row*COLS+Math.min(COLS-1,Math.floor(z.x/CELL)));
  for(const p of pl)if(p.hp>0)bl.add(p.row*COLS+p.col);   // ô có cầu thủ là vật cản
  const cl=(x,y)=>[Math.max(0,Math.min(ROWS-1,Math.floor((y-TOP)/CELL))),Math.max(0,Math.min(COLS-1,Math.floor(x/CELL)))];
  const [sr,sc]=cl(a.x,a.y),[gr,gc]=cl(gx,gy),S=sr*COLS+sc,E=gr*COLS+gc;
  const hn=n=>{const dr=Math.abs(Math.floor(n/COLS)-gr),dc=Math.abs(n%COLS-gc);return Math.max(dr,dc)+.414*Math.min(dr,dc)};
  const G={[S]:0},P={},open=[S],done=new Set();let best=S;
  while(open.length){let bi=0;for(let i=1;i<open.length;i++)if(G[open[i]]+hn(open[i])<G[open[bi]]+hn(open[bi]))bi=i;
    const cur=open.splice(bi,1)[0];if(done.has(cur))continue;done.add(cur);
    if(hn(cur)<hn(best))best=cur;if(cur===E){best=cur;break;}
    const r=Math.floor(cur/COLS),c=cur%COLS;
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const nr=r+dr,nc=c+dc;if(nr<0||nr>=ROWS||nc<0||nc>=COLS)continue;
      const n=nr*COLS+nc;if(bl.has(n)||done.has(n))continue;if(dr&&dc&&(bl.has(r*COLS+nc)||bl.has(nr*COLS+c)))continue;   // không cắt góc qua zombie
      const g2=G[cur]+(dr&&dc?1.414:1);if(G[n]===undefined||g2<G[n]){G[n]=g2;P[n]=cur;open.push(n);}}}
  const path=[];for(let n=best;n!==S;n=P[n])path.unshift({x:(n%COLS)*CELL+50,y:TOP+Math.floor(n/COLS)*CELL+50});
  if(best===E){path.pop();path.push({x:gx,y:gy});}return path;}
// Mỗi bước đi: không ra ngoài sân, không đi xuyên zombie (thử đi thẳng, rồi trượt theo từng trục)
function isaStep(vx,vy){const a=isagi,o=zclear(a.x,a.y),po=plClear(a.x,a.y);
  for(const[mx,my]of[[vx,vy],[vx,0],[0,vy]]){if(!mx&&!my)continue;
    const nx=Math.max(45,Math.min(W-45,a.x+mx)),ny=Math.max(TOP+50,Math.min(TOP+450,a.y+my));
    if(nx===a.x&&ny===a.y)continue;const n=zclear(nx,ny);
    const pn=plClear(nx,ny);if((n>=1||n>o)&&(pn>=ISA_M||pn>po)){a.vx=nx-a.x;a.vy=ny-a.y;a.x=nx;a.y=ny;return;}}}
// Điểm đến luôn là TÂM MỘT Ô: ô không có cầu thủ, không có zombie, cùng hàng với mục tiêu (để Direct Shot bay thẳng) và trong tầm sút.
// Zombie ở phía trước thì không chọn ô nằm sau Isagi (không lùi); chọn ô gần nhất để di chuyển ít nhất.
function isaCellOk(z,r,c){const a=isagi,r0=isaRow(),c0=isaCol(),cx=c*CELL+50;
  if(getPl(r,c))return false;
  if(!(r===r0&&c===c0)&&zs.some(q=>q.hp>0&&q.row===r&&Math.floor(q.x/CELL)===c))return false;
  if(z.x>a.x){if(c<c0||cx>z.x-30)return false;}else if(cx<z.x+30)return false;
  return r===z.row&&Math.abs(z.x-cx)<=ISAGI.dsRange-10;}
function isaGoal(z){const a=isagi,r0=isaRow(),c0=isaCol();
  if(a.gc&&isaCellOk(z,a.gc.r,a.gc.c))return a.gc;   // giữ ô đã chọn nếu còn hợp lệ, tránh đổi ô liên tục
  let best=null,bd=1e9;
  for(let c=0;c<COLS;c++)if(isaCellOk(z,z.row,c)){const d=Math.abs(c-c0)+Math.abs(z.row-r0);if(d<bd){bd=d;best={r:z.row,c};}}
  if(!best)for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){   // không có ô cùng hàng: lấy ô trống gần nhất trong tầm đòn thường
    if(getPl(r,c)||zs.some(q=>q.hp>0&&q.row===r&&Math.floor(q.x/CELL)===c)||(z.x>a.x&&c<c0))continue;
    if(Math.hypot(c*CELL+50-z.x,TOP+r*CELL+50-zy(z))>ISAGI.hitRange)continue;
    const d=Math.abs(c-c0)+Math.abs(r-r0);if(d<bd){bd=d;best={r,c};}}
  if(!best)best={r:r0,c:c0};
  if(!a.gc||a.gc.r!==best.r||a.gc.c!==best.c)a.path=[];
  return a.gc=best;}
// Ô quay về: ô gốc do người chơi đặt; nếu ô đó đang có cầu thủ/zombie thì lấy ô trống gần ô gốc nhất
function isaHomeCell(){const a=isagi,h=a.home,r0=isaRow(),c0=isaCol();let best=null,bd=1e9;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){if(getPl(r,c))continue;
    if(!(r===r0&&c===c0)&&zs.some(q=>q.hp>0&&q.row===r&&Math.floor(q.x/CELL)===c))continue;
    const d=Math.abs(r-h.r)+Math.abs(c-h.c);if(d<bd){bd=d;best={r,c};}}
  return best||{r:r0,c:c0};}
function moveIsagi(){const a=isagi,z=a.tg;a.vx=a.vy=0;let gl;
  if(z&&isaValid(z)){gl=isaGoal(z);a.homing=false;}
  else{a.tg=null;a.gc=null;if(!a.homing){a.homing=true;a.path=[];}gl=isaHomeCell();}   // hết zombie trong tầm: quay về ô gốc rồi đứng yên
  const gx=gl.c*CELL+50,gy=TOP+gl.r*CELL+50,d=Math.hypot(gx-a.x,gy-a.y);
  if(d<=3){if(a.run&&a.homing)a.dir=1;a.run=false;a.x=gx;a.y=gy;}else a.run=true;   // đến nơi thì đứng chính giữa ô
  if(!a.run)return;
  if(--a.pathT<=0||!a.path.length){a.pathT=15;a.path=findIsagiPath(gx,gy);}
  let w=a.path[0];while(w&&Math.hypot(w.x-a.x,w.y-a.y)<2){a.path.shift();w=a.path[0];}
  if(!w)return;const dx=w.x-a.x,dy=w.y-a.y,l=Math.hypot(dx,dy),st=Math.min(a.flow>0?ISAGI.flowSpeed:ISAGI.speed,l);
  isaStep(dx/l*st,dy/l*st);if(Math.abs(a.vx)>.2&&!a.atk)a.dir=a.vx>0?1:-1;}   // đang sút thì giữ hướng nhìn zombie, không bị hướng chạy xoay đi
function addIsagiEnergy(n){const a=isagi;if(!a||a.dying||a.flow>0)return;const was=a.en;a.en=Math.min(ISAGI.maxEn,a.en+n);if(was<ISAGI.maxEn&&a.en>=ISAGI.maxEn)sfxReady();}
function isaHurt(z,d){const was=z.hp>0;z.hp-=d;z.hit=6;burst(z.x,zy(z),isagi&&isagi.flow>0?'#7fd0ff':'#fff',5);sfxHit(false);
  if(was&&z.hp<=0)addIsagiEnergy(z.type==='boss'?25:10);}
function isagiNormalAttack(z){const a=isagi,fl=a.flow>0,m=a.ycT>0?.7:1;a.dir=Math.sign(z.x-a.x)||a.dir;a.atkT=fl?ISAGI.flowGap:ISAGI.gap;a.atk={type:'kick',t:0,len:20};
  isaFx.push({x0:a.x+a.dir*24,y0:a.y+26,x1:z.x,y1:zy(z),t:0,l:8,fl},{k:'i',x:z.x,y:zy(z),t:-8,l:16,row:fl?2:0,sc:.7});isaHurt(z,(fl?ISAGI.flowDmg:ISAGI.dmg)*m);addIsagiEnergy(5);sfxKick(fl);}
function isagiDirectShot(z){const a=isagi,fl=a.flow>0,m=a.ycT>0?.7:1;a.dir=Math.sign(z.x-a.x)||a.dir;a.dsT=ISAGI.dsCd;a.atk={type:'ds',t:0,len:24};
  isaShots.push({x:a.x+a.dir*30,y:a.y,dir:a.dir,l:ISAGI.dsRange,hit:new Set(),got:false,fl,dmg:(fl?ISAGI.flowDsDmg:ISAGI.dsDmg)*m,t:0});sfxPierce();}
function activateAbsoluteAdaptation(){const a=isagi;if(!a||a.dying)return;
  if(a.flow>0)return say('Đang trong Flow!');
  if(a.en<ISAGI.maxEn){sfxDeny();return say('Chưa đủ năng lượng!');}
  a.en=0;a.flow=ISAGI.flowT;a.fon=36;a.scanT=0;sfxFlow();say('ABSOLUTE ADAPTATION!');burst(a.x,a.y,'#4aa3ff',24);}
function sfxFlow(){tone(220,.5,'sawtooth',.08,880);tone(660,.4,'triangle',.06,660);noise(.5,.1,'bandpass',300,3000);}
function damageIsagi(n){const a=isagi;if(!a||a.dying)return;a.hp-=n;a.hit=18;
  if(a.hp<=0){a.hp=0;a.dying=56;a.atk=null;sfxPlantDie();}}   // hồi chiêu triệu hồi (cds.isa) vẫn chạy tiếp
function updateIsagi(){
  for(let i=isaShots.length-1;i>=0;i--){const s=isaShots[i];s.t++;s.x+=s.dir*ISAGI.dsSpeed;s.l-=ISAGI.dsSpeed;
    for(const z of zs)if(z.hp>0&&!s.hit.has(z)&&Math.abs(z.x-s.x)<(z.type==='boss'?60:32)&&Math.abs(zy(z)-s.y)<40){
      s.hit.add(z);isaHurt(z,s.dmg);isaFx.push({k:'i',x:z.x,y:zy(z),t:0,l:16,row:s.fl?3:1,sc:1.1});if(!s.got){s.got=true;addIsagiEnergy(15);}}   // +15 năng lượng cho cả cú sút, không cộng theo từng zombie
    if(s.l<=0||s.x<-40||s.x>W+40)isaShots.splice(i,1);}
  for(let i=isaFx.length-1;i>=0;i--)if(++isaFx[i].t>=isaFx[i].l)isaFx.splice(i,1);
  const a=isagi;if(!a)return;
  if(a.dying){if(--a.dying<=0)isagi=null;return;}
  a.t++;if(a.hit>0)a.hit--;if(a.fon>0)a.fon--;if(a.dsT>0)a.dsT--;if(a.atkT>0)a.atkT--;if(a.ycT>0)a.ycT--;if(a.atk&&++a.atk.t>=a.atk.len)a.atk=null;
  if(a.flow>0&&--a.flow===0)say('Hết Flow');
  if(--a.scanT<=0){a.scanT=ISAGI.scan;scanIsagiTargets();}
  moveIsagi();
  if(!a.atk&&Math.abs(a.vx)<=.2&&a.tg&&a.tg.hp>0&&a.tg.x!==a.x)a.dir=a.tg.x>a.x?1:-1;   // đứng yên thì quay về phía mục tiêu
  if(a.atk)return;
  const z=a.tg;
  if(z&&isaValid(z)&&a.dsT<=0&&Math.abs(zy(z)-a.y)<=26&&Math.abs(z.x-a.x)<=ISAGI.dsRange&&Math.abs(z.x-a.x)>20)return isagiDirectShot(z);
  if(a.atkT>0)return;
  let t=null,bd=ISAGI.hitRange;   // đòn thường: ưu tiên mục tiêu hiện tại nếu trong tầm, nếu không thì zombie gần nhất trong tầm
  if(z&&z.hp>0&&z.x<W&&Math.hypot(z.x-a.x,zy(z)-a.y)<=ISAGI.hitRange)t=z;
  else for(const q of zs){const d=Math.hypot(q.x-a.x,zy(q)-a.y);if(q.hp>0&&q.x<W&&d<=bd){bd=d;t=q;}}
  if(t)isagiNormalAttack(t);}
const ISA_SZ=122;   // = MW_SZ (cỡ chuẩn theo hộ vệ)
function drawIsagi(o){const a=isagi,ic=o&&o.icon,x=ic?o.x:a.x,y=ic?o.y:a.y,sz=ic?128*(o.s||.42):ISA_SZ,feet=y+(ic?26*(o.s||.42)/.42:44);
  let f=0;
  if(!ic){
    if(a.dying)f=54+Math.min(5,Math.floor((56-a.dying)/6));
    else if(a.hit>0)f=51+Math.min(2,Math.floor((18-a.hit)/6));
    else if(a.atk){const t=a.atk.t>>2;f=a.flow>0?45+Math.min(5,t):a.atk.type==='ds'?25+Math.min(5,t):20+Math.min(4,t);}
    else if(a.fon>0)f=31+Math.min(5,Math.floor((36-a.fon)/6));
    else if(Math.hypot(a.vx,a.vy)>.05)f=a.flow>0?37+Math.floor(a.t/4)%8:(a.vy>.4*Math.abs(a.vx)?12:4)+Math.floor(a.t/5)%8;
    else f=a.flow>0?36:Math.floor(a.t/12)%4;}
  g.save();if(!ic&&a.dying&&a.dying<20)g.globalAlpha=a.dying/20;
  if(ok(SP.is)){g.translate(x,feet);if(!ic&&a.dir<0)g.scale(-1,1);
    const sx=(f%8)*100,sy=Math.floor(f/8)*100;g.drawImage(SP.is,sx,sy,100,100,-sz/2,-sz*.98,sz,sz);
    if(!ic&&a.hit>0&&!a.dying){g.globalCompositeOperation='lighter';g.globalAlpha=.35;g.drawImage(SP.is,sx,sy,100,100,-sz/2,-sz*.98,sz,sz);}}
  else{g.fillStyle='#1f4fd8';g.beginPath();g.arc(x,y,ic?16:24,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();text('11',x,y,ic?12:16,'#fff');}
  g.restore();
  if(!ic&&!a.dying){const by=y+46;g.fillStyle='#333';g.fillRect(x-25,by,50,5);g.fillStyle=a.flow>0?'#6fd0ff':'#48d348';g.fillRect(x-25,by,50*Math.max(0,a.hp/ISAGI.maxHp),5);
    if(a.ycT>0){g.fillStyle='#ffdf3a';rr(x+14,y-46,10,14,2);g.fill();g.strokeStyle='#b8860b';g.lineWidth=1.2;g.stroke();}}}
function drawIsaFx(){
  for(const s of isaShots){g.save();g.translate(s.x,s.y+26);if(s.dir<0)g.scale(-1,1);
    if(ok(SP.ib)){const sz=150;g.drawImage(SP.ib,(Math.floor(s.t/3)%4)*128,(s.fl?3:1)*128,128,128,-sz*.74,-sz/2,sz,sz);}   // bóng ở nửa phải ô, đuôi lửa kéo về bên trái
    else if(s.fl&&ok(SP.it)){g.rotate(s.t*.4);g.drawImage(SP.it,128,0,64,64,-24,-24,48,48);}
    else if(ok(SP.ef)){g.drawImage(SP.ef,(Math.floor(s.t/3)%4)*128,0,128,128,-100,-64,128,128);}
    else{g.fillStyle=s.fl?'#7fd0ff':'#ffb347';g.beginPath();g.arc(0,0,10,0,7);g.fill();}
    g.restore();}
  for(const q of isaFx){
    if(q.k==='i'){if(q.t<0||!ok(SP.ib))continue;const sz=128*q.sc;g.drawImage(SP.ib,(4+Math.min(3,q.t>>2))*128,q.row*128,128,128,q.x-sz/2,q.y-sz/2,sz,sz);continue;}   // hiệu ứng nổ
    const k=q.t/q.l,bx=q.x0+(q.x1-q.x0)*k,by=q.y0+(q.y1-q.y0)*k;
    if(ok(SP.ib)){const sz=100;g.save();g.translate(bx,by);g.rotate(Math.atan2(q.y1-q.y0,q.x1-q.x0));
      g.drawImage(SP.ib,(Math.floor(q.t/2)%4)*128,(q.fl?2:0)*128,128,128,-sz*.74,-sz/2,sz,sz);g.restore();continue;}
    g.fillStyle=q.fl?'#9fe6ff':'#fff';g.strokeStyle=q.fl?'#2f7ad8':'#222';g.lineWidth=2;g.beginPath();g.arc(bx,by,8,0,7);g.fill();g.stroke();}
  const a=isagi;if(a&&!a.dying&&a.tg&&a.tg.hp>0&&scene==='play'){const z=a.tg;g.fillStyle='rgba(74,163,255,.9)';   // dấu Meta Vision trên mục tiêu
    g.beginPath();g.moveTo(z.x,zy(z)-(z.type==='boss'?150:84));g.lineTo(z.x-8,zy(z)-(z.type==='boss'?166:100));g.lineTo(z.x+8,zy(z)-(z.type==='boss'?166:100));g.closePath();g.fill();}}
function drawIsaHud(){const a=isagi;if(!a||a.dying)return;const full=a.en>=ISAGI.maxEn,fl=a.flow>0;
  g.fillStyle='rgba(10,20,40,.78)';rr(IH.x,IH.y,IH.w,IH.h,10);g.fill();
  g.strokeStyle=fl?'#9fe6ff':full?'#46c8ff':'rgba(159,208,255,.45)';g.lineWidth=2;g.stroke();
  text('ISAGI',IH.x+12,IH.y+12,12,'#9fd0ff','left');
  text(fl?'FLOW':Math.floor(a.en)+'%',IH.x+148,IH.y+12,11,fl||full?'#bff':'#9fd0ff','right');
  g.fillStyle='rgba(0,0,0,.45)';rr(IH.x+12,IH.y+21,136,12,4);g.fill();
  const enR=Math.max(0,Math.min(1,fl?a.flow/ISAGI.flowT:a.en/ISAGI.maxEn));
  if(enR>0){g.fillStyle=fl?'#9fe6ff':full?'#46c8ff':'#2f7ad8';rr(IH.x+12,IH.y+21,136*enR,12,4);g.fill();}
  if(full&&!fl&&frame%30<20){g.strokeStyle='#bff';g.lineWidth=2;rr(IH.x+11,IH.y+20,138,14,5);g.stroke();}
  text('DS',IH.x+12,IH.y+42,9,'#ffd23d','left');
  const dsR=Math.max(0,Math.min(1,1-a.dsT/ISAGI.dsCd));
  g.fillStyle='rgba(0,0,0,.45)';rr(IH.x+30,IH.y+39,118,6,3);g.fill();
  if(dsR>0){g.fillStyle=dsR>=1?'#ffe97a':'#e8b82c';rr(IH.x+30,IH.y+39,118*dsR,6,3);g.fill();}
  const bx=IH.x+158,by=IH.y+6,bw=IH.w-164,bh=IH.h-12;
  g.fillStyle=fl?'#3a6ea8':full?'#2aaee8':'#455061';rr(bx,by,bw,bh,8);g.fill();
  g.strokeStyle=full||fl?'#fff':'rgba(255,255,255,.45)';g.lineWidth=2;g.stroke();
  text(fl?'FLOW '+Math.ceil(a.flow/60)+'s':'FLOW',bx+bw/2,by+bh/2,16,full||fl?'#fff':'#bbc6d4');}

