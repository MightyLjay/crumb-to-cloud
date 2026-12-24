let setTraffic=()=>{},setAuto=()=>{},select=()=>{},renderChips=()=>{},fireEvent=()=>{};
const msgEl=$('msg');

const hush=()=>{$('log').textContent=''}; // messages about the screen you leave
function log(t){const L=$('log');if(L.lastChild&&L.lastChild.textContent===t)return;const d=document.createElement('div');d.textContent=t;L.appendChild(d);while(L.children.length>3)L.firstChild.remove();setTimeout(()=>d.remove(),7000)}
function spike(s){s.spikeEnd=s.t+15;log('Traffic spike: 5× for 15 s')}
