/* ---------- Write a line ---------- */
// ls.w: line (what's typed), hints (how many are open), busy, x (what the last run gave back), v (the verdict on it), blank (nothing was typed).
const drafts=(()=>{try{return JSON.parse(store('sal-write')||'{}')||{}}catch(e){return {}}})();
const draftOf=i=>typeof drafts[i]==='string'?drafts[i]:'';
// Phones like to turn quotes into curly ones, and JavaScript can't read those.
const straight=t=>t.replace(/[\u2018\u2019\u201a]/g,"'").replace(/[\u201c\u201d\u201e]/g,'"').replace(/\u00a0/g,' ');
// The scene keeps its own rules, and on top of them come the results of the learner's code.
const asWritten=hook=>(s,dt)=>{
 if(hook)hook(s,dt);const w=ls&&ls.w,ex=w&&WRITE[ls.i],x=w&&w.x;if(!x||x.blocked)return;
 if(x.r)ex.show(s,x.r,dt);else if(ex.crash)ex.crash(s,w.v.word,dt);else{const n=s.N[ex.at];n.fail=1;n.note=w.v.word}
};
async function runWrite(quiet){
 const w=ls.w,ex=WRITE[ls.i];if(w.busy)return;w.busy=true;if(!quiet)showRun();
 const line=straight(w.line),x=await runLine(ex,line);w.busy=false;if(!ls||ls.w!==w||x.stopped)return;
 w.v=verdict(ex,x);w.x=x;w.blank=!line.trim();w.shown=!quiet||!w.blank;
 if(!w.blank){drafts[ls.i]=w.line;store('sal-write',JSON.stringify(drafts))}
 for(const n of cur.nodes)n.down=false; // what the last run broke
 buildLesson('live');cur.f={};if(!quiet&&!G.play)setPlay(true);
 showRun(!quiet);
}
const hintsOf=()=>{const w=ls.w,open=WRITE[ls.i].hints.slice(0,w.hints);
 return open.length?`<ol class="hints">${open.map(h=>`<li>${md(h,'js')}</li>`).join('')}</ol>${w.hints>2&&!LESSONS[ls.i].parts?'<p class="note stuck">Still stuck? The whole line is in the Code part of this lesson. Look, come back, and type it yourself.</p>':''}`:''};
function verdictBox(){
 const w=ls.w,ex=WRITE[ls.i],v=w.v;if(w.busy)return '<p class="note">Running your line…</p>';if(!w.shown||!v)return '';
 if(w.blank)return '<p><b>There’s no line yet.</b> Type it in the gap, or open a hint.</p>';
 return v.ok?`<p><svg viewBox="0 0 20 20" role="img" aria-label="Done"><path d="M3 10.5l4.5 4.5L17 5.5"/></svg><b>It works.</b></p>${brief(ex.win,ls.i+'win')}`:`<p><b>${w.x.blocked?'Couldn’t run it.':'Not yet.'}</b> ${md(v.why,'js')}</p>`;
}
function showRun(scroll){
 const w=ls.w,box=$('wv');if(!box)return;box.innerHTML=verdictBox();box.className='task wv'+(w.busy||!w.shown?' idle':w.v&&w.v.ok?' ok':' no');
 const nx=document.querySelector('[data-nv="1"]'),ok=!!(w.v&&w.v.ok&&w.shown);if(nx)nx.classList.toggle('go',ok);$('wr').setAttribute('aria-disabled',!!w.busy);
 if(scroll)box.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'});
}
const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};
function renderWrite(){
 const w=ls.w,ex=WRITE[ls.i],[a,b]=ex.code.split(/^ *\u00a4$/m),pad=/^( *)\u00a4$/m.exec(ex.code)[1].length,L=LANGS.js;
 const lines=t=>t.replace(/^\n|\n$/g,'').split('\n').map(l=>`<span class="cl" style="--in:${l.search(/\S|$/)+2}ch">${hl(l,L)||' '}</span>`).join('');
 requestAnimationFrame(()=>{const t=$('wl');if(t){grow(t);showRun()}});
 return `<p>${md(ex.say,'js')}</p>${lang==='js'&&ls.i?'':'<p class="note">This part is always in JavaScript, because your browser can run that for real.</p>'}
 <form id="wf" class="cw"><pre class="code">${lines(a)}</pre><div class="wl" style="--pad:${pad}ch"><textarea id="wl" data-f="wl" rows="1" maxlength="400" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" enterkeyhint="go" placeholder="Type the missing line here" aria-label="The missing line">${esc(w.line)}</textarea></div><pre class="code">${lines(b)}</pre></form>
 <div class="acts"><button class="btn go" id="wr" form="wf" data-f="wr">Run it</button><button class="btn" data-hint data-f="hint" ${w.hints>2?'hidden':''}>${w.hints?`Hint ${w.hints+1} of 3`:'Give me a hint'}</button></div>
 <div id="wh" aria-live="polite">${hintsOf()}</div>
 <div id="wv" class="task wv idle" aria-live="polite"></div>`;
}
$('pbody').addEventListener('input',e=>{if(e.target.id==='wl'){ls.w.line=e.target.value.replace(/\n/g,' ');if(ls.w.line!==e.target.value)e.target.value=ls.w.line;grow(e.target)}});
$('pbody').addEventListener('keydown',e=>{if(e.target.id==='wl'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();runWrite()}});
