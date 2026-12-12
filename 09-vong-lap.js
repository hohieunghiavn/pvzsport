// Vòng lặp cố định 60 FPS, khởi động
// ===== VÒNG LẶP CỐ ĐỊNH 60 FPS =====
let last=0,acc=0;const STEP=1000/60;
function loop(ts){if(!last)last=ts;acc+=Math.min(ts-last,100);last=ts;
  while(acc>=STEP){update();if(scene==='menu')frame++;acc-=STEP;}
  musicUpdate();draw();requestAnimationFrame(loop);}
requestAnimationFrame(loop);

