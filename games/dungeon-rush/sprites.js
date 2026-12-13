// Each cell is one pixel. All actors share the same feet anchor.
const ink = '#100e20';
const palette = {
  '#':ink, w:'#fff5cf', W:'#fff', s:'#aac0d3', S:'#5b6788', d:'#303456',
  y:'#ffcf54', Y:'#fff9a0', o:'#d67b2d', b:'#854139', B:'#492737',
  r:'#f54140', R:'#a31939', p:'#ff8b74', c:'#4ae5ff', C:'#228ebd',
  u:'#4158bf', U:'#273273', v:'#af80ff', V:'#653ab7', a:'#eecbff',
  g:'#6bedb2', G:'#199680', m:'#125569', t:'#ffd2a1', T:'#c87a64',
  f:'#ec7193', F:'#a73461', h:'#803e8b'
};
export const colors = ['#ff825e','#86c6ff','#64efba'];
const maps = {
  brood:[
    '....##..##....','...#gg##Gg#...','..#ggGggggG#..','.#ggwggGGgGm#.',
    '.#gGGGgGGgGm#.','#gG###GG###Gm#','#gG#y#GG#y#Gm#','#gGGGgGGGggmm#',
    '.#GmGGggGmmG#.','..#mmGmmGmm#..','.#Gm######mG#.','.#G#......#G#.'
  ],
  wisp:[
    '.......c.....','..c...cc.....','..cc.ccC..c..','..CccWccccc..',
    '.cCWcccWcCC..','.cCc####cCu..','.cC#Y##Y#Cu..','..u######uu..',
    '...uCCCCuu...','....uuuu.....','....c..C.....'
  ],
  brute:[
    '...#..#####..#...','..#w##SSsSS##w#..','..#swSddSddSws#..','...#sSssssssS#...',
    '..##SS#r##r#SS##.','.#SS#dd####dd#SS#','#ssSS#swssws#SSss#','#SSdd#BooooB#ddSS#',
    '#ddSS#bbYYbb#SSdd#','.#SS##BboobB##SS#.','.#dd#SSddddSS#dd#.','..##SSSS##SSSS##..',
    '...#ddd#..#ddd#...','...#####..#####...'
  ],
  queen:[
    '.........#.....#.........','...#...##g#####g##...#...','..#G#.#GgGGGGGGGgG#.#G#..',
    '..#mg#GgggwgggggGmG#gm#..','..#mGggwggggGGGGGGGGGm#..','...#ggggggGGGGGGGmmmm#...',
    '.##GggGGGGGggggGGGGGmG##.','#gg#GGG###GGGGG###GGG#gg#','#GmG#G#YyY#GGG#YyY#G#GmG#',
    '#m#Gm#G###G###G###G#mG#m#','.#G#G#GgG##YYY##GgG#G#G#.','#Gm#GG#GGG#####GGG#GG#mG#',
    '#m#.##m#mmgGGGgmm#m##.#m#','##.#G#G#ww#####ww#G#G#.##','..#gm#.##w#...#w##.#mg#..',
    '..#m#..#G##...##G#..#m#..','..##..#gm#.....#mg#..##..','......###.......###......'
  ],
  golem:[
    '....o.....yy....o....','...#o#..#oyyo#.#o#...','..#Syo##SSooSS#oyS#..',
    '..#sSSdsssssssSdSs#..','...#SSSSSSSSSSSSS#...','..##Sd#########dS##..',
    '.#ss#d#yyo#oyy#d#ss#.','#sSSS#d#######d#SSSs#','#SSdSd#ddddddd#dSdSS#',
    '#Sood#SSSoooSSS#dooS#','#dyo#dSSoyYyoSSd#oyd#','#SSd#SdoYWWWYodS#dSS#',
    '#sdS#SdoYWYWYodS#Sds#','#SSS#dSSoyYyoSSd#SSS#','#ddS##SSSoooSSS##Sdd#',
    '.###.#dSSSSSSSd#.###.','....#SSdd###ddSS#....','....#doyd#.#dyod#....',
    '...#SSSSS#.#SSSSS#...','...#######.#######...'
  ],
  warrior: [
    '..........######.....',
    '........##pprrrr#....',
    '.......#prrrR###R#...',
    '.......#rrR##...#....',
    '.....###oo####.......',
    '....#wswsssssS#......',
    '...#wswssssssSS#.....',
    '...#wsyssssssSS#..#..',
    '...#wsyyyyyyyyy#.#w#.',
    '...#sSo#######S#.#w#.',
    '...#sSo#c##c##S#.#w#.',
    '...#SSo######S#..#s#.',
    '..#r##SssSSSS##..#s#.',
    '.#rR#rrryyrrr#S##ys#.',
    '.#####RrooRR#ssS#oyy#',
    '#wyyyyysSSss#SSS#bo#.',
    '#yrpprysoyosS###.#b#.',
    '#yrryrYdSSSdd#...###.',
    '.#yrroSs###ss#.......',
    '..#yo#SS#.#SSS#......',
    '...######.#####......'
  ],
  mage: [
    '.........###.........',
    '........#avv##.......',
    '.......#avvVuu##.....',
    '......#avvVuU###.....',
    '.....#avvvVuU#....#..',
    '.....#vvvVVuU#...#c#.',
    '....#yyyyyyoUU#.#cWc#',
    '..##aavvvvVVoU###cCc#',
    '.#avvVVVVVuuuuU#o#C#o',
    '..###UU#####U###oyyo#',
    '....#u##Y##Y#V#..#o#.',
    '....#V#######u#..#b#.',
    '...#auuVVVVuuU##.#o#.',
    '...#VVvvycyvv#vv#ys#.',
    '..#vV#uUyoyUu#uV#to#.',
    '..#U#t#uoyoUuu###.b#.',
    '..###B#VoyoUuuU#.#b#.',
    '....#vVVoyouuuU#.#b#.',
    '...#avVVyoyVuuuU##b#.',
    '...#yyyyyyyyyyyo####.',
    '....#####..####......'
  ],
  healer: [
    '.......#######.......',
    '......#wWWWwws#......',
    '.....#wWWwwwwss#.....',
    '....#wWWwwgwwsss#....',
    '....#wWwwgGgwwss#..#.',
    '...#wWwwwGmGwwss#.#y#',
    '...#wWwyyooooyys##yg#',
    '...#wwyGB###BBoy#ogYy',
    '...#wsG#tTTttt#G##yg#',
    '...#ssG#t#tt#t#G#.#o#',
    '...#sSG#t#tt#t#m#.#b#',
    '..#sSSm#TttttT#m#.#o#',
    '..#sS#Gg#####Gm#..#b#',
    '..#S#wsggGyGgGs###ys#',
    '..##wws#GymG#wws#to#.',
    '..#wss#GyogmG#sS##b#.',
    '..#stT#GywgGm#S#.#o#.',
    '...###wGywgGms#..#b#.',
    '....#wwGywgGmss#.#b#.',
    '...#wsgyyyyyyGss####.',
    '....#####..####......'
  ],
  thief: [
    '.........#####.......',
    '.......##fffFF#......',
    '......#pfFFhhd#......',
    '.....#pfFhdddd##.....',
    '....#ffFhdddddSS#....',
    '...#ffFhdddddddS#....',
    '...#fFhddSSSSSSdd#...',
    '...#FhdSSd######d#...',
    '...#hdSd##v###v#d#...',
    '...#ddd#########d#...',
    '..##dd#FffffffF##..#.',
    '.#ffFFF#FFhhhF##..#w#',
    '.##F###d#####dd#.#ws#',
    '...#hS#dSddd#SS##ws#.',
    '.#.#d##ddShd##d#yo#..',
    '#w#B#byyyyoyyd##b#...',
    '.#ss#dddhhddd#..#....',
    '..#yo#d#####d#.......',
    '...##SS#..#SSS#......',
    '....####..#####......'
  ],
  engineer: [
    '.......#####.........',
    '.....##yYyooy##......',
    '....#YyyYyooyyo#.....',
    '...#YyyyYyooyyoo#....',
    '...#yyyyyyooyyoo#....',
    '..#YYYYyyyyyyyyoo#...',
    '...#Bb#####b####....#',
    '...#B#cWcc#o#Wc#..#s#',
    '...#B#CccC#o#cC#.#ws#',
    '...#bT####tt###..#sS#',
    '...#bBoobbbboB#.#sS#.',
    '..##BoobooobbB###S#..',
    '..#y##bbbbbB##yo#o#..',
    '..#oo#ddooyd#yo#b#...',
    '..#bT#Sddydd####.....',
    '...###oyyyoob#.......',
    '....#SSdddddS#.......',
    '....#SSS###SS#.......',
    '....#bbb#.#bbb#......',
    '....#####.#####......'
  ],
  slime: [
    '.....#####.....','...##pffFF##...','..#paafpfFhF#..','.#fpfffffFFh#..',
    '.#fff#fff#FhF#.','#ffFf#fff#FhF#.', '#fFFfffffFFhh#.', '.#FhhFFFFhhh#..','..##########...'
  ],
  skull: [
    '....######....','..##wwwwss##..','.#wwwwwssssS#.','.#wwswwsSssS#.',
    '.#w###s####S#.','.#s#r#s#r##S#.','..#sss#ssSS#..','...#w#w#sS#...',
    '..#V######V#..','.#vVVoyoVVuu#.','.#VVuuUuuuuU#.','..##UU##UU##..'
  ],
  bat: [
    '#...............#','#V#..#.....#..#V#','#vv##V#####V##vv#','#vVvvVvvvvvVvvVv#',
    '.#VhVu#vvv#uVhV#.', '.#h#VuYuuuYuV#h#.','..#.#uuuuuUu#.#..','.....#wUUUw#.....','......#####......'
  ],
  boss: [
    '.....#....#....#.....','..#..yy..yYy..yy..#..','.#s#.yoyyyyyyyoy.#s#.',
    '.#sS#yyyooroooyy#Ss#.','.#ws#oooyyryyooo#sw#.','..#ws##SSSSSSS##sw#..',
    '...#S#Sswwwwwss#S#...','....#wswwwwwwsss#....','....#wsSsswssSSs#....',
    '...##s####s####S##...', '..#R#s#rr#s#rr#S#R#..','..#r#SsSS###SSsS#r#..',
    '.#rR##s#s#s#s#s##Rr#.','.#RRR###########RRR#.','#oo#RRRRoyyyoRRRR#oo#',
    '#ysS#BB#yrpry#BB#Ssy#','#SSS#dS#oyyyo#Sd#SSS#','.###B#dSSSSSSSd#B###.',
    '.#RB#BBoyyyyyoBB#BR#.','#RB#B#dSSdddSSd#B#BR#','#B#..#SSS###SSS#..#B#',
    '.#...#####.#####...#.'
  ],
  chest: [
    '..############..','.#yoyyYYYYyyoy#.','#yooboooooobooy#','#yobboooooobboy#',
    '#yyyyyyyyyyyyyy#','#BBbbb#yy#bbbBB#','#yobbb#yo#bbboy#','#yobbbbbbbbbboy#','#yyyyooooooooyy#','################'
  ],
  grave:['...###...','..#wsS#..','.##wsS##.','#wwwwwss#','#SSssSSS#','.##ssS##.','..#ssS#..','..#ssS#..','.######..']
};
const cache = new Map();
export function sprite(c, name, x, y, scale = 1, flip = false, flash = false) {
  const key = name + flash;
  if (!cache.has(key)) {
    const rows = maps[name];
    const image = document.createElement('canvas');
    image.width = Math.max(...rows.map(row => row.length));
    image.height = rows.length;
    const ctx = image.getContext('2d');
    rows.forEach((row,j) => [...row].forEach((cell,i) => {
      if (cell === '.') return;
      ctx.fillStyle = flash && cell !== '#' ? '#fff' : palette[cell];
      ctx.fillRect(i,j,1,1);
    }));
    cache.set(key,image);
  }
  const image = cache.get(key);
  c.save();
  c.translate(Math.round(x),Math.round(y));
  c.scale(flip ? -scale : scale,scale);
  c.drawImage(image,-Math.floor(image.width/2),-image.height);
  c.restore();
}
