// Nhắc xoay ngang màn hình: khi màn hình dọc thì hiện lớp thông báo và chặn chạm, khi xoay ngang thì ẩn đi
(function(){
  var lop=null;
  function tao(){
    lop=document.createElement('div');
    lop.id='rotate';
    lop.style.cssText='position:fixed;inset:0;z-index:9999;background:#17251a;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;font-family:Arial,sans-serif;font-size:20px;touch-action:none';
    var icon=document.createElement('div');
    icon.textContent='⟳';
    icon.style.cssText='font-size:72px;margin-bottom:16px;display:inline-block';
    icon.animate&&icon.animate([{transform:'rotate(0deg)'},{transform:'rotate(-90deg)'},{transform:'rotate(0deg)'}],{duration:2000,iterations:Infinity});
    var chu=document.createElement('p');
    chu.textContent='Vui lòng xoay ngang màn hình để chơi';
    chu.style.margin='0';
    lop.appendChild(icon);lop.appendChild(chu);
    document.body.appendChild(lop);
  }
  function capNhat(){
    if(!lop)tao();
    var doc=window.innerHeight>window.innerWidth;
    lop.style.display=doc?"flex":"none";
    var wrap=document.getElementById('wrap');
    if(wrap)wrap.style.visibility=doc?'hidden':'visible';
  }
  window.addEventListener('resize',capNhat);
  window.addEventListener('orientationchange',capNhat);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',capNhat);else capNhat();
})();
