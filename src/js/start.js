const $=i=>document.getElementById(i);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=n=>{if(!isFinite(n))return '∞';n=Math.max(0,n);if(n<1000)return String(Math.round(n));if(n<1e6)return (n/1e3).toFixed(n<1e4?1:0).replace(/\.0$/,'')+'k';return (n/1e6).toFixed(n<1e7?1:0).replace(/\.0$/,'')+'M'};
const fms=ms=>ms<1000?Math.round(ms)+' ms':(ms/1000).toFixed(1)+' s';
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
