// 木瓜视频 v1.0.0（i短剧 idj1 版，天天更新）
// 木瓜视频（91quanji.com 公开页，成人源，可能需代理）：国产自拍/国产精品及天美/蜜桃/精东/91制片厂/麻豆等 10 个频道，列表实时拉取天天更新，搜索、单集 HLS 播放（地址逐次实时解出）。只播公开内容，不需登录。播放内核保持自动；详情线路名带 v1.0.0 才是新版。
const NAME = '木瓜视频';
const SLUG = 'mugua';
const SITE = 'https://91quanji.com';
const VER = 'v1.0.0';
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const TTL = 10 * 60 * 1000;
function clean(s){return String(s===undefined||s===null?'':s).replace(/<[^>]+>/g,' ')
 .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"')
 .replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>')
 .replace(/\\u([0-9a-fA-F]{4})/g,function(_,h){return String.fromCharCode(parseInt(h,16));})
 .replace(/\s+/g,' ').trim();}
function qs(o){const p=[];Object.keys(o).forEach(function(k){
 if(o[k]!==undefined&&o[k]!==null&&o[k]!=='')p.push(encodeURIComponent(k)+'='+encodeURIComponent(o[k]));});
 return p.join('&');}
function cacheKey(s){let h=5381;const str=String(s);
 for(let i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))>>>0;
 return SLUG+'_c1_'+h.toString(36)+'_'+str.length;}
function cacheRead(k){try{const c=host.storage.get(cacheKey(k));if(!c)return null;
 const o=typeof c==='string'?JSON.parse(c):c;return(o&&o.data!==undefined)?o:null;}catch(e){return null;}}
function cacheWrite(k,d){try{host.storage.set(cacheKey(k),JSON.stringify({t:Date.now(),data:d}));}catch(e){}}
async function cached(k,loader){const hit=cacheRead(k);
 if(hit&&Date.now()-hit.t<TTL)return hit.data;
 try{const d=await loader();cacheWrite(k,d);return d;}
 catch(e){if(hit)return hit.data;throw e;}}
async function httpText(url,opts){opts=opts||{};
 const req={url:url,method:opts.method||'GET',timeout:opts.timeout||10000,
  headers:opts.headers||{'User-Agent':UA,'Accept':'*/*','Referer':SITE+'/'}};
 if(opts.body!==undefined)req.body=opts.body;
 if(opts.cookies)req.cookies=opts.cookies;
 if(opts.validate)req.__validate=opts.validate;
 const r=await __reqFallback(req);
 const b=(r&&(r.body!==undefined?r.body:(r.text!==undefined?r.text:r.data)))||'';
 return{status:Number(r&&r.status)||0,body:typeof b==='string'?b:JSON.stringify(b)};}
async function getHtml(url,referer){const r=await httpText(url,referer?{headers:{'User-Agent':UA,'Accept':'text/html,*/*','Referer':referer}}:undefined);
 if(r.status===429)throw host.error('E_NETWORK',NAME+' 站点限流（HTTP 429），稍后再试');
 if(r.status<200||r.status>=300)throw host.error('E_NETWORK',NAME+' 请求失败（HTTP '+r.status+'），稍后再试');
 return r.body;}
function absolutize(uri,base){uri=String(uri||'').trim().replace(/\\\//g,'/');
 if(/^https?:\/\//i.test(uri))return uri;
 const m=String(base).match(/^(https?:\/\/[^/]+)(\/[^?#]*)?/i);if(!m)return uri;
 if(uri.indexOf('//')===0)return m[1].split(':')[0]+':'+uri;
 if(uri.charAt(0)==='/')return m[1]+uri;
 const dir=(m[2]||'/').replace(/[^/]*$/,'');const out=[];
 (dir+uri).split('/').forEach(function(s){if(s==='..')out.pop();else if(s!=='.')out.push(s);});
 return m[1]+out.join('/');}
function streamHeaders(ref){return{'User-Agent':UA,'Referer':ref||(SITE+'/'),'Accept':'*/*'};}
async function inlinePlaylist(url,ref){const r=await httpText(url,{timeout:10000,headers:streamHeaders(ref)});
 if(r.status<200||r.status>=300||r.body.indexOf('#EXTM3U')!==0)throw new Error('清单拉取失败 HTTP '+r.status);
 let segs=0;const out=r.body.replace(/\r/g,'').split('\n').map(function(line){
  const t=line.trim();if(!t)return line;
  if(t.charAt(0)==='#')return line.replace(/URI="([^"]+)"/g,function(_,u){return'URI="'+absolutize(u,url)+'"';});
  segs++;return absolutize(t,url);});
 if(!segs)throw new Error('清单无分片');return out.join('\n');}
async function streamFromUrl(url,label,ref){url=String(url||'').trim().replace(/\\\//g,'/');
 if(!url)throw new Error('无播放地址');
 const headers=streamHeaders(ref);const name=label+' '+VER;
 if(/^https:\/\//i.test(url)){const pm=url.match(/^https:\/\/[^/:]+:(\d+)(\/|$)/i);
  if(pm&&pm[1]!=='443')throw new Error('播放地址带非标准端口 :'+pm[1]);
  const format=/\.m3u8(\?|#|$)/i.test(url)?'hls':(/\.flv(\?|#|$)/i.test(url)?'video/x-flv':'mp4');
  return{name:name,url:url,format:format,headers:headers};}
 if(/^http:\/\//i.test(url)&&/\.m3u8(\?|#|$)/i.test(url)){
  try{const manifest=await inlinePlaylist(url,ref);
   return{name:name,url:SITE+'/',format:'hls',hlsManifest:manifest,headers:headers};}
  catch(e){return{name:label+'·https试播 '+VER,url:'https://'+url.slice(7),
   format:'hls',headers:headers};}}
 if(/^http:\/\//i.test(url))return{name:name,url:SITE+'/',format:'hls',
  hlsManifest:'#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:3600\n#EXT-X-MEDIA-SEQUENCE:0\n#EXTINF:3600.0,\n'+url+'\n',headers:headers};
 throw new Error('播放地址格式异常');}
async function verifiedStream(url,label,ref,strict){const st=await streamFromUrl(url,label,ref);
 if(st.url&&/\.m3u8(\?|#|$)/i.test(st.url)){
  const chk=await httpText(st.url,{timeout:10000,headers:streamHeaders(ref)});
  if(chk.status===403){if(strict)throw new Error('清单403防热链');return st;} // CDN 防热链 403 时仍交播放器试（带头请求可能过）；strict 多线场景先换线
  if(chk.status<200||chk.status>=400||chk.body.indexOf('#EXTM3U')!==0)
   throw new Error('清单不可达 HTTP '+chk.status);
  const segLine=chk.body.split('\n').map(function(l){return l.trim();})
   .filter(function(l){return l&&l.charAt(0)!=='#';})[0];
  let segUrl=segLine?absolutize(segLine,st.url):'';
  if(segUrl&&/\.m3u8(\?|#|$)/i.test(segUrl)){
   try{const sub=await httpText(segUrl,{timeout:8000,headers:streamHeaders(ref)});
    const s2=sub.body.split('\n').map(function(l){return l.trim();})
     .filter(function(l){return l&&l.charAt(0)!=='#';})[0];
    segUrl=s2?absolutize(s2,segUrl):'';
   }catch(e){segUrl='';}}
  if(segUrl&&!/\.m3u8(\?|#|$)/i.test(segUrl)){
   try{const seg=await httpText(segUrl,
     {timeout:8000,headers:Object.assign({},streamHeaders(ref),{'Range':'bytes=0-1023'})});
    if(seg.status===403||seg.status===404||seg.status===410)
     throw new Error('分片不可达 HTTP '+seg.status);
   }catch(e){if(/分片不可达/.test(String(e&&e.message||e)))throw e;}}}
 return st;}
function mkItem(id,title,cover,remarks,author,tags,desc){
 cover=cover?absolutize(clean(cover),SITE+'/'):'';
 if(cover.indexOf('http://')===0)cover='https://'+cover.slice(7);
 return{id:String(id),title:clean(title),cover:cover,
  coverHeaders:cover?{'User-Agent':UA,'Referer':SITE+'/'}:undefined,
  author:clean(author||'').slice(0,60),desc:clean(desc||'').slice(0,200),
  tags:(tags||[]).map(clean).filter(Boolean).slice(0,6),
  remarks:clean(remarks||'').slice(0,56)};}
function epId(parts){return parts.map(function(p){return encodeURIComponent(String(p));}).join('|');}
function parseEpId(raw){return String(raw||'').split('|').map(function(p){
 try{return decodeURIComponent(p);}catch(e){return p;}});}
function pageArg(a){return Math.max(1,Number(a&&a.page)||1);}
function catArg(a,cats,def){let cid=String((a&&a.id)||def);
 const f=(a&&Array.isArray(a.filters))?a.filters.map(String):[];
 if(cid==='__filter'||f.length){const hit=f.filter(function(x){
  return cats.some(function(c){return c.id===x||('cat:'+c.id)===x;});})[0];
  if(hit)cid=hit.replace(/^cat:/,'');else if(cid==='__filter')cid=def;}return cid;}
function detailOut(title,cover,desc,tags,lines,author){const first=lines[0]?lines[0].episodes.length:0;
 return{title:clean(title),cover:cover||'',
  coverHeaders:cover?{'User-Agent':UA,'Referer':SITE+'/'}:undefined,
  author:clean(author||''),description:String(desc||'').slice(0,800),desc:String(desc||''),
  tags:(tags||[]).slice(0,8),totalEps:first,
  episodeLabel:first>1?('共'+first+'集'):'正片',lines:lines};}



const CATS = [
  { id: 'zipai', name: '国产自拍', t: '649e2zxgw10p' },
  { id: 'jingpin', name: '国产精品', t: '5y9kg97rdzxe' },
  { id: 'tianmei', name: '天美传媒', t: 'z8y32yqgdemj' },
  { id: 'qita', name: '其他传媒', t: '0598gp923vod' },
  { id: 'mitao', name: '蜜桃影像', t: '7wxkgwqgm60p' },
  { id: 'jingdong', name: '精东影业', t: 'onmvrndgxzw3' },
  { id: 'zhp91', name: '91制片厂', t: 'poy4gx4rqwxv' },
  { id: 'madou', name: '麻豆传媒', t: 'e1mqglprj3v8' },
  { id: 'swag', name: '台湾swag', t: 'k1o721d2zp8l' },
  { id: 'xingkong', name: '星空无限', t: 'qyl9gmx236dp' }
];
async function getPage(url) {
  return cached('page:' + url, async function () { return getHtml(url, SITE + '/'); });
}
function parseItems(html) {
  const items = [], seen = {};
  const re = /<a href="watch\.jsp\?v=([A-Za-z0-9]+)"[^>]*>\s*<div class="thumb__img">\s*<img src="([^"]+)"[^>]*>[\s\S]{0,300}?<h5 class="thumb-spot__title">([\s\S]*?)<\/h5>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (seen[m[1]]) continue;
    seen[m[1]] = 1;
    items.push(mkItem(m[1], m[3], m[2], '', '', [], ''));
  }
  return items;
}
function parsePager(html, t) {
  const map = {};
  const re = /href="\?t=([A-Za-z0-9]+)&p=([A-Za-z0-9]+)"[^>]*>\s*(\d+)\s*<\/a>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[1] === t) map[Number(m[3])] = m[2];
  }
  return map;
}
async function tagPage(cat, page) {
  // 服务端 token 链式翻页：先拉第 1 页拿到分页 token，目标页不在表里就沿已知页往前链
  let html = await getPage(SITE + '/tag.jsp?t=' + cat.t);
  if (page === 1) return html;
  let pager = parsePager(html, cat.t);
  let guard = 0;
  while (!pager[page] && guard < 8) {
    const known = Object.keys(pager).map(Number)
      .filter(function (p) { return p < page; })
      .sort(function (a, b) { return b - a; })[0];
    if (!known) break;
    html = await getPage(SITE + '/tag.jsp?t=' + cat.t + '&p=' + pager[known]);
    const next = parsePager(html, cat.t);
    Object.keys(next).forEach(function (k) { pager[k] = next[k]; });
    guard++;
  }
  if (!pager[page])
    throw host.error('E_PARSE', NAME + ' 分类「' + cat.name + '」第 ' + page + ' 页翻页失败，返回上一页重试');
  return getPage(SITE + '/tag.jsp?t=' + cat.t + '&p=' + pager[page]);
}
function xorDecode(s) {
  let out = '';
  for (let i = 0; i < s.length; i++)
    out += String.fromCharCode(128 ^ s.charCodeAt(i));
  return out;
}
async function fetchWatch(id) {
  return cached('watch:' + id, async function () {
    const html = await getHtml(SITE + '/watch.jsp?v=' + encodeURIComponent(id), SITE + '/');
    const title = clean((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
    return { title: title || id, html: html };
  });
}
export default {
  async home() {
    const html = await getPage(SITE + '/');
    const items = parseItems(html);
    if (!items.length) throw host.error('E_PARSE', NAME + ' 首页为空，稍后再试');
    return {
      categories: CATS.map(function (c) { return { id: c.id, name: c.name }; }),
      items: items.slice(0, 36), hasMore: false
    };
  },
  async category(arg) {
    const page = pageArg(arg);
    const cid = catArg(arg, CATS, 'zipai');
    const cat = CATS.filter(function (c) { return c.id === cid; })[0] || CATS[0];
    const html = await tagPage(cat, page);
    const items = parseItems(html);
    if (!items.length && page === 1)
      throw host.error('E_PARSE', NAME + ' 分类「' + cat.name + '」为空，稍后再试');
    const pager = parsePager(html, cat.t);
    const hasMore = Object.keys(pager).some(function (p) { return Number(p) > page; });
    return { items: items.slice(0, 60), page: page, hasMore: hasMore, nextOffset: page + 1 };
  },
  async search(arg) {
    const page = pageArg(arg);
    const kw = String((arg && arg.keyword) || '').trim();
    if (!kw) return { items: [], page: page, hasMore: false };
    const html = await getPage(SITE + '/search.jsp?keyword=' + encodeURIComponent(kw));
    const items = parseItems(html);
    if (!items.length && page === 1)
      throw host.error('E_PARSE', NAME + ' 没搜到「' + kw + '」，换个关键词试试');
    return { items: page === 1 ? items.slice(0, 60) : [], page: page, hasMore: false };
  },
  async detail(arg) {
    const id = String((arg && arg.id) || '').trim();
    if (!/^[A-Za-z0-9]+$/.test(id)) throw host.error('E_PARSE', NAME + ' 详情参数无效');
    const d = await fetchWatch(id);
    const desc = '单集 HLS 播放，播放地址每次进入详情实时解出。\n\n线路名带 ' + VER +
      ' 才是新版；播放内核保持「自动」';
    const lines = [{ name: '线路1 ' + VER, episodes: [{ id: epId([id]), name: '正片' }] }];
    return detailOut(d.title, '', desc, [], lines, '');
  },
  async play(arg) {
    const parts = parseEpId(String((arg && (arg.episodeId || arg.id)) || ''));
    const id = parts[0] || '';
    if (!/^[A-Za-z0-9]+$/.test(id)) throw host.error('E_PARSE', NAME + ' 播放信息无效，返回详情重新进入');
    // 播放签名随片更新：现拉详情页解出，不用缓存
    const html = await getHtml(SITE + '/watch.jsp?v=' + encodeURIComponent(id), SITE + '/');
    const m = html.match(/eval\(I\("((?:[^"\\]|\\.)*)"\)\)/);
    if (!m) throw host.error('E_PARSE', NAME + ' 详情页无播放脚本，换一部试试');
    const raw = m[1]
      .replace(/\\x([0-9a-fA-F]{2})/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); })
      .replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    const dec = xorDecode(raw);
    const um = dec.match(/url:\s*'(https:\/\/[^']+)'/);
    if (!um) throw host.error('E_PARSE', NAME + ' 未解出播放地址，换一部试试');
    const st = await streamFromUrl(um[1], '线路1', SITE + '/watch.jsp?v=' + id);
    return { streams: [st] };
  }
};
// 网络路线（v1.0.1）：国内源直连优先（绕代理 fake-ip/分流），失败再走代理、www 镜像、corsproxy 转发。
// 首选路线单请求超时封顶 10 秒、其余 8 秒，全部失败抛带每条路线结果的明确错误，不留空白骨架。
// 转发只对无 body 的 https GET 生效且丢弃 cookies；媒体清单只试直连/代理不转发。
const ROUTE_ORDER = 'proxy-first';
async function __reqFallback(req){
 var url=String((req&&req.url)||'');
 var method=String((req&&req.method)||'GET').toUpperCase();
 var isMedia=/\.(m3u8|mp4|flv|ts|m4s|jpg|jpeg|png|webp|gif)(\?|#|$)/i.test(url);
 var hm=url.match(/^https:\/\/([^\/]+)(\/[\s\S]*)?$/i);
 var cap=isMedia?8000:10000; var cap2=isMedia?8000:8000;
 var routes=[];
 function add(label,u,direct,timeout,relay){routes.push({label:label,url:u,direct:direct,timeout:timeout,relay:!!relay});}
 if(ROUTE_ORDER==='direct-first'){add('直连',url,true,cap);add('代理',url,false,cap2);}
 else{add('代理',url,false,cap);add('直连',url,true,cap2);}
 if(hm&&method==='GET'&&!(req&&req.body!==undefined)&&!isMedia){
  if(hm[1].split('.').length===2)
   add('www镜像','https://www.'+hm[1]+(hm[2]||'/'),ROUTE_ORDER==='direct-first',6000);
  add('转发1·corsproxy.link','https://corsproxy.link/?url='+encodeURIComponent(url),false,8000,true);
  add('转发2·api.corsproxy.link','https://api.corsproxy.link/?url='+encodeURIComponent(url),false,8000,true);
 }
 var errs=[];
 for(var i=0;i<routes.length;i++){
  var rt=routes[i];var r2={};
  Object.keys(req).forEach(function(k){if(k!=='__validate')r2[k]=req[k];});
  r2.url=rt.url;
  if(rt.direct)r2.direct=true;else delete r2.direct;
  if(rt.relay)delete r2.cookies;
  if(!r2.timeout||r2.timeout>rt.timeout)r2.timeout=rt.timeout;
  try{
   var resp=await host.http.request(r2);
   var st=Number(resp&&resp.status)||0;
   if(st===429)return resp; // 限流立即停，不换路线加重限流
   if(st>=200&&st<400){
    if(req.__validate){
     var b=(resp&&(resp.body!==undefined?resp.body:(resp.text!==undefined?resp.text:resp.data)))||'';
     var ok=false;try{ok=!!req.__validate(typeof b==='string'?b:JSON.stringify(b),st);}catch(e){}
     if(!ok){errs.push(rt.label+': 返回内容不对（HTTP '+st+'）');continue;}
    }
    return resp;
   }
   if(st===403||st>=500){errs.push(rt.label+': HTTP '+st);continue;}
   return resp; // 404 等明确状态交调用方处理
  }catch(e){errs.push(rt.label+': '+String((e&&e.message)||e).slice(0,60));}
 }
 var msg=NAME+' 网络错误（'+errs.join('；')+'），稍后再试';
 throw (host.error?host.error('E_NETWORK',msg):new Error(msg));
}
