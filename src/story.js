// The story of Crumb: thirteen chapters, a baker's dozen. Every lesson of all three places has its spot in exactly one of them.
// learn: [place, lesson] in the order you do them.   play: something to do with your hands. `won` says how we know it is done.

export const CHAPTERS = [
  { title: 'The first order', topic: 'How the web works', say: 'Someone taps “order” on a phone. Follow that order to the bakery and back.',
    learn: [['shop', 'web'], ['town', 'lesson-1']], play: { name: 'Put the trip in order', href: './shop/#game-web', won: ['bread', 'web'] } },
  { title: 'A menu in the window', topic: 'HTML', say: 'Nobody knows what Crumb sells. Write a menu that people and browsers can read.',
    learn: [['shop', 'html'], ['kitchen', 'html']], play: { name: 'Unscramble the page', href: './shop/#game-html', won: ['bread', 'html'] } },
  { title: 'Fresh paint', topic: 'CSS', say: 'The menu works, but it looks grey. Give Crumb its colours, and put everything in its place.',
    learn: [['shop', 'css'], ['kitchen', 'css']], play: { name: 'Loaves on plates', href: './shop/#game-css', won: ['bread', 'css'] } },
  { title: 'The mixer runs', topic: 'JavaScript', say: 'The page just sits there. Make it do something when you press a button, like a mixer.',
    learn: [['shop', 'js'], ['kitchen', 'js']], play: { name: 'Program the baker robot', href: './shop/#game-js', won: ['bread', 'js'] } },
  { title: 'The right tin', topic: 'TypeScript', say: 'A star does not fit in a round tin. Find that out before you bake, not after.',
    learn: [['shop', 'ts'], ['kitchen', 'ts']], play: { name: 'Catch the bug', href: './shop/#game-ts', won: ['bread', 'ts'] } },
  { title: 'Through the hatch', topic: 'Servers', say: 'Orders now come in at the hatch. Someone in the kitchen has to read each one and answer.',
    learn: [['shop', 'server'], ['kitchen', 'http'], ['kitchen', 'node']], play: { name: 'You are the server', href: './shop/#game-server', won: ['bread', 'server'] } },
  { title: 'A drawer for everything', topic: 'Databases', say: 'Flour, prices, customers: nobody can remember it all. Give every fact its own drawer.',
    learn: [['shop', 'sql'], ['kitchen', 'sql'], ['town', 'lesson-11']], play: { name: 'Who took the last rye?', href: './shop/#game-sql', won: ['bread', 'sql'] } },
  { title: 'One mould, many muffins', topic: 'React', say: 'You make the same card for every bread. Make one mould, and use it again and again.',
    learn: [['shop', 'ship'], ['kitchen', 'react']], play: { name: 'Cards that redraw themselves', href: './shop/#comp', won: ['been', 'cards'] } },
  { title: 'Never lose a recipe', topic: 'Git and testing', say: 'Yesterday’s recipe was better, and now it is gone. Save every version, and taste before you serve.',
    learn: [['kitchen', 'git'], ['kitchen', 'test']], play: { name: 'Ship it from the terminal', href: './shop/#game-ship', won: ['bread', 'ship'] } },
  { title: 'Open to everyone', topic: 'Going live', say: 'Until now only you could see Crumb. Put it online: quick to load, and easy to use for everybody.',
    learn: [['kitchen', 'deploy'], ['kitchen', 'perf'], ['kitchen', 'hero']], play: { name: 'Open the shop', href: './town/#build-1', won: ['build', 1] } },
  { title: 'A queue round the corner', topic: 'Many visitors', say: 'Crumb is in the news, and one counter is not enough. Add help where it is busiest.',
    learn: [['town', 'lesson-2'], ['town', 'lesson-3'], ['town', 'lesson-4'], ['town', 'lesson-5']], play: { name: 'Sale day', href: './town/#build-2', won: ['build', 2] } },
  { title: 'Lock up at night', topic: 'Staying safe', say: 'Crumb now knows names and orders. Make sure only the right person opens each door.',
    learn: [['kitchen', 'auth'], ['kitchen', 'sec'], ['town', 'lesson-10'], ['town', 'lesson-12']], play: { name: 'Stop the greedy robot', href: './town/#lesson-12-change', won: ['been', 'robot'] } },
  { title: 'The whole town', topic: 'Big systems', say: 'Thousands of orders a minute, and something always breaks. Build a Crumb that keeps going.',
    learn: [['town', 'lesson-6'], ['town', 'lesson-7'], ['town', 'lesson-8'], ['town', 'lesson-9']], play: { name: 'Nothing may stop it', href: './town/#build-5', won: ['build', 5] } },
];
/** All lessons in the order of the story: [place, lesson]. */
export const ORDER = CHAPTERS.flatMap((c) => c.learn);
