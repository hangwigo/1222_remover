const $ = id => document.getElementById(id);
const icons = {
  upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  eq:'M4 5v6m0 4v4m8-14v2m0 4v8m8-14v9m0 4v1M1 13h6m2-4h6m2 7h6',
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
const messages={
  accessKey:['개인 인증키','Personal access key'], login:['로그인','Sign in'], logout:['로그아웃','Sign out'],
  wrongKey:['인증키를 확인해 주세요.','Check your access key.'],
  loginLimit:['로그인 시도가 많습니다. 5분 후 다시 시도하세요.','Too many attempts. Try again in 5 minutes.'],
  loginFailed:['서버 연결을 확인하세요.','Check your server connection.'],
  upload:['음원 업로드','Upload song'], limits:['MP3 · WAV · 최대 90 MB / 10분','MP3 · WAV · Up to 90 MB / 10 min'],
  remote:['원격 연결','Remote access'],
  address:['서버 PC에서 remote.cmd로 발급한 최신 주소를 붙여 넣으세요. 다음 화면에서 인증키를 입력합니다.','Paste the latest URL from remote.cmd on your server PC. Enter your key on the next screen.'],
  join:['연결하기','Connect'],
  localConnect:['이 컴퓨터에서 서버를 실행 중이라면 로컬 연결','Connect locally if the server runs on this computer'],
  badAddress:['올바른 HTTPS 터널 주소를 입력하세요.','Enter a valid HTTPS tunnel URL.'],
  uploading:['{} 전송 중…','Uploading {}…'], splitting:['{} · 6트랙 분리 중…','Separating {} into six tracks…'],
  finished:['{} · 분리 완료','{} · Separation complete'],
  invalid:['재생 가능한 MP3 또는 WAV 한 곡을 선택하세요. 최대 90 MB, 10분, 파일명 100자입니다.','Choose one valid MP3 or WAV, up to 90 MB, 10 minutes and 100 filename characters.'],
  busy:['다른 곡을 분리 중입니다. 잠시 뒤 다시 시도하세요.','Another song is being processed. Try again later.'],
  failure:['분리에 실패했습니다. 음원과 서버 상태를 확인하세요.','Separation failed. Check the file and server.'],
  disconnected:['PC 서버에 연결할 수 없습니다. 다른 기기에서는 원격 연결을 이용하세요.','Server unavailable. Use Remote access on another device.'],
  equalizer:['이퀄라이저','Equalizer'], masterEq:['전체 믹스 EQ','Master EQ'],
  applyEq:['EQ 적용','Enable EQ'], flat:['기본','Flat'], bassBoost:['저음 강조','Bass boost'],
  presence:['보컬 강조','Vocal clarity'], bright:['고음 강조','Treble boost'],
  songs:['곡 선택','Select song'], mixer:['트랙 믹서','Track mixer'],
  reset:['초기화','Reset'], export:['믹스 WAV','Mix WAV'],
  audible:['현재 들리는 트랙 합치기','Mix audible tracks'],
  muted:['뮤트한 트랙만 합치기','Mix muted tracks only'],
  track:['트랙','Track'], tracks:['6 트랙','6 tracks'],
  vocals:['보컬','Vocals'], drums:['드럼','Drums'], bass:['베이스','Bass'],
  guitar:['기타','Guitar'], piano:['피아노','Piano'], other:['그 외','Other'],
  mute:['{} 음소거','Mute {}'], solo:['{}만 듣기','Solo {}'],
  gain:['{} 볼륨','{} volume'], download:['{} WAV 다운로드','Download {} WAV'],
  seek:['재생 위치','Playback position'], play:['재생','Play'], pause:['일시정지','Pause'],
  back:['10초 뒤로','Back 10 seconds'], next:['10초 앞으로','Forward 10 seconds'],
  sound:['전체 음소거','Mute all'], unmute:['전체 음소거 해제','Unmute all'],
  volume:['전체 볼륨','Master volume'], local:['로컬 파일','Local file'],
  loading:['불러오는 중…','Loading…'], empty:['분리된 곡이 없습니다','No separated songs yet'],
  offline:['로컬 서버 연결 필요','Connect to the local server'],
  connect:['이 PC에서 studio.cmd를 실행하고 브라우저의 로컬 네트워크 접근을 허용한 뒤 새로고침하세요.',
           'Run studio.cmd on this PC, allow local network access in your browser, then refresh.'],
  waves:['파형 불러오는 중…','Loading waveforms…'],
  waveError:['파형을 열 수 없습니다.','Could not load waveforms.'],
  preparing:['트랙 준비 중 {} / 6','Preparing track {} of 6'],
  playError:['재생 실패 · 서버 연결과 메모리를 확인해 주세요.','Playback failed. Check the server connection and available memory.'],
  select:['먼저 곡을 선택해 주세요.','Select a song first.'],
  noMuted:['볼륨이 있는 트랙을 M으로 음소거해 주세요.','Mute a track with nonzero volume using M.'],
  noMix:['재생할 트랙과 전체 볼륨을 확인해 주세요.','Check the active tracks and master volume.'],
  saving:['{} 준비 중…','Preparing {}…'], saved:['{} 다운로드를 시작했습니다.','Download started for {}.'],
  saveError:['다운로드 실패 · 로컬 서버를 다시 실행한 뒤 재시도해 주세요.','Download failed. Restart the local server and try again.']
};
let language='ko';
try{
  const saved=localStorage.getItem('layertune.language');
  if(saved==='ko'||saved==='en')language=saved;
}catch{}
function text(key,value=''){
  return messages[key][language==='ko'?0:1].replace('{}',()=>value);
}
function message(id,key,value=''){
  const el=$(id);
  el.dataset.message=key;
  el.dataset.value=value;
  el.textContent=key?text(key,value):'';
}
function label(el,key,value){
  const description=text(key,value);
  el.setAttribute('aria-label',description);
  el.title=description;
}
function songInfo(){
  $('title').textContent=song.title;
  $('artist').textContent=song.artist||text('local');
  $('meta').textContent=clock(song.duration)+'　·　'+song.rate/1000+' kHz　·　'+text('tracks');
}
function translate(){
  document.documentElement.lang=language;
  document.title='LayerTune · '+text('mixer');
  $('language').setAttribute('aria-label',language==='ko'?'언어':'Language');
  $('ko').setAttribute('aria-pressed',language==='ko');
  $('en').setAttribute('aria-pressed',language==='en');
  document.querySelectorAll('[data-key]').forEach(el=>el.textContent=text(el.dataset.key));
  for(const id of ['songs','back','next','seek','volume'])label($(id),id);
  label($('play'),playing?'pause':'play');
  label($('sound'),Number($('volume').value)?'sound':'unmute');
  tracks.forEach((t,i)=>{
    const name=text(stems[i]);
    t.row.querySelector('b').textContent=name;
    label(t.mute,'mute',name);
    label(t.solo,'solo',name);
    label(t.slider,'gain',name);
    label(t.row.querySelector('.download'),'download',name);
  });
  for(const id of ['title','status','notice','uploadStatus','loginError','connectionError']){
    const {message:key,value}=$(id).dataset;
    if(key)message(id,key,value);
  }
  if(song)songInfo();
}
const colors=['#b794ff','#ff9768','#59d5ad','#66adff','#f1cc66','#ee83b4'];
const tracks=stems.map((stem,i)=>{
  const row=document.createElement('div');
  row.className='row';
  row.style.setProperty('--c',colors[i]);
  row.innerHTML=`<div class="strip"><i>${icon(stem)}</i><b></b>
    <button>M</button><button>S</button>
    <input type="range" value="100">
    <button class="download">${icon('download')}</button></div><canvas class="wave"></canvas>`;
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

const eq=new GraphicEQ();
const presets=document.querySelectorAll('#presets button');
const bands=GraphicEQ.frequencies.map((hz,index)=>{
  const band=document.createElement('label');
  const frequency=hz>=1000 ? hz/1000+'k' : hz;
  band.innerHTML=`<output></output>
    <input type="range" min="-12" max="12" step="1" value="0" aria-label="${hz} Hz">
    <span>${frequency} Hz</span>`;
  const slider=band.querySelector('input');
  slider.oninput=()=>{
    eq.gains[index]=Number(slider.value);
    updateEq();
  };
  $('bands').append(band);
  return {slider,readout:band.querySelector('output')};
});
function updateEq(){
  eq.update();
  $('eqEnabled').setAttribute('aria-checked',eq.enabled);
  $('eqOpen').classList.toggle('active',eq.levels.some(Boolean));
  $('bands').classList.toggle('bypassed',!eq.enabled);
  bands.forEach(({slider,readout},i)=>{
    const gain=eq.gains[i];
    slider.value=gain;
    readout.textContent=(gain>0?'+':'')+gain+' dB';
    slider.setAttribute('aria-valuetext',readout.textContent);
    slider.style.setProperty('--level',(gain+12)/24*100+'%');
  });
  presets.forEach(button=>{
    const values=GraphicEQ.presets[button.dataset.key];
    button.setAttribute('aria-pressed',values.every((v,i)=>v===eq.gains[i]));
  });
}
function choosePreset(name){
  eq.gains=[...GraphicEQ.presets[name]];
  eq.enabled=true;
  updateEq();
}
presets.forEach(button=>button.onclick=()=>choosePreset(button.dataset.key));
$('eqReset').onclick=()=>choosePreset('flat');
$('eqEnabled').onclick=()=>{
  eq.enabled=!eq.enabled;
  updateEq();
};
$('eqOpen').onclick=()=>{
  const panel=$('eqPanel');
  panel.hidden=!panel.hidden;
  $('eqOpen').setAttribute('aria-expanded',!panel.hidden);
};
updateEq();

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
const onPages=location.hostname==='hangwigo.github.io';
const isRemote=location.hostname.endsWith('.trycloudflare.com');
const server=onPages?'http://127.0.0.1:7860':location.origin;
$('remote').hidden=!onPages;
function showConnection(visible){
  $('connection').hidden=!visible;
  document.querySelector('main').hidden=visible;
  document.querySelector('.library').hidden=visible;
  if(visible)stop();
}
$('remote').onclick=()=>showConnection(true);
$('addressForm').onsubmit=e=>{
  e.preventDefault();
  const address=$('address').value.trim();
  if(/^https:\/\/[a-z0-9-]+\.trycloudflare\.com\/?$/i.test(address))location.assign(address);
  else message('connectionError','badAddress');
};
async function request(path){
  const response=await fetch(server+path,{credentials:'same-origin'});
  if(isRemote&&response.status===401)location.reload();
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
  if(!song){
    message('notice','select');
    return;
  }
  const filename=[song.artist,song.title,kind].filter(Boolean).join(' - ')+'.wav';
  let path='/'+$('songs').value+'/';
  if(kind==='mix'||kind==='muted'){
    const mutedOnly=kind==='muted';
    const volumePercent=mutedOnly?100:Number($('volume').value);
    const levels=trackLevels(mutedOnly).map(level=>level*volumePercent);
    if(!levels.some(Boolean)){
      message('notice',mutedOnly?'noMuted':'noMix');
      return;
    }
    path+='mix.wav?levels='+levels.join(',');
    if(eq.levels.some(Boolean))path+='&eq='+eq.levels.join(',');
  }else{
    path+=kind+'.wav';
  }
  const buttons=document.querySelectorAll('.download, .options button');
  buttons.forEach(button=>button.disabled=true);
  message('notice','saving',filename);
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
    message('notice','saved',filename);
  }catch{
    message('notice','saveError');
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
  delete $('title').dataset.message;
  songInfo();
  $('duration').textContent=clock(song.duration);
  $('seek').setAttribute('aria-valuemax',song.duration);
  $('ticks').innerHTML=Array.from({length:9},(_,i)=>'<span>'+clock(song.duration*i/8)+'</span>').join('');
  tracks.forEach(t=>t.canvas.width=0);
  message('status','waves');
  try{
    const data=await (await request('/'+id+'/waves')).json();
    if(token!==version)return;
    waves=data;draw();
    if(!loading)message('status','');
  }catch{if(token===version)message('status','waveError')}
}
function volume(){
  const value=$('volume').value;
  $('volume').style.setProperty('--fill',value+'%');
  $('sound').innerHTML=icon(+value?'sound':'silent');
  label($('sound'),+value?'sound':'unmute');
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
  label($('play'),'play');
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
  label($('play'),'pause');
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
      master=ctx.createGain();
      eq.connect(master,ctx.destination);
      tracks.forEach(t=>{t.gain=ctx.createGain();t.gain.connect(master)});
      update();volume();
    }
    await ctx.resume();
    if(token!==version)return;
    if(!buffers){
      const decoded=[];
      for(const stem of stems){
        message('status','preparing',decoded.length+1);
        const bytes=await (await request('/'+id+'/'+stem+'.wav')).arrayBuffer();
        if(token!==version)return;
        decoded.push(await ctx.decodeAudioData(bytes));
        if(token!==version)return;
      }
      buffers=decoded;
    }
    message('status','');
    start();
  }catch{
    if(token===version)message('status','playError');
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
function selectLanguage(code){
  language=code;
  try{localStorage.setItem('layertune.language',language)}catch{}
  translate();
}
$('ko').onclick=()=>selectLanguage('ko');
$('en').onclick=()=>selectLanguage('en');
message('title','loading');
translate();
$('songs').onchange=selectSong;
async function loadLibrary(index=0){
  const data=await (await request('/library')).json();
  library=data;
  $('songs').replaceChildren();
  data.forEach((s,i)=>$('songs').add(new Option([s.artist,s.title,s.run].filter(Boolean).join(' · '),i)));
  if(!data.length)return message('title','empty');
  $('songs').value=String(index);
  await selectSong();
}
async function openMixer(){
  if(isRemote){
    const check=await fetch('/library');
    if(check.status===401){
      $('access').showModal();
      return;
    }
    if(!check.ok)throw Error('Connection failed');
    $('logout').hidden=false;
  }
  await loadLibrary();
}
$('access').oncancel=e=>e.preventDefault();
$('loginForm').onsubmit=async e=>{
  e.preventDefault();
  if(!isRemote||location.protocol!=='https:')return;
  $('login').disabled=true;
  const key=$('key').value.trim();
  $('key').value='';
  try{
    const response=await fetch('/login',{method:'POST',body:key,redirect:'error'});
    if(response.ok)location.reload();
    else if(response.status===429)message('loginError','loginLimit');
    else message('loginError',response.status===401?'wrongKey':'loginFailed');
  }catch{message('loginError','loginFailed')}
  finally{$('login').disabled=false}
};
$('logout').onclick=async()=>{
  try{
    const response=await fetch('/logout',{method:'POST'});
    if(!response.ok)throw Error('logout');
    location.reload();
  }catch{message('uploadStatus','loginFailed')}
};
$('localConnect').onclick=async()=>{
  $('localConnect').disabled=true;
  message('connectionError','loading');
  try{
    if(!library.length)await openMixer();
    message('connectionError','');
    showConnection(false);
  }catch{
    message('connectionError','connect');
  }finally{
    $('localConnect').disabled=false;
  }
};
if(onPages)showConnection(true);
else openMixer().catch(()=>{
  message('title','offline');
  message('status',isRemote?'loginFailed':'connect');
});

async function upload(files){
  if(!$('connection').hidden||$('upload').disabled||!files.length)return;
  const file=files[0];
  if(files.length!==1||!file.size||file.size>90000000||file.name.length>100||!/\.(mp3|wav)$/i.test(file.name)){
    message('uploadStatus','invalid');
    return;
  }
  $('upload').disabled=true;
  message('uploadStatus','uploading',file.name);
  try{
    const response=await fetch(server+'/upload',{
      method:'POST',body:file,headers:{'X-Filename':encodeURIComponent(file.name)}
    });
    if(isRemote&&response.status===401)return location.reload();
    if(response.status===409)return message('uploadStatus','busy');
    if([400,413,422].includes(response.status))return message('uploadStatus','invalid');
    if(!response.ok)throw Error('upload');
    const {job}=await response.json();
    message('uploadStatus','splitting',file.name);
    while(true){
      await new Promise(resolve=>setTimeout(resolve,2000));
      const progress=await (await request('/jobs/'+job)).json();
      if(progress.state==='running')continue;
      if(progress.state!=='done')return message('uploadStatus','failure');
      await loadLibrary(progress.index);
      message('uploadStatus','finished',file.name);
      break;
    }
  }catch{
    message('uploadStatus','disconnected');
  }finally{
    $('upload').disabled=false;
  }
}
$('upload').onclick=()=>$('file').click();
$('file').onchange=()=>{
  upload($('file').files);
  $('file').value='';
};
document.ondragover=e=>{e.preventDefault();document.body.classList.add('dragging')};
document.ondragleave=e=>{if(!e.relatedTarget)document.body.classList.remove('dragging')};
document.ondrop=e=>{
  e.preventDefault();
  document.body.classList.remove('dragging');
  upload(e.dataTransfer.files);
};
