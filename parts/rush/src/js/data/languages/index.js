/* ---------- Languages ---------- */
// The same programs in ten languages. The model and the letter's trip never change; only the code and a few explanations do.
// code[lesson](k): the listing. A line can end with ' ¤' and the numbers of the steps that point at it; '*' marks a line the knobs change.
// say: explanations that differ, as 'lesson.step'. w: what a `word` in the lesson text is called here. real: the tools, per lesson.
// val: values beside a step ('lesson.step') that have another name here. sigil: what every variable starts with.
// c: how a comment starts. kw: words to colour. nil: what “nothing” is called. How its server works inside is in RUN.
const abc=(k,q="'")=>['A','B','C','D'].slice(0,k.n).map(x=>q+x+q).join(', ');
const shardList=(k,f)=>['A','B','C','D'].slice(0,k.n).map(f).join(', ');
const LANGS={};
