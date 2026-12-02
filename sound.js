(function(root){
const defaults={volume:0.35,muted:false};let prefs={...defaults},context=null,master=null,available=true,voices=0;const last={};
try{const saved=JSON.parse(root.localStorage?.getItem('wordbound-sound')||'null');if(saved){if(Number.isFinite(saved.volume))prefs.volume=Math.max(0,Math.min(1,saved.volume));if(typeof saved.muted==='boolean')prefs.muted=saved.muted;}}catch{}
function persist(){try{root.localStorage?.setItem('wordbound-sound',JSON.stringify(prefs));}catch{}}
function output(){return prefs.muted?0:prefs.volume;}
function updateGain(){if(!context||!master)return;master.gain.cancelScheduledValues(context.currentTime);master.gain.setTargetAtTime(output(),context.currentTime,0.012);}
function init(){if(!available)return false;if(!context){const Audio=root.AudioContext||root.webkitAudioContext;if(!Audio){available=false;return false;}try{context=new Audio();master=context.createGain();master.gain.value=output();const limiter=context.createDynamicsCompressor();limiter.threshold.value=-18;limiter.knee.value=14;limiter.ratio.value=5;limiter.attack.value=0.003;limiter.release.value=0.15;master.connect(limiter);limiter.connect(context.destination);}catch{available=false;return false;}}if(context.state==='suspended'){try{const promise=context.resume();if(promise&&promise.catch)promise.catch(()=>{});}catch{}}return true;}
function tone(freq,delay=0,duration=0.12,type='sine',level=0.10,endFreq=null){if(voices>=18)return;const start=context.currentTime+delay,end=start+duration,osc=context.createOscillator(),gain=context.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,start);if(endFreq)osc.frequency.exponentialRampToValueAtTime(endFreq,end);gain.gain.setValueAtTime(0.0001,start);gain.gain.exponentialRampToValueAtTime(level,start+Math.min(0.012,duration/4));gain.gain.exponentialRampToValueAtTime(0.0001,end);osc.connect(gain);gain.connect(master);voices++;osc.onended=()=>{voices--;osc.disconnect();gain.disconnect();};osc.start(start);osc.stop(end+0.02);}
function noise(duration=0.10,frequency=900,level=0.045){if(voices>=18)return;const length=Math.ceil(context.sampleRate*duration),buffer=context.createBuffer(1,length,context.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<length;i++)data[i]=Math.random()*2-1;const src=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain(),start=context.currentTime;src.buffer=buffer;filter.type='lowpass';filter.frequency.value=frequency;gain.gain.setValueAtTime(0.0001,start);gain.gain.linearRampToValueAtTime(level,start+0.008);gain.gain.exponentialRampToValueAtTime(0.0001,start+duration);src.connect(filter);filter.connect(gain);gain.connect(master);voices++;src.onended=()=>{voices--;src.disconnect();filter.disconnect();gain.disconnect();};src.start(start);src.stop(start+duration+0.02);}
const recipes={
select(){tone(760,0,0.065,'sine',0.07,1000);},
remove(){tone(630,0,0.075,'sine',0.06,380);},
ui(){tone(520,0,0.065,'sine',0.06,650);},
rule(){[392,523.25,659.25,783.99].forEach((f,i)=>tone(f,i*0.045,0.21,'sine',0.075));},
step(){noise(0.055,420,0.035);tone(145,0,0.055,'sine',0.04,90);},
water(){noise(0.15,1700,0.04);tone(510,0,0.08,'sine',0.04,260);tone(710,0.04,0.08,'sine',0.035,420);},
rock(){noise(0.11,280,0.055);tone(105,0,0.13,'triangle',0.07,58);},
bump(){tone(150,0,0.075,'triangle',0.055,100);},
doorOpen(){tone(280,0,0.17,'triangle',0.065,480);tone(660,0.10,0.21,'sine',0.06);},
doorClose(){tone(370,0,0.15,'triangle',0.055,140);noise(0.07,350,0.035);},
switch(){tone(920,0,0.055,'triangle',0.055);tone(460,0.06,0.09,'sine',0.06);},
key(){[880,1174.66,1567.98].forEach((f,i)=>tone(f,i*0.06,0.24,'sine',0.055));},
wait(){tone(420,0,0.075,'sine',0.045);tone(420,0.15,0.075,'sine',0.04);},
undo(){tone(680,0,0.11,'sine',0.055,330);},
clear(){[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,i*0.12,0.30,'sine',0.095));[523.25,659.25,783.99].forEach(f=>tone(f,0.52,0.65,'sine',0.05));}
};
function play(name){if(!recipes[name]||output()===0||!init())return;const now=context.currentTime,cooldown={step:0.07,water:0.09,bump:0.14,select:0.035,ui:0.045}[name]||0.025;if(last[name]!==undefined&&now-last[name]<cooldown)return;last[name]=now;try{recipes[name]();}catch{}}
function state(){return {...prefs,available};}
function setVolume(value){const n=Number(value);if(!Number.isFinite(n))return;prefs.volume=Math.max(0,Math.min(1,n));updateGain();persist();refreshUI();}
function toggle(){if(prefs.muted||prefs.volume===0){prefs.muted=false;if(prefs.volume===0)prefs.volume=defaults.volume;}else prefs.muted=true;updateGain();persist();refreshUI();if(!prefs.muted)play('ui');}
function refreshUI(){if(!root.document)return;root.document.querySelectorAll('[data-sound-toggle]').forEach(b=>{const enabled=!prefs.muted&&prefs.volume>0;b.textContent=enabled?'♪ 音 ON':'♪ 音 OFF';b.setAttribute('aria-pressed',String(enabled));b.setAttribute('aria-label',enabled?'効果音をオフにする':'効果音をオンにする');});const slider=root.document.getElementById('soundvolume'),label=root.document.getElementById('soundlevel');if(slider)slider.value=Math.round(prefs.volume*100);if(label)label.textContent=Math.round(prefs.volume*100)+'%';}
function bindUI(){if(!root.document)return;root.document.querySelectorAll('[data-sound-toggle]').forEach(b=>b.onclick=toggle);const slider=root.document.getElementById('soundvolume');if(slider){slider.oninput=()=>setVolume(Number(slider.value)/100);slider.onchange=()=>play('ui');}refreshUI();}
root.Sfx={play,state,setVolume,toggle,bindUI};
})(typeof globalThis!=='undefined'?globalThis:this);
