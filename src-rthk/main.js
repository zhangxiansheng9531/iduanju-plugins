// 香港免費電視直播 v1.0.1（i短剧 idj1 版）
// 数据源：香港电台 RTHK 官方公开直播 HLS（rthktv31-35-live.akamaized.net，免登录无 DRM）。
// 31台全球可看；32-35台限香港 IP，列表与详情均标注「需香港IP/代理」，不是普通频道。
// v1.0.1：直连 master 在手机分流网络不可用，改为插件先经 URLSession 拉清单（跟随系统代理规则），
// 去掉清单 CRLF、拼绝对分片地址做内联清单（直连分片/中继分片两线），直连与旧域名保留兜底。
// 源站窗口只有3个10秒分片且分片序号规律递增，内联清单从5分钟前合成延长约65分钟，
// 播放进度追上直播时未来分片已生成；播完重新进入即可续播。
// 只播公开内容，不破解付费/VIP/DRM/登录。播放内核保持「自动」。详情线路名带 v1.0.1 才是新版。
const NAME='香港免費電視直播';
const VER='v1.0.1';
const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const REF='https://www.rthk.hk/';
const RELAY='https://corsproxy.link/?url=';
const CHANNELS=[
 {n:31,name:'港台電視31',desc:'RTHK 主频道（综合）',geo:false,
  master:'https://rthktv31-live.akamaized.net/hls/live/2036818/RTHKTV31/master.m3u8',
  alt:'https://rthklive1-lh.akamaihd.net/i/rthk31_1@167495/master.m3u8'},
 {n:32,name:'港台電視32',desc:'立法会会议/记者会直播',geo:true,
  master:'https://rthktv32-live.akamaized.net/hls/live/2036819/RTHKTV32/master.m3u8',
  alt:'https://rthktv32-live.akamaized.net/hls/live/2036818/RTHKTV32/master.m3u8'},
 {n:33,name:'港台電視33',desc:'转播中央广播电视总台节目',geo:true,
  master:'https://rthktv33-live.akamaized.net/hls/live/2101641/RTHKTV33/master.m3u8',
  alt:'https://rthktv33-live.akamaized.net/hls/live/2036818/RTHKTV33/master.m3u8'},
 {n:34,name:'港台電視34',desc:'转播内地频道节目',geo:true,
  master:'https://rthktv34-live.akamaized.net/hls/live/2101642/RTHKTV34/master.m3u8',
  alt:'https://rthktv34-live.akamaized.net/hls/live/2036818/RTHKTV34/master.m3u8'},
 {n:35,name:'港台電視35',desc:'转播内地频道节目',geo:true,
  master:'https://rthktv35-live.akamaized.net/hls/live/2101643/RTHKTV35/master.m3u8',
  alt:'https://rthktv35-live.akamaized.net/hls/live/2036818/RTHKTV35/master.m3u8'}
];
const CATS=[{id:'all',name:'全部频道'},{id:'global',name:'全球可看'},{id:'hk',name:'需香港IP/代理'}];
function clean(s){return String(s==null?'':s).replace(/\s+/g,' ').trim();}
function hostOf(u){const m=String(u).match(/^https?:\/\/([^\/]+)/i);return m?m[1]:'';}
function toItem(c){return {id:String(c.n),title:c.name,cover:'',author:'香港电台 RTHK',
 desc:c.desc+(c.geo?'（限香港 IP，需香港IP/代理）':'（全球可看）'),tags:[c.geo?'需香港IP/代理':'全球可看'],
 remarks:c.geo?'直播 · 需香港IP/代理':'直播 · 全球可看'};}
function pick(cid){if(cid==='global')return CHANNELS.filter(function(c){return !c.geo;});
 if(cid==='hk')return CHANNELS.filter(function(c){return c.geo;});return CHANNELS;}
function catArg(a){let cid=String((a&&a.id)||'all');
 const f=(a&&Array.isArray(a.filters))?a.filters.map(String):[];
 if(cid==='__filter'||f.length){const hit=f.filter(function(x){return CATS.some(function(c){return c.id===x;});})[0];
  if(hit)cid=hit;else if(cid==='__filter')cid='all';}return cid;}
function lineDefs(c){
 const geo=c.geo?'·需香港IP/代理':'·全球';
 return [
  {key:'inline',name:'线路1·内联清单直连分片'+geo+' '+VER},
  {key:'relay',name:'线路2·内联清单中继分片 corsproxy.link'+geo+' '+VER},
  {key:'direct',name:'线路3·直连 '+hostOf(c.master)+geo+' '+VER},
  {key:'alt',name:'线路4·备用直连 '+hostOf(c.alt)+geo+' '+VER}];}
async function getText(url){
 const r=await host.http.request({url:url,method:'GET',timeout:8000,
  headers:{'User-Agent':UA,'Referer':REF,'Accept':'*/*'}});
 const st=Number(r&&r.status)||0;
 if(st<200||st>=400)throw new Error('HTTP '+st+' '+hostOf(url));
 return String((r&&r.body)||'').replace(/\r/g,'');}
function absolutize(u,base){
 if(/^https?:\/\//i.test(u))return u;
 if(u.charAt(0)==='/'){const m=base.match(/^(https?:\/\/[^\/]+)/i);return (m?m[1]:'')+u;}
 return base.replace(/[^\/]*$/,'')+u;}
// 拉 master 选 480p 档（无则取中间档），再拉子清单，合成延长窗口内联清单。
async function buildInline(c,wrap){
 const master=await getText(c.master);
 const lines=master.split('\n');let variant='',best=-1;
 for(let i=0;i<lines.length;i++){
  const m=lines[i].match(/RESOLUTION=(\d+)x(\d+)/);
  if(m&&lines[i+1]&&lines[i+1].charAt(0)!=='#'){
   const h=Number(m[2]);const score=h<=480?h:480-(h-480)/10;
   if(score>best){best=score;variant=lines[i+1].trim();}}}
 if(!variant)throw new Error('master 无子清单');
 const vUrl=absolutize(variant,c.master);
 const pl=await getText(vUrl);
 const seqM=pl.match(/#EXT-X-MEDIA-SEQUENCE:(\d+)/);
 const segLines=pl.split('\n').filter(function(l){return l&&l.charAt(0)!=='#';});
 if(!seqM||!segLines.length)throw new Error('子清单无分片');
 const seq=Number(seqM[1]);
 const first=absolutize(segLines[0].trim(),vUrl);
 const sm=first.match(/^(.*sequence_)(\d+)(\.ts.*)$/);
 let out=['#EXTM3U','#EXT-X-VERSION:3','#EXT-X-TARGETDURATION:10','#EXT-X-PLAYLIST-TYPE:VOD'];
 if(sm){
  const start=seq-30,count=390;
  out.push('#EXT-X-MEDIA-SEQUENCE:'+start);
  for(let i=0;i<count;i++){
   out.push('#EXTINF:10,');
   const u=sm[1]+(start+i)+sm[3];
   out.push(wrap?RELAY+encodeURIComponent(u):u);}
 }else{
  out.push('#EXT-X-MEDIA-SEQUENCE:'+seq);
  segLines.forEach(function(l){out.push('#EXTINF:10,');
   const u=absolutize(l.trim(),vUrl);
   out.push(wrap?RELAY+encodeURIComponent(u):u);});
 }
 out.push('#EXT-X-ENDLIST');
 return out.join('\n')+'\n';}
export default {
 async home(){return {categories:CATS,items:CHANNELS.map(toItem),hasMore:false};},
 async category(arg){const page=Math.max(1,Number(arg&&arg.page)||1);
  const items=pick(catArg(arg)).map(toItem);
  if(!items.length)throw host.error('E_PARSE',NAME+' 该分类暂无频道');
  return {items:page===1?items:[],page:page,hasMore:false,nextOffset:page+1};},
 async search(arg){const page=Math.max(1,Number(arg&&arg.page)||1);
  const kw=String((arg&&arg.keyword)||'').trim();
  if(!kw)return {items:[],page:page,hasMore:false};
  const items=CHANNELS.filter(function(c){return (c.name+' '+c.n+' '+c.desc).indexOf(kw)>=0;}).map(toItem);
  if(!items.length&&page===1)throw host.error('E_PARSE',NAME+' 没搜到「'+kw+'」，只有港台電視31-35');
  return {items:page===1?items:[],page:page,hasMore:false,nextOffset:page+1};},
 async detail(arg){const id=String((arg&&arg.id)||'').trim();
  const c=CHANNELS.filter(function(x){return String(x.n)===id;})[0];
  if(!c)throw host.error('E_PARSE',NAME+' 频道不存在，只有港台電視31-35');
  const geoNote=c.geo?'本台限香港 IP：不在香港网络/代理下会 403 播不了，需香港IP/代理。先试线路1，代理出口是香港才可能播。'
   :'本台全球可看，无地区限制。先试线路1，不行换线路2。';
  const desc=[c.desc,geoNote,'线路名带 '+VER+' 才是新版；播放内核保持「自动」'].join('\n\n');
  return {title:c.name,cover:'',author:'香港电台 RTHK',description:desc,desc:desc,
   tags:[c.geo?'需香港IP/代理':'全球可看'],totalEps:1,episodeLabel:'直播',
   lines:lineDefs(c).map(function(l){return {name:l.name,
    episodes:[{id:c.n+'|'+l.key,name:'直播'}]};})} ;},
 async play(arg){const raw=String((arg&&(arg.episodeId||arg.id))||'');
  const p=raw.split('|');const c=CHANNELS.filter(function(x){return String(x.n)===p[0];})[0];
  if(!c)throw host.error('E_PARSE',NAME+' 播放信息无效，返回详情重新进入');
  const defs=lineDefs(c);
  const start=Math.max(0,defs.map(function(d){return d.key;}).indexOf(p[1]));
  const order=[defs[start]].concat(defs.filter(function(_,i){return i!==start;}));
  const streams=[];const errs=[];
  for(const d of order){
   try{
    if(d.key==='inline'||d.key==='relay'){
     const manifest=await buildInline(c,d.key==='relay');
     streams.push({name:d.name,url:c.master,format:'hls',hlsManifest:manifest,
      headers:{'User-Agent':UA,'Referer':REF,'Accept':'*/*'}});
    }else{
     streams.push({name:d.name,url:d.key==='direct'?c.master:c.alt,format:'hls',
      headers:{'User-Agent':UA,'Referer':REF,'Accept':'*/*'}});
    }
   }catch(e){errs.push(d.name+': '+String((e&&e.message)||e).slice(0,60));}
  }
  if(!streams.length)throw host.error('E_NETWORK',NAME+' 清单拉取失败（'+errs.join('；')+'）'+(c.geo?'，本台需香港IP/代理':''));
  return {streams:streams};}
};
