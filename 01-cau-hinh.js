// Cấu hình: dữ liệu cầu thủ, zombie, vòng đấu, spritesheet, lưu trữ, âm thanh
// ===== CẤU HÌNH =====
const W=1100,H=600,ROWS=5,COLS=11,CELL=100,TOP=100;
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
SP.is=ld('isagi.png');
SP.en=ld('endou-thantay.png');   // Endou: 1024x256, ô 128x128, 8 cột x 2 hàng; hàng 0 đứng chờ/bắt bóng, hàng 1 Thần Tay (cột 0-7)   // isagi.png: 800x800, ô 100x100, 60 khung (xem bảng frame trong khối ISAGI)
SP.tt=ld('trongtai.png');   // Trọng tài (quái tinh anh): 1024x256, ô 128x128, 8 cột x 2 hàng; hàng 0 đi/lao/thổi còi, hàng 1 giơ thẻ/bị đẩy/choáng
function ok(i){return i.complete&&i.naturalWidth>0}

// Cầu thủ (cây): cost = giá bóng vàng, cd = hồi chiêu (60 frame = 1 giây)
const PL={
  mid:{n:'Messi',num:10,cost:50,cd:450,hp:333,kit:'#f2c230',role:'make',unlock:0},
  str:{n:'Cristiano Ronaldo',num:7,cost:100,cd:450,hp:333,kit:'#3bb54a',role:'shoot',unlock:0},
  gk:{n:'Maldini',num:3,cost:75,cd:900,hp:1710,kit:'#8a5a2b',role:'wall',unlock:0},
  def:{n:'Neymar',num:11,cost:150,cd:450,hp:333,kit:'#58b8f0',role:'ice',unlock:1},
  bomb:{n:'Pelé',num:9,cost:150,cd:1800,hp:333,kit:'#e04a3a',role:'bomb',unlock:2},
  cap:{n:'Myth',num:11,cost:175,cd:900,hp:333,kit:'#c0392b',role:'cap',unlock:3},
  end:{n:'Endou Mamoru',num:1,cost:125,cd:1080,hp:333,kit:'#e8762c',role:'god',unlock:3},   // Thần Tay + hồi máu thụ động: xem khối ENDOU trong 06
  isa:{n:'Isagi',num:11,cost:275,cd:5400,hp:500,kit:'#1f4fd8',role:'isagi',unlock:4}   // Isagi: không nằm trong mảng pl (di chuyển tự do), xem khối ISAGI bên dưới
};
const ORDER=['mid','str','gk','def','bomb','cap','isa','end'];
const MAKE_ANIM=48;   // thời gian hoạt ảnh tạo bóng vàng của Tiền vệ (frame): càng lớn càng chậm
// Tên vòng đấu (đầy đủ và viết tắt trên thanh trên)
const LN=['Vòng bảng','Vòng 1/16','Vòng 1/8','Tứ kết','Bán kết','Chung kết'], LS=['VB','1/16','1/8','TK','BK','CK'];
const ZT={n:{hp:14,sp:.34},cone:{hp:30,sp:.34},bucket:{hp:60,sp:.30},boss:{hp:170,sp:.21},ref:{hp:110,sp:.26}};   // boss = cầu thủ đen khổng lồ (màn 6), ref = Trọng tài (từ Tứ kết)
// Màn chơi: n = số zombie, gap = khoảng cách sinh (frame), c = [thường, nón, xô, boss, trọng tài]
const LV=[{n:7,gap:672,mix:[1,0,0],c:[7,0,0]},{n:9,gap:676,mix:[.9,.1,0],c:[8,1,0]},{n:13,gap:518,mix:[.7,.2,.1],c:[10,2,1]},
          {n:21,gap:350,mix:[.6,.3,.1],c:[10,5,2,0,4]},{n:27,gap:389,mix:[.5,.27,.23],c:[11,6,5,0,5]},
          {n:22,gap:340,mix:[.4,.25,.2],c:[7,3,3,3,6]}];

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
  btn(W/2-150,y,145,48,'Nhạc: '+(musicOn?'Bật':'Tắt'),()=>{musicOn=!musicOn;sv.mus=musicOn;save();},'#cfd8c8');
  btn(W/2+5,y,145,48,'Tiếng: '+(sfxOn?'Bật':'Tắt'),()=>{sfxOn=!sfxOn;sv.sfx=sfxOn;save();},'#cfd8c8');}
function whistle(){
  snd(2850,0.14,'sine',0.08,120);
  setTimeout(()=>snd(2950,0.18,'sine',0.08,-80),90);
}
// Tiếng còi méo cho Phản diện Trọng tài (phương án a: lọc méo cao độ; có thể thay bằng file còi thật sau)
function sfxRefWhistle(){
  tone(2200,0.16,'sawtooth',0.06,-380);
  tone(2380,0.18,'square',0.035,-420);
  noise(0.14,0.04,'bandpass',2400,1500);
}

// Nhạc nền sử dụng file bgm.mp3 trong Sound.zip.
const INTRO_FRAMES=314;

// Pelé (sút xa): 40 frame đứng yên (cột 0-3) rồi 48 frame hành động (cột 4-7, quả cầu lửa lớn dần) rồi phát nổ
const BOMB_IDLE=40,BOMB_ACT=48;

