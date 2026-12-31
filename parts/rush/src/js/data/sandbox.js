/* ---------- Running the learner's line ---------- */
// The code runs for real, in a Web Worker: a separate thread without access to the page, its storage or the network.
// Time in there is virtual. “4 seconds” pass in an instant, but they are measured, so a slow answer still counts as slow.
// Everything in world() and in an exercise's test() is sent to the worker as text, so it can't use anything outside itself.
function world(){
 const post=self.postMessage.bind(self),double={},pipe=new MessageChannel(),wake=[];
 pipe.port1.onmessage=()=>wake.shift()();
 const settle=()=>new Promise(r=>{wake.push(r);pipe.port2.postMessage(0)}); // lets everything that can go on do so
 for(const k of ['fetch','XMLHttpRequest','WebSocket','WebSocketStream','WebTransport','EventSource','importScripts','indexedDB','caches','BroadcastChannel','Worker','SharedWorker','navigator','location','name','origin'])for(let o=self;o;o=Object.getPrototypeOf(o))try{delete o[k]}catch(e){/* some can't be removed */}
 self.addEventListener('unhandledrejection',e=>e.preventDefault());
 let now=0,last=0;const timers=new Map();
 const add=(fn,ms,every,args)=>{timers.set(++last,{at:now+Math.max(0,+ms||0),fn,args,every});return last};
 const later=(fn,ms,...a)=>add(fn,ms,0,a),again=(fn,ms,...a)=>add(fn,ms,Math.max(1,+ms||1),a),stop=id=>{timers.delete(id)};
 const wait=ms=>new Promise(r=>{later(r,ms)});
 const next=()=>{let id=0,t=null;for(const [i,x] of timers)if(!t||x.at<t.at){id=i;t=x}return [id,t]};
 const fire=(id,t)=>{now=Math.max(now,t.at);if(t.every)t.at=now+t.every;else timers.delete(id);t.fn(...t.args)};
 // Moves the clock on until the work is done, or until the limit. Gives {v: the result, err, ms: how long it took, late}.
 // Anything can be thrown, even nothing at all. It always comes out as an error with a message.
 const error=e=>e instanceof Error||e instanceof DOMException?e:new Error(String(e));
 const run=async(start,limit=3e4,own=false)=>{
  const from=now,out={ms:0};let over=false;
  try{Promise.resolve(start()).then(v=>{out.v=v;over=true},e=>{out.err=error(e);over=true})}catch(e){out.err=error(e);return out}
  for(let k=0;k<2e4;k++){await settle();if(over)break;const [id,t]=next();if(!t||t.at>from+limit)break;fire(id,t)}
  if(!over){out.late=true;if(!own)double.stuck=true}out.ms=now-from;return out;
 };
 // Moves the clock to a moment, and does whatever was planned before it.
 const goTo=async at=>{for(let k=0;k<2e4;k++){await settle();const [id,t]=next();if(!t||t.at>at)break;fire(id,t)}now=Math.max(now,at)};
 const BASE=Date.UTC(2026,0,5,9),Clock=class extends Date{constructor(...a){if(a.length)super(...a);else super(BASE+now)}static now(){return BASE+now}};
 const signal={
  timeout:ms=>{if(!(Number.isInteger(ms)&&ms>=0&&ms<2**32))throw new TypeError('AbortSignal.timeout needs a whole number of milliseconds');const c=new AbortController();later(()=>c.abort(new DOMException('The operation timed out.','TimeoutError')),ms);return c.signal},
  abort:r=>AbortSignal.abort(r),any:list=>AbortSignal.any(list)};
 const say=e=>{const x=error(e);return {name:String(x.name).slice(0,60),message:String(x.message).slice(0,200)}};
 const plain=x=>{try{return JSON.stringify(x)}catch(e){return undefined}},thenable=x=>!!x&&typeof x.then==='function';
 // Express takes a time in milliseconds, or as text such as '1h'.
 const ms=t=>{if(typeof t==='number')return t;const m=/^\s*(\d+(?:\.\d+)?)\s*(ms|s|sec|m|min|h|hr|hour|d|day)?s?\s*$/i.exec(t||'');return m?m[1]*({s:1e3,sec:1e3,m:6e4,min:6e4,h:36e5,hr:36e5,hour:36e5,d:864e5,day:864e5}[(m[2]||'').toLowerCase()]||1):null};
 // A small Express: keeps the routes, and calls them with stand-ins for the request and the answer.
 const server=()=>{
  const routes={},before=[],app={use:f=>{if(typeof f==='function')before.push(f);return app},listen:(p,f)=>{if(f)later(f,0);return app}};
  for(const m of ['get','post','put','delete'])app[m]=(p,...h)=>{routes[m+' '+p]=h;return app};
  const call=(route,req)=>{
   const out={headers:{}},t0=now;let done;const ended=new Promise(r=>{done=r});
   const end=more=>{if(out.sent){double.twice='answer';return res}Object.assign(out,more,{sent:true,ms:now-t0});done();return res};
   const early=()=>{if(out.begun)throw new Error('Cannot set headers after they are sent to the client')}; // writeHead sends the headers at once
   const set=(k,v)=>{early();if(k&&typeof k==='object')for(const x in k)set(x,k[x]);else out.headers[String(k).toLowerCase()]=String(v);return res};
   const cookie=(k,v,o)=>{early();(out.cookies=out.cookies||{})[k]=String(v);out.cookie=o||{};return res};
   const status=c=>{if(!(Number.isInteger(c)&&c>=100&&c<=999))throw new TypeError(`Invalid status code: ${plain(c)}. Status code must be ${typeof c==='string'?'a number, not text':'a whole number from 100 to 999'}`);out.status=c;return res};
   const body=x=>{early();return end({body:plain(x),promise:thenable(x)})};
   const res={set,header:set,setHeader:set,append:set,cookie,type:()=>res,status,json:body,send:body,end:x=>x==null||typeof x==='function'?out.sent?res:end({}):end({body:plain(x)}), // a second end() without anything in it does no harm
    sendStatus:c=>{status(c);early();return end({})},redirect:(a,b)=>{const c=typeof a==='number';status(c?a:302);set('Location',c?b:a);return end({})},location:u=>set('Location',u),vary:v=>set('Vary',v),clearCookie:k=>cookie(k,''),jsonp:x=>res.json(x),writeHead:(c,...h)=>{early();out.status=Number(c);const o=h[h.length-1];if(o&&typeof o==='object')set(o);out.begun=true;return res},get statusCode(){return out.status||200},set statusCode(c){out.status=Number(c)},get headersSent(){return !!(out.sent||out.begun)},sendFile:(f,o)=>{early();if(typeof f!=='string')throw new TypeError('path must be a string to res.sendFile');if(!(o&&o.root)&&!/^([/\\]|[a-z]:)/i.test(f))throw new TypeError('path must be absolute or specify root to res.sendFile');if(o&&o.headers)set(o.headers);const age=ms(o&&o.maxAge);if(age!=null&&!('cache-control' in out.headers))set('Cache-Control','public, max-age='+Math.floor(age/1000));return end({file:(o&&o.root?o.root+'/':'')+f})}};
   const rq={params:{},query:{},headers:{},cookies:{},body:{},ip:'203.0.113.7',get:()=>undefined,...req};
   const said=e=>e&&[e.status,e.statusCode].find(c=>c>=400&&c<600); // an error that knows which status it wants, as in Express 5
   // Middleware first, then the route: each one goes on only if the one before called next().
   const all=async()=>{for(const h of [...before,...(routes[route]||[])]){let on=false;try{await h(rq,res,e=>{if(e&&e!=='route')res.sendStatus(said(e)||500);else{if(on)double.twice='next';on=true}})}catch(e){if(out.sent||!said(e))throw e;res.sendStatus(said(e))}if(!on)break}out.through=true;await ended}; // an answer may still come after the function has returned
   const start=()=>{const work=all();work.catch(e=>{if(out.sent&&!double.after)double.after=say(e)});return Promise.race([ended,work])}; // the visitor has the answer, and then the program stops with an error
   return run(start,1e4,true).then(r=>{if(r.late&&!out.sent&&!out.through)double.stuck=true;return {...out,err:r.err,ms:out.ms!=null?out.ms:r.ms,none:!out.sent}});
  };
  return {app,express:Object.assign(()=>app,{json:()=>()=>{}}),call};
 };
 let seed=7;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 Math.random=random; // the same line always gets the same verdict
 // Asking a list for number “NaN” or “undefined” means that the sum between the brackets went wrong.
 const seen={nan:false};for(const k of ['NaN','undefined'])Object.defineProperty(Array.prototype,k,{configurable:true,get(){seen.nan=true;return undefined}});
 return {post,say,double,w:{seen,now:()=>now,wait,run,goTo,later,server,say,random,signal},names:{setTimeout:later,setInterval:again,clearTimeout:stop,clearInterval:stop,Date:Clock,performance:{now:()=>now},AbortSignal:signal,
  self:undefined,globalThis:undefined,postMessage:undefined,fetch:undefined,close:undefined,console:new Proxy({},{get:()=>()=>{}})}};
}
const HIDDEN='setTimeout setInterval clearTimeout clearInterval Date performance AbortSignal self globalThis postMessage fetch close console';
// Puts the line into the program and runs the exercise's test on it. The answer is one of
// {r, twice, after, stuck}: what the test measured, whether a request was answered or passed on two times, an error that came after the answer, and whether something waited for ever, {err}: it crashed, {syntax}: it isn't JavaScript, {endless}: it never finished,
// {blocked}: this browser gave us no worker, {stopped}: a newer run took over.
let runner=null;
function runLine(ex,line){
 if(runner)runner.stop();
 return new Promise(done=>{
  const code=ex.code.replace(/^import .*$/gm,'').replace(/^( *)¤$/m,(m,i)=>i+line+'\n'),names=[...new Set(`${HIDDEN} ${ex.uses||''}`.trim().split(/\s+/))];
  const text=`"use strict";const {post,say,double,w,names}=(${world})();const test=${ex.test};
const make=stand=>{const {${names.join(',')}}={...names,...stand};{
${code}
;return ${ex.out}}};
self.onmessage=()=>{self.onmessage=null;test(w,make).then(r=>post({...double,r:JSON.stringify(r,(k,v)=>typeof v==='string'?v.slice(0,200):v)}),e=>post({err:say(e)}))};post('ready');`;
  let wk,url,clock,over=false;
  const end=x=>{if(over)return;over=true;clearTimeout(clock);if(wk)wk.terminate();URL.revokeObjectURL(url);runner=null;done(x)};
  runner={stop:()=>end({stopped:true})};
  try{url=URL.createObjectURL(new Blob([text],{type:'text/javascript'}));wk=new Worker(url)}catch(e){end({blocked:true});return}
  clock=setTimeout(()=>end({blocked:true}),1e4);
  wk.onerror=e=>{
   if(e.preventDefault)e.preventDefault();const m=e.message||'';
   end(!m?{blocked:true}:/SyntaxError/.test(m)?{syntax:m.replace(/^.*?SyntaxError: /,'').slice(0,200)}:{err:{name:'Error',message:m.replace(/^Uncaught (\w*Error: )?/,'').slice(0,200)}});
  };
  wk.onmessage=e=>{
   if(e.data==='ready'){clearTimeout(clock);clock=setTimeout(()=>end({endless:true}),2000);wk.postMessage(0)}
   else end(e.data&&e.data.r?{...e.data,r:JSON.parse(e.data.r)}:e.data||{});
  };
 });
}
