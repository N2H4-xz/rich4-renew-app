// Build the optional offline art viewer from the same modules as the board.
// Run from game with: node tools/coast/preview/pack.cjs
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const {zipSync} = require('fflate');
const root = path.resolve(__dirname, '../../../..');
const out = path.join(root,'game/dist/harbor-board');
const release = path.join(root,'game/release');
const coast = 'game/src/ui/coast';
const tools = 'game/tools/coast';
const files = {};
const read = rel => fs.readFileSync(path.join(root,rel));
function list(folder,match){
  return fs.readdirSync(path.join(root,folder)).sort().filter(n=>match.test(n)).map(n=>folder+'/'+n);
}
function publish(relative,bytes){
  const dest = path.join(out,relative);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,bytes);
  files[relative] = bytes;
}
async function build(){
  const images = {};
  for(const key of ['figures','places','terrain']){
    for(const rel of list(coast+'/'+key,/^[a-z0-9-]+\.webp$/)){
      images['.'+rel.slice(coast.length)] = './'+rel;
      publish(rel,read(rel));
    }
  }
  for(const [folder,expected] of [['figures',74],['places',123],['terrain',68]]){
    const actual=Object.keys(images).filter(key=>key.startsWith('./'+folder+'/')).length;
    if(actual!==expected) throw Error('Incomplete '+folder+' artwork: '+actual+' / '+expected);
  }
  for(let i=0;i<12;i++){
    if(!images['./figures/event-'+String(i).padStart(2,'0')+'.webp']) throw Error('Missing pose sheet '+i);
  }
  const bundle = await esbuild.build({
    entryPoints:[path.join(__dirname,'album.ts')],bundle:true,platform:'browser',
    format:'iife',target:'es2020',charset:'utf8',write:false,minify:true,
    plugins:[{
      name:'local-pictures',
      setup(build){
        build.onResolve({filter:/^\.\.\/(decode|mem-tier)$/},()=>({path:path.join(__dirname,'images.ts')}));
        build.onLoad({filter:/[\\/]coast[\\/](figures|places)\.ts$/},({path:src})=>{
          const directory = './'+path.basename(src,'.ts')+'/';
          const mapping = Object.fromEntries(Object.entries(images).filter(([k])=>k.startsWith(directory)));
          const source = fs.readFileSync(src,'utf8');
          const replaced = source.replace(/^const files = import\.meta\.glob.*$/m,
            'const files = '+JSON.stringify(mapping)+';');
          if(source===replaced)throw Error('Missing asset table in '+src);
          return {contents:replaced,loader:'ts'};
        });
      }
    }]
  });
  const html = read(tools+'/preview/album.html').toString()
    .replace('/*STYLE*/',()=>read(tools+'/preview/album.css').toString())
    .replace('/*ALBUM*/',()=>bundle.outputFiles[0].text);
  publish('index.html',Buffer.from(html));
  if(process.argv.includes('--view-only'))return;
  for(const file of [
    'LICENSE',coast+'/figures/joints.json',
    ...list(coast,/^(arrival|construction|dice|estate|figures|flight|markers|motion|pawns|places|scenery|terrain)\.ts$/),
    ...list(tools,/^(README\.md|terrain\.cjs|[a-z]+\.py)$/),
    ...list(tools+'/preview',/^(album\.(ts|html|css)|images\.ts|pack\.cjs)$/),
  ])files[file]=read(file);
  files['使用说明.txt']=Buffer.from([
    '港湾棋盘 · 角色与地图素材',
    '',
    '先完整解压，再用浏览器打开 index.html。查看动作不需要启动游戏或联网。',
    '可选角色和动作，拖动时间轴或按左右方向键逐帧查看。画面两侧箭头调整朝向。',
    '投骰使用固定示例点数展示单骰、双骰和三骰的动作。盖房可切换住宅和旅馆。',
    '切到“状态”可逐一检查 12 人在受伤、住院和坐牢时的 8 个朝向。工程车可选行驶、投骰和拆房。',
    '地图预览为 2304 × 2304 像素。拼合 4 × 4 块高清地表可得到 5184 × 5184 像素底图。',
    '',
    'game/src/ui/coast 下为新增图集、关节数据与相关绘制代码。',
    'game/tools/coast/README.md 记录了制作与重建过程。项目许可证见 LICENSE。',
    '该包仅包含新增的棋盘美术、预览页和相关源码，不含完整游戏、原地图数据、音效或存档。',
  ].join('\r\n'),'utf8');
  fs.mkdirSync(release,{recursive:true});
  const zip = zipSync(files,{level:0});
  fs.writeFileSync(path.join(release,'棋盘角色与地图素材.zip'),zip);
  console.log(Object.keys(images).length,'WebPs,',Object.keys(files).length,'files,',zip.length,'bytes');
}
build().catch(e=>{console.error(e);process.exitCode=1;});
