// Famelack 全球直播 v1.0.0（i短剧 idj1 版，天天更新）
// 数据源：Famelack 官方公开数据集 famelack/famelack-data（raw.githubusercontent.com），频道表每次打开实时拉取（缓存≤10分钟），不硬编码全量频道。
// 已过滤仅 YouTube 嵌入频道；上游标地区受限（isGeoBlocked）的频道排后面并标注「地区受限·需代理」。
// 只播公开内容，不破解付费/VIP/DRM/登录。播放内核保持「自动」。详情线路名带 v1.0.0 才是新版。
const NAME='Famelack 全球直播';
const VER='v1.0.0';
const BASE='https://raw.githubusercontent.com/famelack/famelack-data/main/tv/';
const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const TTL=10*60*1000;
const CATS=[
 {id:'countries/cn',name:'中国'},{id:'countries/hk',name:'香港'},{id:'countries/tw',name:'台湾'},
 {id:'countries/jp',name:'日本'},{id:'countries/kr',name:'韩国'},
 {id:'categories/news',name:'新闻'},{id:'categories/sports',name:'体育'},
 {id:'categories/movies',name:'电影'},{id:'categories/kids',name:'儿童'},
 {id:'categories/documentary',name:'纪录'},{id:'categories/entertainment',name:'娱乐'}];
const SEARCH_FILES=['countries/cn','countries/hk','countries/tw','countries/kr','categories/news','categories/sports','categories/movies'];
const MAIN_RE=/CCTV|CGTN|凤凰|鳳凰|港台|RTHK|翡翠|明珠|ViuTV|HOY|央视|卫视|衛視|BBC|CNN|NHK|KBS|MBC|SBS/i;
function clean(s){return String(s==null?'':s).replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();}
function cacheKey(s){let h=5381;const str=String(s);
 for(let i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))>>>0;
 return 'famelack_c1_'+h.toString(36)+'_'+str.length;}
async function cached(k,loader){let hit=null;
 try{const c=host.storage.get(cacheKey(k));if(c){const o=typeof c==='string'?JSON.parse(c):c;
  if(o&&o.data!==undefined)hit=o;}}catch(e){}
 if(hit&&Date.now()-hit.t<TTL)return hit.data;
 try{const d=await loader();
  try{host.storage.set(cacheKey(k),JSON.stringify({t:Date.now(),data:d}));}catch(e){}
  return d;}
 catch(e){if(hit)return hit.data;throw e;}}
async function httpText(url,opts){opts=opts||{};
 const req={url:url,method:'GET',timeout:opts.timeout||20000,
  headers:{'User-Agent':UA,'Accept':'*/*'}};
 const r=await __reqFallback(req);
 const b=(r&&(r.body!==undefined?r.body:(r.text!==undefined?r.text:r.data)))||'';
 return {status:Number(r&&r.status)||0,body:typeof b==='string'?b:JSON.stringify(b)};}
function badPort(url){const m=String(url).match(/^https?:\/\/[^/:]+:(\d+)(\/|$)/i);
 return m&&m[1]!=='443'&&m[1]!=='80';}
function hostOf(u){const m=String(u).match(/^https?:\/\/([^\/:]+)/i);return m?m[1]:'';}
function streamsOf(x){const s=(x&&x.sources&&x.sources.streams)||[];
 return (Array.isArray(s)?s:[]).filter(function(u){
  return typeof u==='string'&&/^https?:\/\//i.test(u)&&!badPort(u)&&
   !/youtube|youtu\.be/i.test(u);}).slice(0,4);}
function usable(x){if(!x||!x.name||!streamsOf(x).length)return false;
 if(/support|donate|advert|广告|支持作者/i.test(x.name))return false;return true;}
async function loadFile(file){return cached('file:'+file,async function(){
 const r=await httpText(BASE+file+'.json');
 if(r.status===429)throw host.error('E_NETWORK',NAME+' 数据源限流（HTTP 429），稍后再试');
 if(r.status<200||r.status>=300)throw host.error('E_NETWORK',NAME+' 频道表拉取失败 HTTP '+r.status+'，稍后再试');
 let arr=[];try{arr=JSON.parse(r.body);}catch(e){}
 if(!Array.isArray(arr))arr=[];
 return arr.filter(usable).map(function(x){return {
  nanoid:String(x.nanoid||''),name:clean(x.name),country:String(x.country||''),
  geo:!!x.isGeoBlocked,streams:streamsOf(x)};})
  .filter(function(x){return x.nanoid&&x.name;});});}
function sortChannels(list){return list.slice().sort(function(a,b){
 const am=MAIN_RE.test(a.name)?0:1,bm=MAIN_RE.test(b.name)?0:1;
 if(am!==bm)return am-bm;
 if(a.geo!==b.geo)return a.geo?1:-1;
 return a.name<b.name?-1:(a.name>b.name?1:0);});}
function toItem(file,x){return {id:file+'|'+x.nanoid,title:x.name,cover:'',
 author:'Famelack',desc:(x.country?('国家/地区 '+x.country.toUpperCase()+' · '):'')+
  x.streams.length+' 条线路'+(x.geo?' · 地区受限，需代理':''),
 tags:x.geo?['地区受限·需代理']:[],
 remarks:'直播 · '+x.streams.length+'线'+(x.geo?' · 地区受限·需代理':'')};}
function pageArg(a){return Math.max(1,Number(a&&a.page)||1);}
function catArg(a){let cid=String((a&&a.id)||CATS[0].id);
 const f=(a&&Array.isArray(a.filters))?a.filters.map(String):[];
 if(cid==='__filter'||f.length){const hit=f.filter(function(x){
  return CATS.some(function(c){return c.id===x;});})[0];
  if(hit)cid=hit;else if(cid==='__filter')cid=CATS[0].id;}
 return CATS.some(function(c){return c.id===cid;})?cid:CATS[0].id;}
function absolutize(uri,base){uri=String(uri||'').trim().replace(/\\\//g,'/');
 if(/^https?:\/\//i.test(uri))return uri;
 const m=String(base).match(/^(https?:\/\/[^\/]+)(\/[^?#]*)?/i);if(!m)return uri;
 if(uri.indexOf('//')===0)return m[1].split(':')[0]+':'+uri;
 if(uri.charAt(0)==='/')return m[1]+uri;
 const dir=(m[2]||'/').replace(/[^\/]*$/,'');const out=[];
 (dir+uri).split('/').forEach(function(s){if(s==='..')out.pop();else if(s!=='.')out.push(s);});
 return m[1]+out.join('/');}
async function streamFromUrl(url,label){url=String(url||'').trim();
 const name=label+' '+VER;
 if(/^https:\/\//i.test(url)){const format=/\.m3u8(\?|#|$)/i.test(url)?'hls':
   (/\.flv(\?|#|$)/i.test(url)?'video/x-flv':'mp4');
  return {name:name,url:url,format:format,headers:{'User-Agent':UA,'Accept':'*/*'}};}
 if(/^http:\/\//i.test(url)&&/\.m3u8(\?|#|$)/i.test(url)){
  const r=await httpText(url);
  if(r.status<200||r.status>=300||r.body.indexOf('#EXTM3U')!==0)
   throw new Error('清单拉取失败 HTTP '+r.status);
  let segs=0;const out=r.body.replace(/\r/g,'').split('\n').map(function(line){
   const t=line.trim();if(!t)return line;
   if(t.charAt(0)==='#')return line.replace(/URI="([^"]+)"/g,function(_,u){
    return 'URI="'+absolutize(u,url)+'"';});
   segs++;return absolutize(t,url);});
  if(!segs)throw new Error('清单无分片');
  return {name:name,url:'https://raw.githubusercontent.com/',format:'hls',
   hlsManifest:out.join('\n'),headers:{'User-Agent':UA,'Accept':'*/*'}};}
 if(/^http:\/\//i.test(url))return {name:name,url:'https://raw.githubusercontent.com/',
  format:'hls',hlsManifest:'#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:3600\n#EXT-X-MEDIA-SEQUENCE:0\n#EXTINF:3600.0,\n'+url+'\n',
  headers:{'User-Agent':UA,'Accept':'*/*'}};
 throw new Error('播放地址格式异常');}
async function findChannel(id){const p=String(id||'').split('|');
 if(p.length<2)throw host.error('E_PARSE',NAME+' 频道参数无效，返回列表重新进入');
 const list=await loadFile(p[0]);
 const x=list.filter(function(c){return c.nanoid===p[1];})[0];
 if(!x)throw host.error('E_PARSE',NAME+' 该频道已从上游数据集移除，换一个试试');
 return {file:p[0],ch:x};}
// 网络兜底（2026-12-27）：直连抛错（如 TLS 失败）时依次试 www 镜像、corsproxy.link 转发、api.corsproxy.link 转发；
// 只对无 body 的 GET 生效，全部失败时错误里标明每条路线。转发会丢弃 cookies。
async function __reqFallback(req){var __r0=null;try{__r0=await host.http.request(req);
 var __st0=Number(__r0&&__r0.status)||0;
 if(!(__st0===403||__st0===429||__st0>=500))return __r0;
 var __e0=new Error('HTTP '+__st0);
}catch(e0){var __e0=e0;}
{
 var url=String((req&&req.url)||'');
 var method=String((req&&req.method)||'GET').toUpperCase();
 if(method!=='GET'||(req&&req.body!==undefined)||!/^https:\/\//i.test(url)||/\.(m3u8|mp4|flv|ts|m4s|jpg|jpeg|png|webp|gif)(\?|#|$)/i.test(url)){if(__r0)return __r0;throw __e0;}
 var hm=url.match(/^https:\/\/([^\/]+)(\/[\s\S]*)?$/i);
 var errs=['直连'+(hm?hm[1]:'')+': '+String((__e0&&__e0.message)||__e0).slice(0,60)];
 var tries=[];
 if(hm&&hm[1].split('.').length===2)tries.push(['www镜像','https://www.'+hm[1]+(hm[2]||'/')]);
 tries.push(['转发1·corsproxy.link','https://corsproxy.link/?url='+encodeURIComponent(url)]);
 tries.push(['转发2·api.corsproxy.link','https://api.corsproxy.link/?url='+encodeURIComponent(url)]);
 for(var i=0;i<tries.length;i++){try{
  var r2={};Object.keys(req).forEach(function(k){r2[k]=req[k];});
  r2.url=tries[i][1];delete r2.cookies;
  if(!r2.timeout||r2.timeout>12000)r2.timeout=12000;
  var resp=await host.http.request(r2);
  var st=Number(resp&&resp.status)||0;
  if(st>=200&&st<400)return resp;
  errs.push(tries[i][0]+': HTTP '+st);
 }catch(e){errs.push(tries[i][0]+': '+String((e&&e.message)||e).slice(0,60));}}
 if(__r0)return __r0;
 var msg='网络错误（'+errs.join('；')+'）';
 throw (host.error?host.error('E_NETWORK',msg):new Error(msg));
}}
export default {
 async home(){const list=sortChannels(await loadFile(CATS[0].id));
  return {categories:CATS.map(function(c){return {id:c.id,name:c.name};}),
   items:list.slice(0,36).map(function(x){return toItem(CATS[0].id,x);}),hasMore:false};},
 async category(arg){const page=pageArg(arg);const file=catArg(arg);
  const list=sortChannels(await loadFile(file));
  const items=list.slice((page-1)*36,page*36).map(function(x){return toItem(file,x);});
  if(!items.length&&page===1)throw host.error('E_PARSE',NAME+' 该分类暂无可播频道，换个分类试试');
  return {items:items,page:page,hasMore:page*36<list.length,nextOffset:page+1};},
 async search(arg){const page=pageArg(arg);
  const kw=String((arg&&arg.keyword)||'').trim();
  if(!kw)return {items:[],page:page,hasMore:false};
  const low=kw.toLowerCase();const seen={};const out=[];
  for(let i=0;i<SEARCH_FILES.length;i++){
   let list=[];try{list=await loadFile(SEARCH_FILES[i]);}catch(e){continue;}
   list.forEach(function(x){
    if(x.name.toLowerCase().indexOf(low)<0||seen[x.nanoid])return;
    seen[x.nanoid]=1;out.push(toItem(SEARCH_FILES[i],x));});}
  const items=out.slice((page-1)*36,page*36);
  if(!items.length&&page===1)throw host.error('E_PARSE',NAME+' 没搜到「'+kw+'」（搜索范围：中国/香港/台湾/韩国/新闻/体育/电影），换个关键词试试');
  return {items:items,page:page,hasMore:page*36<out.length,nextOffset:page+1};},
 async detail(arg){const found=await findChannel(String((arg&&arg.id)||''));
  const x=found.ch;
  const desc=['共 '+x.streams.length+' 条线路（上游 Famelack 公开数据集，实时拉取）',
   x.geo?'上游标注地区受限：不在对应地区网络/代理下可能播不了，需代理。':'',
   '线路名带 '+VER+' 才是新版；播放内核保持「自动」'].filter(Boolean).join('\n\n');
  return {title:x.name,cover:'',author:'Famelack',description:desc,desc:desc,
   tags:x.geo?['地区受限·需代理']:[],totalEps:1,episodeLabel:'直播',
   lines:x.streams.map(function(u,i){return {
    name:'线路'+(i+1)+'·'+hostOf(u)+(x.geo?'·地区受限需代理':'')+' '+VER,
    episodes:[{id:found.file+'|'+x.nanoid+'|'+i,name:'直播'}]};})} ;},
 async play(arg){const raw=String((arg&&(arg.episodeId||arg.id))||'');
  const p=raw.split('|');
  const found=await findChannel(p.slice(0,2).join('|'));
  const x=found.ch;
  const start=Math.min(Number(p[2])||0,x.streams.length-1);
  const order=[start].concat(x.streams.map(function(_,i){return i;})
   .filter(function(i){return i!==start;}));
  const out=[],fails=[];
  for(let oi=0;oi<order.length&&out.length<3;oi++){
   const i=order[oi];
   try{out.push(await streamFromUrl(x.streams[i],
     '线路'+(i+1)+'·'+hostOf(x.streams[i])+(x.geo?'·地区受限需代理':'')));}
   catch(e){fails.push('线路'+(i+1)+' '+String((e&&e.message)||e).slice(0,50));}}
  if(out.length)return {streams:out};
  throw host.error('E_NETWORK',NAME+' 该频道线路暂不可达（'+fails.join('、')+'），换个频道试试');}
};
