
(function(){
  var KEY='dunasour-sound';
  var btn=document.getElementById('snd');
  var on=false;
  try{ on = localStorage.getItem(KEY)==='1'; }catch(e){}
  var ctx=null;
  function label(){
    if(!btn) return;
    btn.setAttribute('aria-pressed', on?'true':'false');
    btn.innerHTML = on
      ? '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 8.5a5 5 0 0 1 0 7"/></svg><span>الصوت شغّال</span>'
      : '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg><span>شغّل الصوت</span>';
  }
  function tone(freq, dur, gain){
    if(!on) return;
    try{
      if(!ctx) ctx = new (window.AudioContext||window.webkitAudioContext)();
      if(ctx.state==='suspended') ctx.resume();
      var o=ctx.createOscillator(), g=ctx.createGain();
      o.type='sine'; o.frequency.value=freq;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime+0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime+dur+0.02);
    }catch(e){}
  }
  function click(){ tone(660,0.09,0.045); setTimeout(function(){ tone(990,0.07,0.03); },45); }
  label();
  if(btn) btn.addEventListener('click', function(){
    on=!on;
    try{ localStorage.setItem(KEY, on?'1':'0'); }catch(e){}
    label();
    if(on) click();
  });
  document.addEventListener('click', function(e){
    var a=e.target.closest('a.card,a.btn,.pager a,.back');
    if(a) click();
  }, true);
  window.__tick = click;
})();
