const $ = id => document.getElementById(id);
const icons = {
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  folder:'M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z',
  down:'m6 9 6 6 6-6',
  vocals:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6',
  guitar:'M12 7Q8 5 7 10Q0 11 3 18Q9 25 13 17Q19 16 17 12ZM14 9l6-6 2 2-6 6M9 14h.1M6 16l2 2',
  drums:'M3 11q9-6 18 0v7q-9 6-18 0ZM3 11q9 6 18 0M7 13v6m10-6v6M3 2l8 7m10-7-7 7',
  bass:'M3 12h2m3-6v12m4-16v20m4-14v8m4-6v4',
  piano:'M3 4h18v16H3ZM9 4v16m6-16v16M8 5v7h2V5m4 0v7h2V5',
  other:'M3 7l9-5 9 5-9 5ZM3 12l9 5 9-5M3 17l9 5 9-5',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
  silent:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
  play:'M6 3L21 12 6 21Z',pause:'M6 4h4v16H6Zm9 0h4v16h-4Z',
  back:'M9 2 5 5l4 3M5 5h8a8 8 0 1 1-8 12',
  next:'M15 2l4 3-4 3m4-3h-8a8 8 0 1 0 8 12'
};
function icon(name){
  const jump = ['back','next'].includes(name);
  const fill = ['play','pause'].includes(name) ? 'currentColor' : 'none';
  return `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="${fill}"><path d="${icons[name]}"/>${jump?'<text x="6" y="16" stroke="none" fill="currentColor" font-size="9" font-weight="bold">10</text>':''}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));

// A locally drawn cover for files without supplied artwork.
function cover(){
  const ctx=$('art').getContext('2d');
  const sky=ctx.createLinearGradient(0,0,0,360);
  sky.addColorStop(0,'#415874');sky.addColorStop(.5,'#ffc59d');sky.addColorStop(1,'#ee7355');
  ctx.fillStyle=sky;ctx.fillRect(0,0,360,360);
  ctx.fillStyle='#ffefb8';ctx.beginPath();ctx.arc(221,137,68,0,7);ctx.fill();
  ['#ae716a','#785563','#483b52','#272836','#12171d'].forEach((color,j)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,360);
    for(let x=0;x<=360;x++){
      const v=x+73*j;
      ctx.lineTo(x,166+32*j+36*Math.sin(v/68)+12*Math.cos(v/21)+4*Math.sin(v/5)+Math.random()*6);
    }
    ctx.lineTo(360,360);ctx.fill();
  });
  const pixels=ctx.getImageData(0,0,360,360);
  for(let i=0;i<pixels.data.length;i+=4){
    const noise=30*(Math.random()-.5);
    for(let k=0;k<3;k++)pixels.data[i+k]+=noise;
  }
  ctx.putImageData(pixels,0,0);
}
cover();
const stems=['vocals','drums','bass','guitar','piano','other'];
const names=['보컬','드럼','베이스','기타','피아노','그 외'];
const colors=['#b794ff','#ff9768','#59d5ad','#66adff','#f1cc66','#ee83b4'];
const tracks=stems.map((stem,i)=>{
  const row=document.createElement('div');
  row.className='row';
  row.style.setProperty('--c',colors[i]);
  row.innerHTML=`<div class="strip"><i>${icon(stem)}</i><b>${names[i]}</b>
    <button aria-label="${names[i]} 음소거" title="음소거">M</button>
    <button aria-label="${names[i]}만 듣기" title="솔로">S</button>
    <input type="range" value="100" aria-label="${names[i]} 볼륨">
    <button class="download" aria-label="${names[i]} WAV 다운로드" title="${names[i]} WAV 다운로드">${icon('download')}</button></div><canvas class="wave"></canvas>`;
  $('rows').append(row);
  const [mute,solo,download]=row.querySelectorAll('button');
  download.onclick=()=>saveWav(stem);
  const slider=row.querySelector('input');
  mute.onclick=()=>toggle(mute);
  solo.onclick=()=>toggle(solo);
  slider.oninput=update;
  return {row,mute,solo,slider,canvas:row.querySelector('canvas')};
});
const pressed=el=>el.getAttribute('aria-pressed')==='true';
function toggle(el){
  el.setAttribute('aria-pressed',!pressed(el));
  update();
}
function trackLevels(mutedOnly=false){
  const hasSolo=tracks.some(t=>pressed(t.solo));
  return tracks.map(t=>{
    const active=mutedOnly ? pressed(t.mute) : !pressed(t.mute)&&(!hasSolo||pressed(t.solo));
    return active ? Number(t.slider.value) : 0;
  });
}
function update(){
  const levels=trackLevels();
  tracks.forEach((t,i)=>{
    t.row.classList.toggle('off',levels[i]===0);
    t.slider.style.setProperty('--fill',t.slider.value+'%');
    if(t.gain)t.gain.gain.setTargetAtTime(levels[i]/100,ctx.currentTime,.008);
  });
  $('noVocals').setAttribute('aria-pressed',pressed(tracks[0].mute));
  $('noGuitar').setAttribute('aria-pressed',pressed(tracks[3].mute));
}
function reset(){
  tracks.forEach(t=>{
    t.slider.value=100;
    t.solo.setAttribute('aria-pressed',false);
    t.mute.setAttribute('aria-pressed',false);
  });
  update();
}
$('reset').onclick=reset;
$('noVocals').onclick=()=>toggle(tracks[0].mute);
$('noGuitar').onclick=()=>toggle(tracks[3].mute);

let library=[], song, waves, ctx, master, buffers, loading, version=0;
let sources=[],position=0,started=0,playing=false;
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function draw(){
  if(!waves)return;
  tracks.forEach(({canvas},i)=>{
    const width=canvas.clientWidth, height=canvas.clientHeight;
    canvas.width=width*2;canvas.height=height*2;
    const pen=canvas.getContext('2d');
    pen.fillStyle=colors[i];
    const peaks=waves[i], max=Math.max(...peaks)||1;
    for(let x=0;x<width;x+=2){
      const a=Math.floor(x*peaks.length/width);
      const b=Math.ceil((x+2)*peaks.length/width);
      const amp=Math.max(1,height*Math.pow(Math.max(...peaks.slice(a,b))/max,.71));
      pen.fillRect(x*2,height-amp,3,amp*2);
    }
  });
}
new ResizeObserver(draw).observe($('rows'));
const server = location.protocol === 'https:' ? 'http://127.0.0.1:7860' : location.origin;
async function request(path){
  const response=await fetch(server+path,{credentials:'omit'});
  if(!response.ok)throw Error(path);
  return response;
}
const menu=$('export');
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.open=false});
$('audible').onclick=()=>saveWav('mix');
$('muted').onclick=()=>saveWav('muted');

async function saveWav(kind){
  menu.open=false;
  const notice=$('notice');
  if(!song){
    notice.textContent='먼저 곡을 선택해 주세요.';
    return;
  }
  const filename=[song.artist,song.title,kind].filter(Boolean).join(' - ')+'.wav';
  let path='/'+$('songs').value+'/';
  if(kind==='mix'||kind==='muted'){
    const mutedOnly=kind==='muted';
    const volumePercent=mutedOnly?100:Number($('volume').value);
    const levels=trackLevels(mutedOnly).map(level=>level*volumePercent);
    if(!levels.some(Boolean)){
      notice.textContent=mutedOnly?'볼륨이 있는 트랙을 M으로 음소거해 주세요.':'재생할 트랙과 전체 볼륨을 확인해 주세요.';
      return;
    }
    path+='mix.wav?levels='+levels.join(',');
  }else{
    path+=kind+'.wav';
  }
  const buttons=document.querySelectorAll('.download, .options button');
  buttons.forEach(button=>button.disabled=true);
  notice.textContent=filename+' 준비 중…';
  try{
    const response=await request(path);
    const file=await response.blob();
    if(file.type!=='audio/wav'||file.size<44)throw Error('Invalid WAV');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download=filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    notice.textContent=filename+' 다운로드를 시작했습니다.';
  }catch{
    notice.textContent='다운로드 실패 · 로컬 서버를 다시 실행한 뒤 재시도해 주세요.';
  }finally{
    buttons.forEach(button=>button.disabled=false);
  }
}
async function selectSong(){
  stop();
  const token=++version;
  const id=$('songs').value;
  song=library[id];waves=buffers=loading=null;position=0;
  reset();
  $('title').textContent=song.title;
  $('artist').textContent=song.artist||'로컬 파일';
  $('meta').textContent=clock(song.duration)+'　·　'+song.rate/1000+' kHz　·　6 트랙';
  $('duration').textContent=clock(song.duration);
  $('seek').setAttribute('aria-valuemax',song.duration);
  $('ticks').innerHTML=Array.from({length:9},(_,i)=>'<span>'+clock(song.duration*i/8)+'</span>').join('');
  tracks.forEach(t=>t.canvas.width=0);
  $('status').textContent='파형 불러오는 중…';
  try{
    const data=await (await request('/'+id+'/waves')).json();
    if(token!==version)return;
    waves=data;draw();
    if(!loading)$('status').textContent='';
  }catch{if(token===version)$('status').textContent='파형을 열 수 없습니다.'}
}
function volume(){
  const value=$('volume').value;
  $('volume').style.setProperty('--fill',value+'%');
  $('sound').innerHTML=icon(+value?'sound':'silent');
  if(master)master.gain.setTargetAtTime(value/100,ctx.currentTime,.01);
}
let previous=65;
$('sound').onclick=()=>{
  const level=$('volume');
  if(+level.value){previous=level.value;level.value=0}else level.value=previous;
  volume();
};
$('volume').oninput=volume;
volume();
function now(){
  return position+(playing?Math.max(0,ctx.currentTime-started):0);
}
function stop(){
  position=now();playing=false;
  sources.forEach(s=>{s.stop();s.disconnect()});
  sources=[];
  $('play').innerHTML=icon('play');
  $('play').setAttribute('aria-label','재생');
}
function start(){
  if(position>=song.duration)position=0;
  started=ctx.currentTime+.04;
  sources=buffers.map((buffer,i)=>{
    const source=ctx.createBufferSource();
    source.buffer=buffer;source.connect(tracks[i].gain);
    source.start(started,position);
    return source;
  });
  playing=true;
  $('play').innerHTML=icon('pause');
  $('play').setAttribute('aria-label','일시정지');
}
async function play(){
  if(!song||loading)return;
  if(playing)return stop();
  const token=version;
  const id=$('songs').value;
  loading=true;
  try{
    if(!ctx){
      ctx=new AudioContext({sampleRate:song.rate});
      master=ctx.createGain();master.connect(ctx.destination);
      tracks.forEach(t=>{t.gain=ctx.createGain();t.gain.connect(master)});
      update();volume();
    }
    await ctx.resume();
    if(token!==version)return;
    if(!buffers){
      const decoded=[];
      for(const stem of stems){
        $('status').textContent='트랙 준비 중 '+(decoded.length+1)+' / 6';
        const bytes=await (await request('/'+id+'/'+stem+'.wav')).arrayBuffer();
        if(token!==version)return;
        decoded.push(await ctx.decodeAudioData(bytes));
        if(token!==version)return;
      }
      buffers=decoded;
    }
    $('status').textContent='';
    start();
  }catch{
    if(token===version)$('status').textContent='재생 실패 · 서버 연결과 메모리를 확인해 주세요.';
  }finally{if(token===version)loading=false}
}
function seek(value){
  if(!song)return;
  const resume=playing;
  stop();position=Math.max(0,Math.min(song.duration,value));
  if(resume&&position<song.duration)start();
}
$('seek').onclick=e=>{
  const box=$('seek').getBoundingClientRect();
  if(song)seek(song.duration*(e.clientX-box.left)/box.width);
};
$('seek').onkeydown=e=>{
  if(e.key==='ArrowRight')seek(now()+5);
  if(e.key==='ArrowLeft')seek(now()-5);
};
$('back').onclick=()=>seek(now()-10);
$('next').onclick=()=>seek(now()+10);
$('play').onclick=play;
document.onkeydown=e=>{
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();play()}
};
function frame(){
  if(song){
    if(playing&&now()>=song.duration){stop();position=0}
    $('elapsed').textContent=clock(now());
    $('cursor').style.left=100*now()/song.duration+'%';
    $('seek').setAttribute('aria-valuenow',Math.floor(now()));
  }
  requestAnimationFrame(frame);
}
stop();frame();
$('songs').onchange=selectSong;
request('/library').then(r=>r.json()).then(data=>{
  library=data;
  data.forEach((s,i)=>$('songs').add(new Option([s.artist,s.title,s.run].filter(Boolean).join(' · '),i)));
  if(data.length)selectSong();
  else $('title').textContent='분리된 곡이 없습니다';
}).catch(()=>{
  $('title').textContent='로컬 서버 연결 필요';
  $('status').textContent='이 PC에서 studio.cmd를 실행하고 브라우저의 로컬 네트워크 접근을 허용한 뒤 새로고침하세요.';
});
