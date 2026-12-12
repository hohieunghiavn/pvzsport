// ===== CẤU HÌNH =====
const W=900,H=600,ROWS=5,COLS=9,CELL=100,TOP=100;
const c=document.getElementById('c'),g=c.getContext('2d');
function resize(){const r=c.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2);
  c.width=Math.round(r.width*d);c.height=Math.round(r.height*d);g.setTransform(c.width/W,0,0,c.height/H,0,0);}
window.addEventListener('resize',resize);resize();

const boardImg=new Image();let boardReady=false;
boardImg.onload=()=>{boardReady=true};boardImg.src='san-bong.jpg';
// ===== SPRITESHEET (cầu thủ: hàng = loại cây, khung 128x128, cột 0-3 đứng yên, 4-7 hành động; zombie khung 100x100: cột 0-3 đi, 4-7 cắn, hàng 3-5 là bản đóng băng) =====
function ld(s){const i=new Image();i.src=s;return i}
const SP={pl:ld('cau-thu.png'),zb:ld('zombie.png'),it:ld('vat-pham.png'),bn:ld('bang-ghe.jpg'),mw:ld('ho-ve.png'),ef:ld('hieu-ung.png'),rb:ld('ronaldo-bong.png')};   // rb: bóng lửa xanh của Tiền đạo (Ronaldo): 1024x256, ô 128x128, 2 biến thể (hàng); cột 0-3 bay, cột 4-7 nổ khi trúng
SP.ib=ld('isagi-bong.png');   // bóng sút của Isagi: 1024x512, ô 128x128; hàng 0 sút thường, 1 Direct Shot, 2 sút thường Flow, 3 Direct Shot Flow; cột 0-3 bóng bay (đuôi bên trái), cột 4-7 nổ khi trúng
SP.is=ld('isagi.png');   // isagi.png: 800x800, ô 100x100, 60 khung (xem bảng frame trong khối ISAGI)
function ok(i){return i.complete&&i.naturalWidth>0}

// Cầu thủ (cây): cost = giá bóng vàng, cd = hồi chiêu (60 frame = 1 giây)
const PL={
  mid:{n:'Tiền vệ',num:10,cost:50,cd:450,hp:333,kit:'#f2c230',role:'make',unlock:0},
  str:{n:'Tiền đạo',num:7,cost:100,cd:450,hp:333,kit:'#3bb54a',role:'shoot',unlock:0},
  gk:{n:'Hậu vệ',num:3,cost:75,cd:900,hp:1710,kit:'#8a5a2b',role:'wall',unlock:0},
  def:{n:'Cầu thủ cánh',num:11,cost:150,cd:450,hp:333,kit:'#58b8f0',role:'ice',unlock:1},
  bomb:{n:'Sút xa',num:9,cost:150,cd:1500,hp:333,kit:'#e04a3a',role:'bomb',unlock:2},
  cap:{n:'Đội trưởng',num:11,cost:175,cd:900,hp:333,kit:'#c0392b',role:'cap',unlock:3},
  isa:{n:'Isagi',num:11,cost:250,cd:7200,hp:650,kit:'#1f4fd8',role:'isagi',unlock:4}   // Isagi: không nằm trong mảng pl (di chuyển tự do), xem khối ISAGI bên dưới
};
const ORDER=['mid','str','gk','def','bomb','cap','isa'];
// Tên vòng đấu (đầy đủ và viết tắt trên thanh trên)
const LN=['Vòng bảng','Vòng 1/16','Vòng 1/8','Tứ kết','Bán kết','Chung kết'], LS=['VB','1/16','1/8','TK','BK','CK'];
const ZT={n:{hp:13,sp:.34},cone:{hp:28,sp:.34},bucket:{hp:56,sp:.306},boss:{hp:165,sp:.2}};   // boss = cầu thủ đen khổng lồ (màn 6)
// Màn chơi: n = số zombie, gap = khoảng cách sinh (frame), mix = tỉ lệ thường/nón/xô
const LV=[{n:7,gap:672,mix:[1,0,0],c:[7,0,0]},{n:9,gap:676,mix:[.9,.1,0],c:[8,1,0]},{n:13,gap:518,mix:[.7,.2,.1],c:[10,2,1]},
          {n:17,gap:350,mix:[.6,.3,.1],c:[10,5,2]},{n:22,gap:389,mix:[.5,.27,.23],c:[11,6,5]},
          {n:16,gap:340,mix:[.4,.25,.2],c:[7,3,3,3]}];

// ===== LƯU TRỮ =====
function load(){try{return JSON.parse(localStorage.getItem('pvzbd')||'{}')}catch(e){return{}}}
function save(){try{localStorage.setItem('pvzbd',JSON.stringify(sv))}catch(e){}}
let sv=load();if(!(sv.unlocked>=1))sv.unlocked=1;

// ===== ÂM THANH =====
// Nhạc nền và âm thanh chiến thắng lấy từ Sound.zip.
const bgMusic=new Audio('bgm.mp3');
bgMusic.loop=true;
bgMusic.volume=0.32;
const victoryAudio=new Audio('victory.mp3');
victoryAudio.volume=0.78;
let AC=null,muted=false;
function au(){
  try{
    AC=AC||new(window.AudioContext||window.webkitAudioContext)();audioGraph();
    if(AC.state==='suspended')return AC.resume();
    return Promise.resolve();
  }catch(e){return Promise.resolve();}
}
// Cài đặt âm thanh (lưu trong sv): nhạc nền và hiệu ứng bật/tắt riêng
let musicOn=sv.mus!==false,sfxOn=sv.sfx!==false;
let gM=null,gS=null,noiseBuf=null,voices=0,lastBite=0,coinT=0,coinN=0;
function audioGraph(){if(gM||!AC)return;
  gM=AC.createGain();gM.connect(AC.destination);gS=AC.createGain();gS.gain.value=.9;gS.connect(gM);
  noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
// tone: nốt nhạc; noise: tiếng ồn qua bộ lọc. grp 'm' = nhạc nền, còn lại = hiệu ứng (tối đa 16 âm phát cùng lúc)
function tone(f,d,ty,v,sl,grp,at){if(!AC||!gM||muted||!sfxOn||voices>=16)return;
  try{const t=at||AC.currentTime,o=AC.createOscillator(),n=AC.createGain();o.type=ty||'square';o.frequency.setValueAtTime(f,t);
    if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+sl),t+d);
    n.gain.setValueAtTime(.0001,t);n.gain.linearRampToValueAtTime(v||.06,t+.004);n.gain.exponentialRampToValueAtTime(.001,t+d);
    o.connect(n);n.connect(gS);o.start(t);o.stop(t+d+.02);voices++;o.onended=()=>voices--;}catch(e){}}
function noise(d,v,ft,f0,f1,grp,at){if(!AC||!gM||muted||!sfxOn||voices>=16)return;
  try{const t=at||AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),n=AC.createGain();s.buffer=noiseBuf;f.type=ft||'lowpass';
    f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+d);
    n.gain.setValueAtTime(v,t);n.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(n);n.connect(gS);s.start(t,Math.random());s.stop(t+d+.02);
    voices++;s.onended=()=>voices--;}catch(e){}}
function snd(f,d,ty,v,sl){tone(f,d,ty,v,sl,'s')}
// ----- hiệu ứng -----
function sfxKick(ice){noise(.05,.14,'lowpass',1200,200);tone(150,.1,'sine',.2,-90);if(ice)tone(1900,.12,'triangle',.04,-700);}
function sfxHit(ice){noise(.04,.1,'bandpass',1600,600);tone(200,.05,'square',.04,-70);if(ice)tone(2500,.1,'sine',.04,-1300);}
function sfxCoin(){const n=Date.now();coinN=n-coinT<900?Math.min(coinN+1,8):0;coinT=n;const k=Math.pow(2,coinN/12);tone(880*k,.14,'sine',.09,300);tone(1320*k,.1,'sine',.03,0);}
function sfxPlant(k){noise(.07,.08,'bandpass',3200,1800);tone({mid:523,str:587,gk:392,def:698,bomb:330,cap:784}[k]||440,.12,'triangle',.08);if(k==='bomb')tone(200,1.4,'sawtooth',.04,700);}
function sfxBoom(){noise(.9,.4,'lowpass',2600,60);tone(70,.6,'sine',.4,-40);tone(180,.3,'sawtooth',.1,-120);}
function sfxZDie(b){if(b){tone(70,.7,'sawtooth',.2,-40);noise(.5,.2,'lowpass',500,60);}else{tone(140,.2,'sawtooth',.07,-90);noise(.12,.07,'lowpass',800,200);}}
function sfxPierce(){noise(.4,.12,'bandpass',500,3500);tone(300,.3,'sawtooth',.06,500);}
function sfxPierceHit(){tone(900,.05,'triangle',.05,300);noise(.03,.06,'highpass',4000,4000);}
function sfxBite(){const n=Date.now();if(n-lastBite<110)return;lastBite=n;tone(100,.06,'sawtooth',.05,-30);noise(.04,.05,'lowpass',600,300);}
function sfxVut(){tone(520,.08,'square',.05,300);}
function sfxRun(){noise(.7,.08,'bandpass',300,1200);}
function sfxWin(){
  if(muted||!sfxOn)return;
  try{victoryAudio.pause();victoryAudio.currentTime=0;victoryAudio.play().catch(()=>{});}catch(e){}
}
function sfxLose(){const t=AC?AC.currentTime:0;tone(262,.5,'sawtooth',.09,-100,'s',t);tone(196,.5,'sawtooth',.09,-80,'s',t+.4);tone(147,.9,'sawtooth',.1,-60,'s',t+.8);}
function sfxBigWave(){const t=AC?AC.currentTime:0;for(let i=0;i<3;i++){tone(85,.16,'sine',.3,-40,'s',t+i*.24);noise(.1,.12,'lowpass',900,200,'s',t+i*.24);}}
function sfxBoss(){tone(60,1.2,'sawtooth',.2,-15);noise(1.2,.12,'lowpass',400,60);}
function sfxReady(){tone(1320,.07,'sine',.035,200);}
function sfxDeny(){tone(160,.12,'square',.05,-40);}
function sfxClick(){tone(700,.04,'square',.035,-200);}
function sfxRemove(){noise(.1,.1,'bandpass',900,300);tone(300,.08,'triangle',.05,-150);}
function sfxPlantDie(){noise(.25,.14,'lowpass',1200,200);tone(180,.2,'triangle',.08,-120);}
// Nhạc nền mặc định tự tạo đã được gỡ bỏ; chỉ phát file bgm.mp3 do người dùng cung cấp.
function musicUpdate(){
  const shouldPlay=musicOn&&!muted&&!paused;
  if(shouldPlay){
    if(bgMusic.paused)bgMusic.play().catch(()=>{});
    bgMusic.volume=0.32;
  }else if(!bgMusic.paused){
    bgMusic.pause();
  }
}
function audioBtns(y){
  btn(300,y,145,48,'Nhạc: '+(musicOn?'Bật':'Tắt'),()=>{musicOn=!musicOn;sv.mus=musicOn;save();},'#cfd8c8');
  btn(455,y,145,48,'Tiếng: '+(sfxOn?'Bật':'Tắt'),()=>{sfxOn=!sfxOn;sv.sfx=sfxOn;save();},'#cfd8c8');}
function whistle(){
  snd(2850,0.14,'sine',0.08,120);
  setTimeout(()=>snd(2950,0.18,'sine',0.08,-80),90);
}

// Nhạc nền sử dụng file bgm.mp3 trong Sound.zip.
const INTRO_FRAMES=314;

// Pelé (sút xa): 40 frame đứng yên (cột 0-3) rồi 48 frame hành động (cột 4-7, quả cầu lửa lớn dần) rồi phát nổ
const BOMB_IDLE=40,BOMB_ACT=48;

// ===== TRẠNG THÁI =====
let scene='intro',introT=0,lv=0,gold=150,sel='str',removeMode=false,pl=[],zs=[],shots=[],balls=[],parts=[],txts=[],cds={},btns=[];
let frame=0,skyT=0,spawnT=0,spawned=0,killed=0,bigDone=false,paused=false,notice='',noticeT=0,shake=0;
let endless=false,wave=1,rbFx=[];   // rbFx: hiệu ứng nổ của bóng Tiền đạo
   // chế độ vô tận: wave = đợt hiện tại
let isagi=null,isaShots=[],isaFx=[];   // Isagi Yoichi (tối đa 1), đạn Direct Shot, hiệu ứng cú sút thường
const rnd=Math.random;let rings=[];
// Hộ vệ cuối hàng (thay máy cắt cỏ): mỗi hàng 1 người, zombie chạm mép trái thì lao dọc hàng hạ hết zombie rồi biến mất
let mowers=[];
let zq=[];   // hàng đợi loại zombie của màn (đúng số lượng từng loại, xáo trộn)
function makeQueue(L){const q=[];['n','cone','bucket'].forEach((t,i)=>{for(let k=0;k<L.c[i];k++)q.push(t)});
  for(let i=q.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[q[i],q[j]]=[q[j],q[i]];}
  const nb=L.c[3]||0;for(let b=0;b<nb;b++)q.splice(Math.floor(q.length*(b+1)/(nb+1)),0,'boss');   // boss rải đều trong màn
  return q.reverse();}   // spawnZ lấy từ cuối mảng
// Cầu thủ chỉ hiện trên băng ghế khi đã mở khóa theo vòng đấu hiện tại
function vis(){return ORDER.filter(k=>PL[k].unlock<=lv)}
function newMowers(){return [0,1,2,3,4].map(r=>({row:r,x:34,run:false,t:0}))}
function say(m){notice=m;noticeT=110}
function start(i,e){lv=i;endless=!!e;wave=1;scene='play';isagi=null;isaShots=[];isaFx=[];rbFx=[];gold=150;sel='str';removeMode=false;pl=[];zs=[];shots=[];balls=[];parts=[];txts=[];rings=[];mowers=newMowers();zq=makeQueue(curL());
  ORDER.forEach(k=>cds[k]=0);frame=0;skyT=0;spawnT=600;spawned=0;killed=0;bigDone=false;paused=false;shake=0;say(endless?'Vô tận - Đợt 1: sẵn sàng!':LN[i]+': sẵn sàng!');}
function win(){scene='win';removeMode=false;if(lv<5&&sv.unlocked<lv+2){sv.unlocked=lv+2;save();}sfxWin();}
function lose(){if(scene!=='play')return;scene='lose';removeMode=false;sfxLose();}

// ===== HÀNH ĐỘNG =====
function mkBall(x,y,ty){balls.push({x,y,ty,t:0,life:600,fall:true})}
function burst(x,y,col,n){for(let i=0;i<n;i++)parts.push({x,y,vx:(rnd()-.5)*6,vy:(rnd()-.5)*6-1,l:30,c:col})}
function collect(x,y){for(let i=balls.length-1;i>=0;i--){const b=balls[i];
  if(Math.hypot(x-b.x,y-b.y)<42){gold+=25;txts.push({x:b.x,y:b.y,l:50,s:'+25'});burst(b.x,b.y,'#ffd23d',8);sfxCoin();balls.splice(i,1);return true;}}return false;}
function getPl(r,col){return pl.find(p=>p.row===r&&p.col===col&&p.hp>0)}
function removeAt(r,col){
  if(r<0||r>=ROWS||col<0||col>=COLS)return;
  const idx=pl.findIndex(p=>p.row===r&&p.col===col&&p.hp>0);
  if(idx===-1){sfxDeny();return say('Ô này không có cầu thủ!');}sfxRemove();
  const p=pl[idx],px=p.col*CELL+50,py=TOP+p.row*CELL+50;
  pl.splice(idx,1);
  burst(px,py,'#e52521',14);
  txts.push({x:px,y:py-10,l:55,s:'THẺ ĐỎ!'});
  whistle();
  removeMode=false;
}
function plantAt(r,col){if(r<0||r>=ROWS||col<0||col>=COLS)return;
  if(removeMode){removeAt(r,col);return;}
  if(mowers.some(m=>m.row===r&&Math.floor(m.x/CELL)===col)){sfxDeny();return say('Hộ vệ đang đứng ở ô này!');}
  if(sel==='isa')return spawnIsagi(r,col);
  if(getPl(r,col)){sfxDeny();return say('Ô này đã có cầu thủ!');}
  const d=PL[sel];if(d.unlock>lv)return;if(cds[sel]>0){sfxDeny();return say('Đang hồi chiêu!');}if(gold<d.cost){sfxDeny();return say('Không đủ bóng vàng!');}
  gold-=d.cost;cds[sel]=d.cd;pl.push({k:sel,row:r,col,hp:d.hp,t:0,anim:0,hit:0,pop:.3,fuse:60});sfxPlant(sel);}
function boom(p){const px=p.col*CELL+50,py=TOP+p.row*CELL+50;
  zs.forEach(z=>{if(Math.hypot(z.x-px,TOP+z.row*CELL+50-py)<150)z.hp-=45});
  p.hp=0;burst(px,py,'#ff7a2a',40);burst(px,py,'#ffd23d',24);burst(px,py,'#fff',10);rings.push({x:px,y:py,r:20,l:26},{x:px,y:py,r:5,l:20});shake=22;sfxBoom();}
function spawnZ(L){const t=zq.pop()||'n',d=ZT[t],m=waveMul(),hp=Math.round(d.hp*m.hp);
  zs.push({row:Math.floor(rnd()*ROWS),x:W+20,hp:hp,max:hp,type:t,sp:d.sp*m.sp*(.9+rnd()*.25),bite:0,slow:0,hit:0,ph:rnd()*6});spawned++;if(t==='boss')sfxBoss();}


// ===== ISAGI YOICHI (hồ sơ V1.1) =====
// Hệ thống độc lập: Isagi không nằm trong mảng pl (không đứng theo ô), có tọa độ x/y riêng. Đơn vị thời gian: frame (60 = 1 giây).
// Khung trong isagi.png: idle 0-3 | chạy 4-11 | chạy chéo 12-19 | sút thường 20-24 | Direct Shot 25-30 | kích hoạt Flow 31-36 | chạy Flow 37-44 | sút Flow 45-50 | bị thương 51-53 | chết 54-59
const ISAGI={maxHp:650,speed:1.5,flowSpeed:2.4,dmg:3,flowDmg:4,gap:108,flowGap:72,dsDmg:12,flowDsDmg:18,dsCd:360,dsRange:350,dsSpeed:12,
  hitRange:220,detectC:4,detectR:4,scan:15,maxEn:100,flowT:720};
const IH={x:610,y:540,w:280,h:52};   // bảng năng lượng + nút Absolute Adaptation (góc dưới phải sân)
function slotW(){return vis().length>6?72:86}   // 7 ô cầu thủ trên thanh trên thì co hẹp lại cho vừa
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
  isagi={x,y,hp:ISAGI.maxHp,en:0,flow:0,fon:0,dir:1,t:0,atkT:60,dsT:0,tg:null,scanT:0,path:[],pathT:0,run:false,gc:null,home:{r,c:col},homing:false,vx:0,vy:0,atk:null,hit:0,dying:0};   // home: ô người chơi đặt Isagi, quay về đây khi hết zombie
  burst(x,y,'#4aa3ff',16);sfxPlant('isa');say('Isagi Yoichi xuất hiện!');}
function isaTouch(z){return isagi&&!isagi.dying&&isagi.x<z.x+10&&z.x-isagi.x<(z.type==='boss'?95:52)&&Math.abs(zy(z)-isagi.y)<42}
function isaCol(){return Math.max(0,Math.min(COLS-1,Math.floor(isagi.x/CELL)))}
// Phát hiện zombie trong vùng ±2 ô ngang và ±2 ô dọc quanh ô Isagi đang đứng (Flow: toàn sân)
function isaValid(z){return z.hp>0&&z.x<W-5&&(isagi.flow>0||(Math.abs(Math.floor(z.x/CELL)-isaCol())<=ISAGI.detectC&&Math.abs(z.row-isaRow())<=ISAGI.detectR))}
// Meta Vision: điểm ưu tiên mục tiêu
function calculateTargetScore(z){let s={n:10,cone:20,bucket:30,boss:50}[z.type]||10;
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
function isagiNormalAttack(z){const a=isagi,fl=a.flow>0;a.dir=Math.sign(z.x-a.x)||a.dir;a.atkT=fl?ISAGI.flowGap:ISAGI.gap;a.atk={type:'kick',t:0,len:20};
  isaFx.push({x0:a.x+a.dir*24,y0:a.y+26,x1:z.x,y1:zy(z),t:0,l:8,fl},{k:'i',x:z.x,y:zy(z),t:-8,l:16,row:fl?2:0,sc:.7});isaHurt(z,fl?ISAGI.flowDmg:ISAGI.dmg);addIsagiEnergy(5);sfxKick(fl);}
function isagiDirectShot(z){const a=isagi,fl=a.flow>0;a.dir=Math.sign(z.x-a.x)||a.dir;a.dsT=ISAGI.dsCd;a.atk={type:'ds',t:0,len:24};
  isaShots.push({x:a.x+a.dir*30,y:a.y,dir:a.dir,l:ISAGI.dsRange,hit:new Set(),got:false,fl,dmg:fl?ISAGI.flowDsDmg:ISAGI.dsDmg,t:0});sfxPierce();}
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
  a.t++;if(a.hit>0)a.hit--;if(a.fon>0)a.fon--;if(a.dsT>0)a.dsT--;if(a.atkT>0)a.atkT--;if(a.atk&&++a.atk.t>=a.atk.len)a.atk=null;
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
function drawIsagi(o){const a=isagi,ic=o&&o.icon,x=ic?o.x:a.x,y=ic?o.y:a.y,sz=ic?64:112,feet=y+(ic?26:44);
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
  if(!ic&&!a.dying){const by=y+46;g.fillStyle='#333';g.fillRect(x-25,by,50,5);g.fillStyle=a.flow>0?'#6fd0ff':'#48d348';g.fillRect(x-25,by,50*Math.max(0,a.hp/ISAGI.maxHp),5);}}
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
  g.fillStyle='rgba(10,20,40,.6)';rr(IH.x,IH.y,IH.w,IH.h,10);g.fill();
  text('ISAGI',IH.x+12,IH.y+13,13,'#9fd0ff','left');
  g.fillStyle='#223';g.fillRect(IH.x+12,IH.y+24,136,12);
  g.fillStyle=fl?'#9fe6ff':full?'#46c8ff':'#2f7ad8';g.fillRect(IH.x+12,IH.y+24,136*(fl?a.flow/ISAGI.flowT:a.en/ISAGI.maxEn),12);
  if(full&&!fl&&frame%30<20){g.strokeStyle='#bff';g.lineWidth=2;g.strokeRect(IH.x+11,IH.y+23,138,14);}   // đầy năng lượng: viền sáng nhấp nháy
  g.fillStyle='#223';g.fillRect(IH.x+12,IH.y+40,136,5);g.fillStyle='#ffd23d';g.fillRect(IH.x+12,IH.y+40,136*(1-a.dsT/ISAGI.dsCd),5);   // hồi chiêu Direct Shot
  const bx=IH.x+158,by=IH.y+6,bw=IH.w-164,bh=IH.h-12;
  g.fillStyle=fl?'#3a6ea8':full?'#46c8ff':'#556';rr(bx,by,bw,bh,8);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();
  text(fl?'FLOW '+Math.ceil(a.flow/60)+'s':'FLOW',bx+bw/2,by+bh/2,16,full||fl?'#fff':'#aab');}

// ===== CHẾ ĐỘ VÔ TẬN =====
// Hết một đợt thì đợt kế tiếp xuất hiện NGAY TRÊN tình hình đang chơi (cầu thủ, bóng vàng, hồi chiêu, Isagi, hộ vệ đều giữ nguyên). Đợt càng sau càng khó.
function waveCfg(w){const boss=w%5===0?Math.min(6,1+Math.floor(w/10)):0,n0=Math.min(60,5+Math.floor(w*3)),rest=n0-boss;
  const cone=Math.round(rest*Math.min(.4,.06*w)),bucket=Math.round(rest*Math.max(0,Math.min(.45,.045*w-.02))),nor=Math.max(0,rest-cone-bucket);
  return{n:nor+cone+bucket+boss,gap:Math.max(110,640-w*38),c:[nor,cone,bucket,boss]};}   // số zombie tăng, sinh dày hơn, nón/xô nhiều hơn, boss mỗi 5 đợt
function curL(){return endless?waveCfg(wave):LV[lv]}
function waveMul(){return endless?{hp:Math.min(3,1+.06*(wave-1)),sp:Math.min(1.6,1+.015*(wave-1))}:{hp:1,sp:1}}   // zombie trâu hơn và nhanh hơn theo đợt
function nextWave(){sv.best=Math.max(sv.best||0,wave);save();wave++;spawned=0;killed=0;bigDone=false;zq=makeQueue(curL());spawnT=300;say('Đợt '+wave+' sắp tới!');whistle();}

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
      t==='boss'?'Cắn: 25% máu tối đa của mục tiêu mỗi 0,8 giây':'Cắn: 20 sát thương mỗi 0,8 giây',
      'Xuất hiện ở: '+(at||'—')].concat(lines,['Vô tận: máu và tốc độ tăng dần theo đợt'])};}
let ALBC=null;function albData(){return ALBC||(ALBC=albBuild())}   // dựng khi mở Album lần đầu (cần ZF và ảnh đã khai báo)
function albBuild(){return [
  [{name:'Hộ vệ (Tsubasa)',anims:[pa('Đứng canh','mw',0,0,4,12),pa('Lao ra dọc hàng','mw',0,4,4,5)],
    stats:['Mỗi hàng 1 hộ vệ, đứng ở vạch trắng bên trái','Kích hoạt khi zombie chạm mép trái hàng đó','Lao dọc hàng 9 px/frame rồi biến mất','Zombie thường, nón, xô chạm vào: hạ ngay','Boss: chỉ bị trừ 150 máu (mỗi boss 1 lần)','Mất hộ vệ mà zombie vào mép trái = thua','Không đặt được cầu thủ vào ô có hộ vệ']}],
  [plE('mid',[pa('Tạo bóng vàng','pl',0,4,4,3.5)],['Cứ 7 giây tạo 1 bóng vàng (+25)','Bóng rơi từ trên xuống, chạm để nhặt','Không tấn công'],{fx:[{n:'Bóng vàng',k:'gold'}]}),
   plE('str',[pa('Sút bóng','pl',1,4,4,3.5)],['Bắn bóng 2 sát thương mỗi 1,2 giây','Chỉ bắn khi hàng có zombie phía trước','Bóng bay 6 px/frame'],{fx:[{n:'Bóng sút',k:'ball'}]}),
   plE('gk',[],['Tường chắn, không tấn công','Máu gấp hơn 5 lần cầu thủ thường']),
   plE('def',[pa('Sút bóng băng','pl',3,4,4,3.5)],['Bắn bóng băng 2 sát thương','Zombie trúng bị chậm 50% trong 4 giây','Nhịp bắn 1,2 giây'],{fx:[{n:'Bóng băng',k:'ice'}]}),
   plE('bomb',[pa('Nạp lửa rồi phát nổ','pl',4,4,4,12)],['Tự nổ sau '+vn((BOMB_IDLE+BOMB_ACT)/60)+' giây','Nổ: 45 sát thương, bán kính 150 px','Dùng 1 lần, biến mất sau khi nổ'],{fx:[{n:'Phát nổ',k:'bomb'}]}),
   plE('cap',[pa('Sút xuyên hàng','pl',5,4,4,3.5)],['Mỗi 6 giây sút 1 quả xuyên cả hàng','3 sát thương cho mỗi zombie bị xuyên','Hào quang: cầu thủ ở 4 ô kề bắn nhanh hơn ≈25%'],{fx:[{n:'Bóng xuyên hàng',k:'pierce'}],aura:true}),
   {name:'Isagi Yoichi (áo số 11)',anims:[pa('Đứng yên','is',0,0,4,12),pa('Chạy ngang','is',0,4,8,5),pa('Chạy chéo xuống','is',0,12,8,5),pa('Sút thường','is',0,20,5,4),pa('Direct Shot','is',0,25,6,4),
      pa('Kích hoạt Flow','is',0,31,6,6),pa('Chạy trong Flow','is',0,37,8,4),pa('Sút trong Flow','is',0,45,6,4),pa('Bị thương','is',0,51,3,6),pa('Chết','is',0,54,6,6)],
    fx:[{n:'Thường',k:'ib',row:0},{n:'Direct Shot',k:'ib',row:1},{n:'Flow thường',k:'ib',row:2},{n:'Flow Direct Shot',k:'ib',row:3}],
    stats:['Giá '+PL.isa.cost+' bóng vàng · hồi chiêu '+vn(PL.isa.cd/60)+' giây','Máu '+ISAGI.maxHp+' · tốc độ '+vn(ISAGI.speed)+' px/frame · mở khóa: '+LN[PL.isa.unlock],
      'Tự chạy, chọn mục tiêu, không lùi về sau','Không vào ô cầu thủ; hết zombie về ô gốc','Tầm nhìn ±'+ISAGI.detectC+' ô ngang, ±'+ISAGI.detectR+' ô dọc',
      'Đòn thường '+ISAGI.dmg+' ST/'+vn(ISAGI.gap/60)+'s · Direct Shot '+ISAGI.dsDmg+' ST xuyên','Hồi Direct Shot '+vn(ISAGI.dsCd/60)+'s · tầm '+ISAGI.dsRange+' px',
      'Năng lượng +5/+15/+10/+25 (đòn/DS/hạ/boss)','Flow '+(ISAGI.flowT/60)+'s: chạy '+vn(ISAGI.flowSpeed)+' · ST '+ISAGI.flowDmg+'/'+ISAGI.flowDsDmg+' · nhìn toàn sân']}],
  [zE('n','Zombie thường',0,ZF.n,['Hộ vệ chạm vào: bị hạ ngay'],1.35),zE('cone','Zombie đội nón',1,ZF.cone,['Hộ vệ chạm vào: bị hạ ngay'],1.35),
   zE('bucket','Zombie đội xô',2,ZF.bucket,['Hộ vệ chạm vào: bị hạ ngay'],1.35),zE('boss','Boss: cầu thủ đen khổng lồ',2,ZF.boss,['Vẽ to gấp 1,8 lần','Hộ vệ chỉ trừ 150 máu mỗi boss'],.85*1.8)]];}
function fitText(s,x,y,size,maxW,col,al){g.font='bold '+size+'px Arial';while(size>10&&g.measureText(s).width>maxW){size--;g.font='bold '+size+'px Arial';}text(s,x,y,size,col,al);}
function chip(x,y,w,h,label,on,fn){g.fillStyle=on?'#e9c747':'#2d4a31';rr(x,y,w,h,8);g.fill();g.strokeStyle=on?'#fff':'#5f8a63';g.lineWidth=2;g.stroke();
  fitText(label,x+w/2,y+h/2,16,w-14,on?'#222':'#e6f2e0');btns.push({x,y,w,h,fn});}
function drawAlbSprite(a,cx,feet,zsc,narrow){const i=a.c0+Math.floor(albT/a.st)%a.cnt;
  if(a.im==='pl'&&ok(SP.pl)){const sz=narrow?150:170;g.drawImage(SP.pl,i*128,a.row*128,128,128,cx-sz/2,feet-sz*.95,sz,sz);return;}
  if(a.im==='mw'&&ok(SP.mw)){const sz=160;g.drawImage(SP.mw,i*128,0,128,128,cx-sz/2,feet-sz*.95,sz,sz);return;}
  if(a.im==='zb'&&ok(SP.zb)){const zw=SP.zb.naturalWidth/8,zh=SP.zb.naturalHeight/6,sz=118*(zsc||1.35);g.drawImage(SP.zb,i*zw,a.row*zh,zw,zh,cx-sz/2,feet-sz*110/118,sz,sz);return;}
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
  g.fillStyle='#17301c';g.fillRect(0,0,W,H);text('ALBUM',450,30,34,'#ffe27a');
  ALB_TABS.forEach((t,i)=>chip(20+i*75,58,70,38,t,albTab===i,()=>{albTab=i;albSel=0;albAn=0;albT=0;}));
  const list=albData()[albTab],e=list[Math.min(albSel,list.length-1)],an=e.anims[Math.min(albAn,e.anims.length-1)],fx=e.fx||[];
  list.forEach((q,i)=>chip(20,108+i*44,225,38,q.name,albSel===i,()=>{albSel=i;albAn=0;albT=0;}));
  g.fillStyle='rgba(0,0,0,.35)';rr(255,52,630,470,12);g.fill();
  fitText(e.name,275,76,24,590,'#fff','left');
  // khung 1: nhân vật (có hào quang nếu có); khung 2: hiệu ứng bóng
  const bx=270,by=96,bh=200,w1=fx.length?180:365,cx=bx+w1/2,feet=by+176;
  g.fillStyle='#10240f';rr(bx,by,w1,bh,10);g.fill();g.strokeStyle='#5f8a63';g.lineWidth=2;g.stroke();
  g.save();rr(bx,by,w1,bh,10);g.clip();
  if(e.aura)drawAlbAura(cx,feet);
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(cx,feet-2,50,10,0,0,7);g.fill();
  drawAlbSprite(an,cx,feet,e.zsc,fx.length>0);g.restore();
  if(fx.length){const fx0=455;g.fillStyle='#10240f';rr(fx0,by,180,bh,10);g.fill();g.strokeStyle='#5f8a63';g.lineWidth=2;g.stroke();
    if(fx.length===1){drawAlbFx(fx[0],fx0,by,180,bh,albT);text(fx[0].n,fx0+90,by+bh-12,15,'#ffe27a');}
    else fx.forEach((f,i)=>{const cx2=fx0+(i%2)*90,cy2=by+Math.floor(i/2)*100;drawAlbFx(f,cx2,cy2,90,100,albT+i*17);fitText(f.n,cx2+45,cy2+91,12,84,'#ffe27a');});}
  e.stats.forEach((l,i)=>fitText(l,270,318+i*21,15,365,'#f2f2e0','left'));
  text('Hoạt ảnh',650,100,15,'#ffe27a','left');
  e.anims.forEach((a,i)=>chip(650,112+i*29,225,26,a.n,albAn===i,()=>{albAn=i;albT=0;}));
  btn(20,530,130,50,'Quay lại',()=>{scene='menu'},'#cfd8c8');}

// ===== CẬP NHẬT LOGIC =====
function updateIntro(){
  introT++;
  if(introT>=INTRO_FRAMES){scene='menu';frame=0;}
}

// Đội trưởng: cầu thủ ở 4 ô kề bên bắn nhanh hơn 25%, và cứ 6 giây sút 1 quả xuyên cả hàng (3 sát thương mỗi zombie)
function capNear(p){return pl.some(q=>q.k==='cap'&&q.hp>0&&Math.abs(q.row-p.row)+Math.abs(q.col-p.col)===1)}
function update(){
  if(scene==='intro'){updateIntro();return;}
  if(scene==='album'){albT++;return;}
  if(scene!=='play'||paused)return;
  frame++;if(noticeT>0)noticeT--;if(shake>0)shake--;
  for(const k in cds)if(cds[k]>0&&--cds[k]===0&&PL[k].unlock<=lv)sfxReady();
  if(++skyT>=600){skyT=0;mkBall(70+rnd()*760,105,160+rnd()*350);}
  for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.t++;
    if(b.fall){b.y+=1.4;if(b.y>=b.ty){b.y=b.ty;b.fall=false;}}else if(--b.life<=0)balls.splice(i,1);}
  for(const p of pl){p.t++;if(p.anim>0)p.anim--;if(p.hit>0)p.hit--;p.pop+=(1-p.pop)*.25;
    const r=PL[p.k].role;
    if(r==='make'&&p.t%420===0){mkBall(p.col*CELL+50,TOP+p.row*CELL+30,TOP+p.row*CELL+75);p.anim=14;}
    if((r==='shoot'||r==='ice')&&p.t>=(capNear(p)?58:72)&&zs.some(z=>z.row===p.row&&z.x>p.col*CELL)){
      p.t=0;p.anim=14;shots.push({row:p.row,x:p.col*CELL+80,ice:r==='ice',a:0,v:Math.floor(rnd()*2)});sfxKick(r==='ice');}
    if(r==='cap'&&p.t>=360&&zs.some(z=>z.row===p.row&&z.x>p.col*CELL)){p.t=0;p.anim=14;shots.push({row:p.row,x:p.col*CELL+80,pierce:true,hit:new Set(),a:0});sfxPierce();}
    if(r==='bomb'){if(p.t>=BOMB_IDLE+BOMB_ACT-6)p.hit=2;if(p.t>=BOMB_IDLE+BOMB_ACT)boom(p);}}
  if(pl.some(p=>p.hp<=0&&PL[p.k].role!=='bomb'))sfxPlantDie();pl=pl.filter(p=>p.hp>0);
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];
    if(s.pierce){s.x+=9;s.a+=1;for(const z of zs)if(z.row===s.row&&!s.hit.has(z)&&Math.abs(z.x-s.x)<45){z.hp-=3;z.hit=6;s.hit.add(z);burst(z.x,TOP+z.row*CELL+50,'#ffb347',6);sfxPierceHit();}
      if(s.x>W+140)shots.splice(i,1);continue;}
    s.x+=6;s.a+=.3;
    const z=zs.find(z=>z.row===s.row&&Math.abs(z.x-s.x)<28);
    if(z){z.hp-=2;z.hit=6;if(s.ice)z.slow=240;else rbFx.push({x:s.x,y:TOP+s.row*CELL+50,t:0,v:s.v||0});burst(s.x,TOP+s.row*CELL+50,s.ice?'#9fdcff':'#fff',4);sfxHit(s.ice);shots.splice(i,1);}
    else if(s.x>W)shots.splice(i,1);}
  for(let i=rbFx.length-1;i>=0;i--)if(++rbFx[i].t>=16)rbFx.splice(i,1);
  updateIsagi();
  for(let i=zs.length-1;i>=0;i--){const z=zs[i];if(z.hit>0)z.hit--;if(z.slow>0)z.slow--;
    const col=Math.floor((z.x-20)/CELL),p=getPl(z.row,col);
    if(p&&z.x<=col*CELL+CELL-15){z.eat=true;if(++z.bite>=48){z.bite=0;p.hp-=(z.type==='boss'?Math.round(PL[p.k].hp*.25):20);p.hit=8;sfxBite();}}
    else if(isaTouch(z)){z.eat=true;if(++z.bite>=48){z.bite=0;damageIsagi(z.type==='boss'?Math.round(ISAGI.maxHp*.25):20);sfxBite();}}
    else{z.x-=z.sp*(z.slow>0?.5:1);z.bite=0;z.eat=false;}
    if(z.hp<=0){burst(z.x,TOP+z.row*CELL+50,'#7cba5a',12);killed++;zs.splice(i,1);sfxZDie(z.type==='boss');continue;}
    if(z.x<40){const m=mowers.find(m=>m.row===z.row);
      if(m&&!m.run){m.run=true;m.t=0;whistle();sfxRun();say('Hộ vệ lao ra!');}
      else if(!m&&z.x<-10)lose();}}
  for(let i=mowers.length-1;i>=0;i--){const m=mowers[i];m.t++;if(!m.run)continue;m.x+=9;
    for(const z of zs)if(z.row===m.row&&z.hp>0&&Math.abs(z.x-m.x)<55){if(z.type==='boss'){m.hit=m.hit||new Set();if(!m.hit.has(z)){m.hit.add(z);z.hp-=150;z.hit=6;}}else z.hp=0;burst(z.x,TOP+z.row*CELL+50,'#fff',10);sfxVut();}
    if(m.x>W+80)mowers.splice(i,1);}
  const L=curL();
  if(spawned<L.n){if(--spawnT<=0){let cnt=1;
      if(!bigDone&&spawned>=Math.floor(L.n*.7)){bigDone=true;cnt=3;say('Đợt zombie lớn!');sfxBigWave();}
      for(let j=0;j<cnt&&spawned<L.n;j++)spawnZ(L);spawnT=L.gap*(.8+rnd()*.4);}}
  else if(zs.length===0&&scene==='play'){if(endless)nextWave();else win();}
  for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.x+=q.vx;q.y+=q.vy;q.vy+=.2;if(--q.l<=0)parts.splice(i,1);}
  for(let i=txts.length-1;i>=0;i--){const q=txts[i];q.y-=.8;if(--q.l<=0)txts.splice(i,1);}
  for(let i=rings.length-1;i>=0;i--){const q=rings[i];q.r+=7;if(--q.l<=0)rings.splice(i,1);}
}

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
function drawPlayer(k,x,y,s,p){if(!ok(SP.pl))return drawPlayerV(k,x,y,s,p);
  // spritesheet cầu thủ: mỗi khung 128x128, cột 0-3 đứng yên, cột 4-7 hành động
  const row=ORDER.indexOf(k),t=p?p.t:0,sz=135*s;let f=Math.floor(t/12)%4;
  if(p&&p.anim>0)f=4+Math.min(3,Math.floor((14-p.anim)/3.5));
  if(p&&k==='bomb')f=t<BOMB_IDLE?Math.floor(t/10)%4:4+Math.min(3,Math.floor((t-BOMB_IDLE)/(BOMB_ACT/4)));
  g.save();g.translate(x,y+40*s);if(p)g.scale(p.pop,p.pop);
  g.drawImage(SP.pl,f*128,row*128,128,128,-sz/2,-sz*.95,sz,sz);
  if(p&&p.hit>0){g.globalCompositeOperation='lighter';g.globalAlpha=.45;g.drawImage(SP.pl,f*128,row*128,128,128,-sz/2,-sz*.95,sz,sz);}
  g.restore();}
const ZF={n:8,cone:8,bucket:5,boss:5};   // số khung chạy của từng loại trong zombie.png (lưới 8 cột x 6 hàng, hàng 3-5 là bản đóng băng; kích thước ô tự lấy theo ảnh)
function drawZ(z){if(!ok(SP.zb))return drawZV(z);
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
function drawPierce(s){const cy=TOP+s.row*CELL+50,f=Math.floor(s.a/3)%4;
  if(ok(SP.ef))g.drawImage(SP.ef,f*128,0,128,128,s.x-100,cy-64,128,128);
  else{g.fillStyle='#ff9d2e';g.beginPath();g.arc(s.x,cy,16,0,7);g.fill();}}
function drawAura(p){if(!ok(SP.ef))return;const f=4+Math.floor(frame/10)%4;
  g.globalAlpha=.55;g.drawImage(SP.ef,f*128,0,128,128,p.col*CELL+50-80,TOP+p.row*CELL+55-80,160,160);g.globalAlpha=1;}
function drawMower(m){const fy=TOP+m.row*CELL+92;
  if(!ok(SP.mw)){g.fillStyle='#fff';g.beginPath();g.arc(m.x,fy-30,18,0,7);g.fill();return;}
  const f=m.run?4+Math.floor(m.t/5)%4:Math.floor(m.t/12)%4,sz=118;
  g.drawImage(SP.mw,f*128,0,128,128,m.x-sz/2,fy-sz*.95,sz,sz);}
function drawWorld(){
  g.save();if(shake>0)g.translate((rnd()-.5)*shake*.6,(rnd()-.5)*shake*.6);
  drawBoard();drawDefLine();
  for(let r=0;r<ROWS;r++){
    for(const m of mowers)if(m.row===r&&!m.run)drawMower(m);
    for(const p of pl)if(p.row===r&&p.k==='cap')drawAura(p);
    for(const p of pl)if(p.row===r){drawPlayer(p.k,p.col*CELL+50,TOP+r*CELL+55,.95,p);
      g.fillStyle='#333';g.fillRect(p.col*CELL+25,TOP+r*CELL+92,50,5);g.fillStyle='#48d348';g.fillRect(p.col*CELL+25,TOP+r*CELL+92,50*Math.max(0,p.hp/PL[p.k].hp),5);}
    for(const z of zs)if(z.row===r)drawZ(z);for(const m of mowers)if(m.row===r&&m.run)drawMower(m);
    if(isagi&&isaRow()===r)drawIsagi();}
  drawIsaFx();
  if(removeMode){
    g.strokeStyle='rgba(229,37,33,0.9)';g.lineWidth=3;
    for(const p of pl){rr(p.col*CELL+8,TOP+p.row*CELL+8,CELL-16,CELL-16,10);g.stroke();}
  }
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
    if(k==='isa')drawIsagi({x:x+mx,y:42,s:.5,icon:true});else drawPlayer(k,x+mx,42,.5,null);
    goldBall(x+mx-19,82,7);text(d.cost,x+mx-6,82,15,'#222','left');
    if(gold<d.cost){g.fillStyle='rgba(0,0,0,.3)';rr(x,6,bw,88,8);g.fill();}
    if(cds[k]>0){g.fillStyle='rgba(0,0,0,.55)';g.fillRect(x+2,8,bw-4,84*cds[k]/d.cd);text(Math.ceil(cds[k]/60)+'s',x+mx,50,cds[k]>=3600?20:22);}});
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
    btn(300,388,300,58,endless?'Về menu':'Chọn màn / Menu',()=>{paused=false;scene=endless?'menu':'levels';},'#cfd8c8');
    audioBtns(458);
  }
  if(scene==='win'){overlay(.7);text(lv===5?'VÔ ĐỊCH!':'CHIẾN THẮNG!',450,220,50,'#ffe27a');text('Zombie đã hạ: '+killed,450,275,24);
    if(lv<5)btn(300,320,300,70,'Tiếp: '+LN[lv+1],()=>start(lv+1));btn(300,405,300,60,'Chọn màn',()=>{scene='levels'},'#cfd8c8');}
  if(scene==='lose'){overlay(.75);text('THUA RỒI!',450,220,50,'#ff8a7a');text(endless?'Vô tận: vượt qua '+(wave-1)+' đợt · Kỷ lục '+(sv.best||0)+' đợt':'Zombie đã vào khung thành',450,275,24);
    btn(300,320,300,70,'Chơi lại',()=>start(lv,endless));btn(300,405,300,60,endless?'Về menu':'Chọn màn',()=>{scene=endless?'menu':'levels'},'#cfd8c8');}}

function drawMenu(){
  g.fillStyle='#17301c';g.fillRect(0,0,W,H);if(boardReady){g.globalAlpha=.5;g.drawImage(boardImg,0,50,W,500);g.globalAlpha=1;}
  goldBall(450,100,40,frame*.01);text('PVZ BÓNG ĐÁ',450,185,58,'#fff');text('Bảo vệ khung thành khỏi zombie!',450,232,22,'#e9e9c8');
  btn(350,268,200,64,'CHƠI',()=>{scene='levels'});
  btn(350,342,200,64,'VÔ TẬN',()=>start(5,true),'#7fd0ff');
  btn(350,416,200,64,'ALBUM',()=>{scene='album';albTab=0;albSel=0;albAn=0;albT=0;},'#d9b6ff');
  if(sv.best)text('Kỷ lục vô tận: '+sv.best+' đợt',450,500,16,'#e9e9c8');
  audioBtns(520);}
function drawLevels(){
  g.fillStyle='#17301c';g.fillRect(0,0,W,H);text('Chọn vòng đấu',450,110,44);
  const UH={1:'Mở khóa: Cầu thủ cánh',2:'Mở khóa: Sút xa',3:'Mở khóa: Đội trưởng',4:'Mở khóa: Isagi Yoichi',5:'Boss: 3 cầu thủ đen khổng lồ'};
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

// ===== ĐIỀU KHIỂN CẢM ỨNG =====
c.addEventListener('pointerdown',e=>{e.preventDefault();
  au();
  if(scene==='intro')return; // Intro không được bỏ qua
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
  for(const b of btns)if(inRect(x,y,b.x,b.y,b.w,b.h)){if(b.fn){sfxClick();b.fn();}return;}
  if(scene!=='play')return;
  if(paused)return;
  if(inRect(x,y,660,14,54,68)){
    removeMode=!removeMode;
    if(removeMode){whistle();say('Rút thẻ đỏ: chạm cầu thủ để đuổi khỏi sân!');}
    else say('Đã cất thẻ đỏ');
    return;
  }
  if(inRect(x,y,720,14,48,68)){muted=!muted;if(muted){victoryAudio.pause();}return;}
  if(inRect(x,y,774,14,48,68)){start(lv,endless);return;}
  if(inRect(x,y,828,14,62,68)){paused=true;return;}
  if(isagi&&isagi.hp>0&&inRect(x,y,IH.x,IH.y,IH.w,IH.h)){if(inRect(x,y,IH.x+158,IH.y+6,IH.w-164,IH.h-12))activateAbsoluteAdaptation();return;}
  if(collect(x,y))return;
  if(y<TOP){const sw=slotW();vis().forEach((k,i)=>{if(inRect(x,y,10+i*sw,6,sw-4,88)){sel=k;removeMode=false;sfxClick();}});return;}
  plantAt(Math.floor((y-TOP)/CELL),Math.floor(x/CELL));
},{passive:false});

window.addEventListener('keydown',()=>{
  au();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='play')paused=true});
document.addEventListener('visibilitychange',()=>{if(AC&&AC.suspend)document.hidden?AC.suspend():AC.resume();});

// ===== VÒNG LẶP CỐ ĐỊNH 60 FPS =====
let last=0,acc=0;const STEP=1000/60;
function loop(ts){if(!last)last=ts;acc+=Math.min(ts-last,100);last=ts;
  while(acc>=STEP){update();if(scene==='menu')frame++;acc-=STEP;}
  musicUpdate();draw();requestAnimationFrame(loop);}
requestAnimationFrame(loop);
