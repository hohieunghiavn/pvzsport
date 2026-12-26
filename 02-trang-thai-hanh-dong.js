// Trạng thái trò chơi và hành động của cầu thủ, zombie, hộ vệ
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
  const nr=L.c[4]||0;for(let k=0;k<nr;k++)q.splice(Math.floor(q.length*(k+1)/(nr+1)),0,'ref');   // trọng tài rải đều trong màn
  return q.reverse();}   // spawnZ lấy từ cuối mảng
// Cầu thủ chỉ hiện trên băng ghế khi đã mở khóa theo vòng đấu hiện tại
function vis(){return ORDER.filter(k=>PL[k].unlock<=lv)}
function newMowers(){return [0,1,2,3,4].map(r=>({row:r,x:34,run:false,t:0}))}
function say(m){notice=m;noticeT=110}
function start(i,e){lv=i;endless=!!e;if(endless)clearEndless();wave=1;scene='play';isagi=null;isaShots=[];isaFx=[];rbFx=[];endBalls=[];gold=150;sel='str';removeMode=false;pl=[];zs=[];shots=[];balls=[];parts=[];txts=[];rings=[];mowers=newMowers();zq=makeQueue(curL());
  ORDER.forEach(k=>cds[k]=0);frame=0;skyT=0;spawnT=600;spawned=0;killed=0;bigDone=false;paused=false;shake=0;say(endless?'Vô tận - Đợt 1: sẵn sàng!':LN[i]+': sẵn sàng!');}
function win(){scene='win';removeMode=false;if(lv<5&&sv.unlocked<lv+2){sv.unlocked=lv+2;save();}sfxWin();}
function lose(){if(scene!=='play')return;if(endless)clearEndless();scene='lose';removeMode=false;sfxLose();}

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
function boom(p){const px=p.col*CELL+50,py=TOP+p.row*CELL+50,d=p.ycT>0?45:65;
  zs.forEach(z=>{if(Math.hypot(z.x-px,TOP+z.row*CELL+50-py)<150)z.hp-=d});
  p.hp=0;burst(px,py,'#ff7a2a',40);burst(px,py,'#ffd23d',24);burst(px,py,'#fff',10);rings.push({x:px,y:py,r:20,l:26},{x:px,y:py,r:5,l:20});shake=22;sfxBoom();}
function spawnZ(L){const t=zq.pop()||'n',d=ZT[t],m=waveMul(),hp=Math.round(d.hp*m.hp);
  let row=Math.floor(rnd()*ROWS);
  if(t==='boss'){   // hạn chế spam boss ở hàng 1 (row 0) và rải đều boss qua các hàng trống
    const free=[1,2,3,4].filter(r=>!zs.some(q=>q.type==='boss'&&q.hp>0&&q.row===r));
    if(free.length)row=free[Math.floor(rnd()*free.length)];
    else{const allFree=[0,1,2,3,4].filter(r=>!zs.some(q=>q.type==='boss'&&q.hp>0&&q.row===r));
      row=allFree.length?allFree[Math.floor(rnd()*allFree.length)]:1+Math.floor(rnd()*(ROWS-1));}
  }
  zs.push({row,x:W+20,hp:hp,max:hp,type:t,sp:d.sp*m.sp*(.9+rnd()*.25),bite:0,slow:0,hit:0,ph:rnd()*6,
    chargeCd:t==='ref'?600:0,chargeT:0,whistleT:0,kbT:0});spawned++;if(t==='boss')sfxBoss();if(t==='ref')sfxRefWhistle();}


