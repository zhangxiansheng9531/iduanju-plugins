// 橙子短剧 v1.0.0（i短剧 idj1 版，天天更新）
// 橙子短剧（czfxa.com / app.cztvapp.com 公开站，成人源）：AI短剧/AI漫剧/AI魔改全部分类、最新更新、站内搜索、多集选集 HLS，列表实时拉取天天更新。
// 游客令牌由官网 session 接口公开签发并自动维护（约15分钟过期，过期自动重取），不登录账号、不绕付费/VIP/DRM/签名；锁定集不收录。
// 播放内核保持「自动」；详情线路名带 v1.0.0 才是新版。
const NAME = '橙子短剧';
const SLUG = 'cztv';
const SITE = 'https://app.cztvapp.com';
const API = 'https://api.cztvapp.com/api/v1';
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



let tokenCache = null;
async function guestToken(force) {
  if (!force && tokenCache && Date.now() < tokenCache.exp) return tokenCache.token;
  if (!force) {
    try {
      const c = host.storage.get(SLUG + '_guest_token');
      const o = typeof c === 'string' ? JSON.parse(c) : c;
      if (o && o.token && Date.now() < o.exp) { tokenCache = o; return o.token; }
    } catch (e) {}
  }
  const r = await httpText(SITE + '/api/session', {
    method: 'POST', timeout: 10000,
    validate: function (b) { try { const j = JSON.parse(b); return !!(j && j.code === 0 && j.data && j.data.access_token); } catch (e) { return false; } },
    headers: { 'User-Agent': UA, 'Accept': 'application/json', 'Origin': SITE, 'Referer': SITE + '/' }
  });
  let j = null;
  try { j = JSON.parse(r.body); } catch (e) {}
  if (r.status === 429) throw host.error('E_NETWORK', NAME + ' 站点限流（HTTP 429），稍后再试');
  if (!j || j.code !== 0 || !j.data || !j.data.access_token)
    throw host.error('E_NETWORK', NAME + ' 游客令牌获取失败（HTTP ' + r.status + '），稍后再试');
  const ttl = Math.max(60, (Number(j.data.access_expires_in) || 900) - 60);
  tokenCache = { token: j.data.access_token, exp: Date.now() + ttl * 1000 };
  try { host.storage.set(SLUG + '_guest_token', JSON.stringify(tokenCache)); } catch (e) {}
  return tokenCache.token;
}
async function api(path, params) {
  const url = API + path + (params ? '?' + qs(params) : '');
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await guestToken(attempt > 0);
    const r = await httpText(url, {
      timeout: 10000,
      validate: function (b) { try { const j = JSON.parse(b); return !!(j && (j.code === 0 || j.code === 1002)); } catch (e) { return false; } },
      headers: { 'User-Agent': UA, 'Accept': 'application/json', 'Origin': SITE, 'Referer': SITE + '/',
                 'Authorization': 'Bearer ' + token }
    });
    if (r.status === 429) throw host.error('E_NETWORK', NAME + ' 站点限流（HTTP 429），稍后再试');
    let j = null;
    try { j = JSON.parse(r.body); } catch (e) {}
    if (j && j.code === 1002 && attempt === 0) continue; // 令牌失效：重取一次
    if (r.status < 200 || r.status >= 300 || !j || j.code !== 0)
      throw host.error('E_NETWORK', NAME + ' 接口失败（HTTP ' + r.status +
        (j && j.message ? ' ' + clean(j.message) : '') + '），稍后再试');
    return j.data;
  }
  throw host.error('E_NETWORK', NAME + ' 游客令牌失效，稍后再试');
}
function toItem(v) {
  if (!v || !v.id || !v.title) return null;
  const eps = Number(v.published_episode_count) || 0;
  const remarks = [eps > 0 ? ('共' + eps + '集') : '',
    v.serial_status === 'ongoing' ? '更新中' : (v.serial_status ? '已完结' : ''),
    Number(v.heat_score) > 0 ? ('热度' + Number(v.heat_score).toFixed(1)) : '']
    .filter(Boolean).join(' · ');
  return mkItem(String(v.id), v.title, v.cover_url || v.cover_thumb_url || '', remarks, '',
    [v.category && v.category.name].concat((v.tags || []).map(function (t) { return t && t.name; })),
    v.description || '');
}
async function dramaList(params, page) {
  const data = await cached('list:' + JSON.stringify(params) + ':' + page, async function () {
    return api('/dramas', Object.assign({ page: page, page_size: 30, sort: 'latest' }, params || {}));
  });
  const seen = {}, items = [];
  ((data && data.items) || []).forEach(function (v) {
    const it = toItem(v);
    if (it && !seen[it.id]) { seen[it.id] = 1; items.push(it); }
  });
  if (!items.length && page === 1)
    throw host.error('E_PARSE', NAME + ' 接口返回空列表，下拉刷新或稍后再试');
  const total = Number(data && data.total) || 0;
  return { items: items, page: page, hasMore: page * 30 < total, nextOffset: page + 1 };
}
async function categories() {
  const data = await cached('categories', async function () { return api('/categories'); });
  const out = [{ id: 'latest', name: '最新更新' }];
  ((data && data.items) || []).forEach(function (c) {
    if (c && c.id && c.name) out.push({ id: 'cat:' + c.id, name: clean(c.name) });
  });
  return out;
}
async function fetchEpisodes(dramaId) {
  return cached('eps:' + dramaId, async function () {
    const all = [];
    let page = 1, total = Infinity;
    while (all.length < total && page <= 20) {
      const data = await api('/dramas/' + encodeURIComponent(dramaId) + '/episodes',
        { page: page, page_size: 100 });
      const items = (data && data.items) || [];
      total = Number(data && data.total) || items.length;
      items.forEach(function (e) { all.push(e); });
      if (!items.length) break;
      page++;
    }
    return all.filter(function (e) { return e && e.id && !e.locked; })
      .sort(function (a, b) { return (Number(a.episode_number) || 0) - (Number(b.episode_number) || 0); });
  });
}
export default {
  async home() {
    const results = await Promise.all([
      dramaList({}, 1),
      categories().catch(function () { return [{ id: 'latest', name: '最新更新' }]; })
    ]);
    return { categories: results[1], items: results[0].items.slice(0, 36), hasMore: false };
  },
  async category(arg) {
    const page = pageArg(arg);
    const cid = catArg(arg, await categories().catch(function () {
      return [{ id: 'latest', name: '最新更新' }];
    }), 'latest');
    if (cid === 'latest') return dramaList({}, page);
    const catId = cid.replace(/^cat:/, '');
    if (!/^[0-9a-f-]{36}$/i.test(catId))
      throw host.error('E_PARSE', NAME + ' 分类不存在，返回首页刷新');
    return dramaList({ category_id: catId }, page);
  },
  async search(arg) {
    const page = pageArg(arg);
    const kw = String((arg && arg.keyword) || '').trim();
    if (!kw || page > 1) return { items: [], page: page, hasMore: false };
    const data = await cached('search:' + kw, async function () {
      return api('/search', { q: kw });
    });
    const seen = {}, items = [];
    ((data && data.items) || []).forEach(function (v) {
      const it = toItem(v);
      if (it && !seen[it.id]) { seen[it.id] = 1; items.push(it); }
    });
    if (!items.length)
      throw host.error('E_PARSE', NAME + ' 没搜到「' + kw + '」，换个关键词试试');
    return { items: items.slice(0, 60), page: page, hasMore: false };
  },
  async detail(arg) {
    const dramaId = String((arg && arg.id) || '').trim();
    if (!/^[0-9a-f-]{36}$/i.test(dramaId))
      throw host.error('E_PARSE', NAME + ' 详情参数无效');
    const pair = await Promise.all([
      cached('detail:' + dramaId, async function () {
        return api('/dramas/' + encodeURIComponent(dramaId));
      }),
      fetchEpisodes(dramaId)
    ]);
    const d = pair[0], eps = pair[1];
    if (!d || !d.title) throw host.error('E_PARSE', NAME + ' 该内容不存在或已下架');
    if (!eps.length)
      throw host.error('E_PARSE', NAME + ' 该内容暂无公开可播放集数，换一部试试');
    const meta = [d.category && d.category.name,
      (d.tags || []).map(function (t) { return t && t.name; }).filter(Boolean).join('/'),
      '共' + eps.length + '集'].filter(Boolean).join(' · ');
    const desc = [meta, clean(d.description || '').slice(0, 1200),
      '线路名带 ' + VER + ' 才是新版；播放内核保持「自动」'].filter(Boolean).join('\n\n');
    let cover = d.cover_url || d.cover_thumb_url || '';
    if (cover.indexOf('http://') === 0) cover = 'https://' + cover.slice(7);
    const lines = [{
      name: '线路1·橙子' + (eps.length > 1 ? '·' + eps.length + '集' : '') + ' ' + VER,
      episodes: eps.map(function (e, ei) {
        return { id: epId([dramaId, e.id]),
                 name: '第' + (Number(e.episode_number) || (ei + 1)) + '集' };
      })
    }];
    return detailOut(d.title, cover, desc,
      [d.category && d.category.name].concat((d.tags || []).map(function (t) { return t && t.name; })),
      lines, '');
  },
  async play(arg) {
    const parts = parseEpId(String((arg && (arg.episodeId || arg.id)) || ''));
    if (parts.length < 2 || !parts[1])
      throw host.error('E_PARSE', NAME + ' 播放信息无效，返回详情重新进入');
    const data = await api('/playback/episodes/' + encodeURIComponent(parts[1]));
    const url = data && data.playback_url;
    if (!url) throw host.error('E_NETWORK', NAME + ' 这一集暂无播放地址，换一集试试');
    const st = await streamFromUrl(url, '线路1·橙子', SITE + '/');
    return { streams: [st] };
  }
};
// 网络路线（v1.0.1）：国内源直连优先（绕代理 fake-ip/分流），失败再走代理、www 镜像、corsproxy 转发。
// 首选路线单请求超时封顶 10 秒、其余 8 秒，全部失败抛带每条路线结果的明确错误，不留空白骨架。
// 转发只对无 body 的 https GET 生效且丢弃 cookies；媒体清单只试直连/代理不转发。
const ROUTE_ORDER = 'direct-first';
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
 if(hm&&method==='GET'&&!(req&&req.body!==undefined)&&!isMedia&&!(req.headers&&(req.headers.Authorization||req.headers.authorization))){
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
