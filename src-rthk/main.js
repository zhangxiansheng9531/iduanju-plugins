// 香港免費電視直播 v1.0.0（i短剧 idj1 版）
// 数据源：香港电台 RTHK 官方公开直播 HLS（rthktv31-35-live.akamaized.net，免登录无 DRM）。
// 31台全球可看；32-35台限香港 IP，列表与详情均标注「需香港IP/代理」，不是普通频道。
// 只播公开内容，不破解付费/VIP/DRM/登录。播放内核保持「自动」。详情线路名带 v1.0.0 才是新版。
const NAME='香港免費電視直播';
const VER='v1.0.0';
const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const REF='https://www.rthk.hk/';
const CHANNELS=[
 {n:31,name:'港台電視31',desc:'RTHK 主频道（综合）',geo:false,
  urls:['https://rthktv31-live.akamaized.net/hls/live/2036818/RTHKTV31/master.m3u8',
        'https://rthklive1-lh.akamaihd.net/i/rthk31_1@167495/master.m3u8']},
 {n:32,name:'港台電視32',desc:'立法会会议/记者会直播',geo:true,
  urls:['https://rthktv32-live.akamaized.net/hls/live/2036818/RTHKTV32/master.m3u8']},
 {n:33,name:'港台電視33',desc:'转播中央广播电视总台节目',geo:true,
  urls:['https://rthktv33-live.akamaized.net/hls/live/2036818/RTHKTV33/master.m3u8']},
 {n:34,name:'港台電視34',desc:'转播内地频道节目',geo:true,
  urls:['https://rthktv34-live.akamaized.net/hls/live/2036818/RTHKTV34/master.m3u8']},
 {n:35,name:'港台電視35',desc:'转播内地频道节目',geo:true,
  urls:['https://rthktv35-live.akamaized.net/hls/live/2036818/RTHKTV35/master.m3u8']}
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
  const geoNote=c.geo?'本台限香港 IP：不在香港网络/代理下会 403 播不了，需香港IP/代理。':'本台全球可看，无地区限制。';
  const desc=[c.desc,geoNote,'线路名带 '+VER+' 才是新版；播放内核保持「自动」'].join('\n\n');
  return {title:c.name,cover:'',author:'香港电台 RTHK',description:desc,desc:desc,
   tags:[c.geo?'需香港IP/代理':'全球可看'],totalEps:1,episodeLabel:'直播',
   lines:c.urls.map(function(u,i){return {name:'线路'+(i+1)+'·'+hostOf(u)+(c.geo?'·需香港IP/代理':'·全球')+' '+VER,
    episodes:[{id:c.n+'|'+i,name:'直播'}]};})} ;},
 async play(arg){const raw=String((arg&&(arg.episodeId||arg.id))||'');
  const p=raw.split('|');const c=CHANNELS.filter(function(x){return String(x.n)===p[0];})[0];
  if(!c)throw host.error('E_PARSE',NAME+' 播放信息无效，返回详情重新进入');
  const start=Math.min(Number(p[1])||0,c.urls.length-1);
  const order=[start].concat(c.urls.map(function(_,i){return i;}).filter(function(i){return i!==start;}));
  return {streams:order.map(function(i){return {
   name:'线路'+(i+1)+'·'+hostOf(c.urls[i])+(c.geo?'·需香港IP/代理':'·全球')+' '+VER,
   url:c.urls[i],format:'hls',
   headers:{'User-Agent':UA,'Referer':REF,'Accept':'*/*'}};})};}
};
