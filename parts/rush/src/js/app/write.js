/* ---------- Write a line ---------- */
// ls.w: line (what's typed), hints (how many are open), busy, quiet (the learner didn't ask for this run), ran (the line that ran last),
// x (what that gave back), v (the verdict on it), blank (nothing was typed), shown (the verdict is on screen).
// Another tab may have saved lines too, so every change starts from what is in storage now.
let drafts={};const readDrafts=()=>{const t=store('sal-write');if(t)try{const d=JSON.parse(t);drafts=d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch(e){drafts={}}};readDrafts();
const draftOf=i=>typeof drafts[i]==='string'?drafts[i].slice(0,400):'';
const keep=(i,t)=>{readDrafts();if(t.trim())drafts[i]=t;else delete drafts[i];store('sal-write',JSON.stringify(drafts))};
// Phones like to turn quotes into curly ones, and JavaScript can't read those.
const straight=t=>t.replace(/[\u2018\u2019\u201a]/g,"'").replace(/[\u201c\u201d\u201e]/g,'"').replace(/\u00a0/g,' ');
// The scene keeps its own rules, and on top of them come the results of the learner's code.
const asWritten=hook=>(s,dt)=>{
 if(hook)hook(s,dt);const w=ls&&ls.w,ex=w&&WRITE[ls.i],x=w&&w.x;if(!x||x.blocked)return;
 if(x.r){ex.show(s,x.r,dt);if(w.v.word)for(const id of [].concat(ex.at)){const n=s.N[id];n.flag=true;n.note=w.v.word}}else if(ex.crash)ex.crash(s,w.v.word,dt);else for(const id of [].concat(ex.at)){const n=s.N[id];n.fail=1;n.note=w.v.word}
};
// quiet: the first run, when the part opens. It shows on the model what the shop does now, without judging a line nobody asked to run.
async function runWrite(quiet){
 const w=ls.w,ex=WRITE[ls.i],line=straight(w.line);
 if(w.busy&&w.trying===line){if(!quiet&&w.quiet){w.quiet=false;showRun()}return} // already on its way
 const turn=w.turn=(w.turn||0)+1;Object.assign(w,{busy:true,trying:line,quiet:!!quiet});showRun();
 const x=await runLine(ex,line);if(!ls||ls.w!==w||w.turn!==turn)return;
 w.busy=false;w.ran=line;w.v=verdict(ex,x,line);w.x=x;w.blank=!line.trim();w.shown=!w.quiet||w.v.ok;
 for(const n of cur.nodes)n.down=false; // what the last run broke
 const open=sel;buildLesson('live');cur.f={};if(!w.quiet&&!G.play)setPlay(true);
 if(open)select(open);else showRun(!w.quiet);
}
const hintsOf=()=>{const w=ls.w,open=WRITE[ls.i].hints.slice(0,w.hints);
 return open.length?`<ol class="hints">${open.map(h=>`<li>${md(h,'js')}</li>`).join('')}</ol>${w.hints>2&&!LESSONS[ls.i].parts?'<p class="note stuck">Still stuck? The whole line is in the Code part of this lesson'+(lang==='js'?'':', once you pick JavaScript there')+'. Look, come back, and type it yourself.</p>':''}`:''};
// The line as the lesson had it, for a learner who solved it in another way.
const lessonLine=i=>{const code=LANGS.js.code[i];if(!code)return '';const own=WRITE[i].code.split('\n');return code(LESSONS[i].k).split('\n').map(l=>l.replace(/ ¤.*$/,'')).filter(l=>/\w/.test(l)&&!/^\s*(\/\/|import )/.test(l)&&!own.includes(l)).map(l=>l.trim()).join(' ').replace(/^[^}]*\{[^}]*$/,'$& }')}; // with the closing bracket that the lines around the gap have too
const same=(a,b)=>a.replace(/[\s;]|\/\/.*$/g,'')===b.replace(/[\s;]|\/\/.*$/g,'');
function wonBox(){
 const [a,b='']=WRITE[ls.i].win.split('||'),line=lessonLine(ls.i),other=line&&!same(line,ls.w.ran)?`In the lesson, the line was \`${line}\``:'';
 return brief([a,[b,other].filter(Boolean).join(' ')].filter(Boolean).join('||'),ls.i+'win');
}
function verdictBox(){
 const w=ls.w,v=w.v;if(w.busy)return w.quiet?'':'<p class="note">Running your line…</p>';if(!w.shown||!v)return '';
 if(straight(w.line)!==w.ran)return '<p class="note">You changed the line. Run it again to see what it does now.</p>';
 if(w.blank)return '<p><b>There’s no line yet.</b> Type it in the gap, or open a hint.</p>';
 return v.ok?`<p><svg viewBox="0 0 20 20" role="img" aria-label="Done"><path d="M3 10.5l4.5 4.5L17 5.5"/></svg><b>It works.</b></p>${wonBox()}`:`<p><b>${w.x.blocked?'Couldn’t run it.':'Not yet.'}</b> ${md(v.why,'js')}</p>`;
}
function showRun(scroll){
 if(plain()){tellWrite();return}
 const w=ls.w,box=$('wv');if(!box)return;const html=verdictBox();if(box.innerHTML!==html)box.innerHTML=html;box.className='task wv'+(w.busy||!w.shown||straight(w.line)!==w.ran?' idle':w.v.ok?' ok':' no');
 const nx=document.querySelector('[data-nv="1"]'),ok=!!(w.v&&w.v.ok);if(nx)nx.classList.toggle('go',ok);$('wr').setAttribute('aria-disabled',!!w.busy);
 if(scroll)box.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'});
}
// The box holds one line. Of several pasted lines, the comments go first, or they would swallow what comes after them.
const oneLine=t=>t.includes('\n')?t.split('\n').map((l,i,all)=>i<all.length-1?l.replace(/(^|\s)\/\/.*$/,''):l).map(l=>l.trim()).filter(Boolean).join(' '):t;
const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};
function renderWrite(){
 const w=ls.w,ex=WRITE[ls.i],[a,b]=ex.code.split(/^ *\u00a4$/m),pad=/^( *)\u00a4$/m.exec(ex.code)[1].length,L=LANGS.js;
 const lines=t=>t.replace(/^\n|\n$/g,'').split('\n').map(l=>`<span class="cl" style="--in:${l.search(/\S|$/)+2}ch">${hl(l,L)||' '}</span>`).join('');
 requestAnimationFrame(()=>{const t=$('wl'),f=$('wf');if(!t)return;grow(t);f.scrollTop+=t.getBoundingClientRect().top-f.getBoundingClientRect().top-(f.clientHeight-t.offsetHeight)/2;if(!w.seen){w.seen=true;t.scrollIntoView({block:'nearest'})}showRun()}); // the gap in the middle of the listing
 return `<p id="ws">${md(ex.say,'js')}</p>${lang==='js'&&ls.i?'':'<p class="note">This part is always in JavaScript, because your browser can run that for real.</p>'}
 <form id="wf" class="cw"><pre class="code">${lines(a)}</pre><div class="wl" style="--pad:${pad}ch"><textarea id="wl" data-f="wl" rows="1" maxlength="400" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" enterkeyhint="go" placeholder="Type the missing line here" aria-label="The missing line" aria-describedby="ws">${esc(w.line)}</textarea></div><pre class="code">${lines(b)}</pre></form>
 <div class="acts"><button class="btn go" id="wr" form="wf" data-f="wr">Run it</button><button class="btn" data-hint data-f="hint" ${w.hints>2?'hidden':''}>${w.hints?`Hint ${w.hints+1} of 3`:'Give me a hint'}</button></div>
 <div id="wv" class="task wv idle" aria-live="polite"></div>
 <div id="wh" aria-live="polite">${hintsOf()}</div>`;
}
$('pbody').addEventListener('input',e=>{if(e.target.id==='wl'){ls.w.line=oneLine(e.target.value);if(ls.w.line!==e.target.value)e.target.value=ls.w.line;keep(ls.i,ls.w.line);grow(e.target);if(!ls.w.busy)showRun()}});
$('pbody').addEventListener('keydown',e=>{if(e.target.id==='wl'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();runWrite()}});
