// 独播 v1.0.0（i短剧 idj1 版，天天更新）
// 独播（www.dbku.tv 公开页）：连续剧/电影/陆剧/日韩剧/台泰剧/短剧/综艺/动漫，列表实时拉取天天更新，搜索、详情选集、HLS 播放。只播公开内容，不需登录。播放内核保持自动；详情线路名带 v1.0.0 才是新版。
const NAME = '独播';
const SLUG = 'dubo';
const SITE = 'https://www.dbku.tv';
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
  { id: '2', name: '连续剧' }, { id: '1', name: '电影' },
  { id: '13', name: '陆剧' }, { id: '15', name: '日韩剧' },
  { id: '14', name: '台泰剧' }, { id: '21', name: '短剧' },
  { id: '3', name: '综艺' }, { id: '4', name: '动漫' }
];
async function getPage(url) {
  return cached('page:' + url, async function () { return getHtml(url, SITE + '/'); });
}
function parseItems(html) {
  const items = [], seen = {};
  const re = /<a class="myui-vodlist__thumb[^"]*" href="\/voddetail\/(\d+)\.html" title="([^"]*)" data-original="([^"]*)">([\s\S]{0,400}?)<\/a>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (seen[m[1]]) continue;
    seen[m[1]] = 1;
    const rem = (m[4].match(/pic-text[^>]*>([^<]*)</) || [])[1] || '';
    const score = (m[4].match(/class="tag"[^>]*>([^<]*)</) || [])[1] || '';
    items.push(mkItem(m[1], m[2], m[3],
      [rem, score].filter(Boolean).join(' · '), '', [], ''));
  }
  return items;
}
async function listUrl(url, page) {
  const html = await getPage(url);
  const items = parseItems(html);
  if (!items.length && page === 1)
    throw host.error('E_PARSE', NAME + ' 列表为空，稍后再试');
  const hasMore = html.indexOf('-----------' + (page + 1) + '.html') >= 0 || items.length >= 40;
  return { items: items.slice(0, 60), page: page, hasMore: hasMore, nextOffset: page + 1 };
}
function b64decode(s) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '', buf = 0, bits = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === '=') break;
    const v = chars.indexOf(c);
    if (v < 0) continue;
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out += String.fromCharCode((buf >> bits) & 255); }
  }
  return out;
}
function unescapeUrl(s) {
  return String(s || '')
    .replace(/%u([0-9a-fA-F]{4})/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); })
    .replace(/%([0-9a-fA-F]{2})/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); });
}
async function fetchDetail(id) {
  return cached('detail:' + id, async function () {
    const html = await getHtml(SITE + '/voddetail/' + id + '.html', SITE + '/');
    const title = clean((html.match(/<h1 class="title">([^<]+)<\/h1>/) || [])[1] || '');
    const cover = (html.match(/data-original="([^"]+)"/) || [])[1] || '';
    const descM = html.match(/name="description" content="([^"]*)"/);
    let desc = descM ? clean(descM[1]) : '';
    const di = desc.indexOf('简介:');
    if (di >= 0) desc = desc.slice(di + 3);
    const actorM = html.match(/主演：([\s\S]{0,400}?)<\/p>/);
    const actor = actorM ? clean(actorM[1]).replace(/&nbsp;/g, ' ') : '';
    const bySid = {}, order = [];
    const re = /href="\/vodplay\/\d+-(\d+)-(\d+)\.html"[^>]*>([^<]{1,30})<\/a>/g;
    let m;
    while ((m = re.exec(html)) !== null) {
      const sid = m[1], nid = Number(m[2]), name = clean(m[3]);
      if (!name) continue;
      if (!bySid[sid]) { bySid[sid] = {}; order.push(sid); }
      if (!bySid[sid][nid]) bySid[sid][nid] = name;
    }
    const lines = order.map(function (sid) {
      const nids = Object.keys(bySid[sid]).map(Number).sort(function (a, b) { return a - b; });
      return { sid: sid, episodes: nids.map(function (nid) {
        return { nid: nid, name: bySid[sid][nid] };
      }) };
    }).filter(function (l) { return l.episodes.length; });
    return { title: title || id, cover: cover, desc: desc, actor: actor, lines: lines };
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
    const cid = catArg(arg, CATS, '2');
    const cat = CATS.filter(function (c) { return c.id === cid; })[0] || CATS[0];
    return listUrl(SITE + '/vodshow/' + cat.id + '-----------' + page + '.html', page);
  },
  async search(arg) {
    const page = pageArg(arg);
    const kw = String((arg && arg.keyword) || '').trim();
    if (!kw) return { items: [], page: page, hasMore: false };
    const html = await getPage(SITE + '/vodsearch/-------------.html?wd=' +
      encodeURIComponent(kw));
    const items = parseItems(html);
    if (!items.length && page === 1)
      throw host.error('E_PARSE', NAME + ' 没搜到「' + kw + '」，换个关键词试试');
    return { items: page === 1 ? items.slice(0, 60) : [], page: page, hasMore: false };
  },
  async detail(arg) {
    const id = String((arg && arg.id) || '').trim();
    if (!/^\d+$/.test(id)) throw host.error('E_PARSE', NAME + ' 详情参数无效');
    const d = await fetchDetail(id);
    if (!d.lines.length)
      throw host.error('E_PARSE', NAME + ' 该内容暂无公开选集，换一部试试');
    let cover = d.cover ? absolutize(clean(d.cover), SITE + '/') : '';
    if (cover.indexOf('http://') === 0) cover = 'https://' + cover.slice(7);
    const desc = [d.desc,
      '线路名带 ' + VER + ' 才是新版；播放内核保持「自动」'].filter(Boolean).join('\n\n');
    const lines = d.lines.map(function (line, li) {
      return {
        name: '线路' + (li + 1) +
          (line.episodes.length > 1 ? '·' + line.episodes.length + '集' : '') + ' ' + VER,
        episodes: line.episodes.map(function (ep) {
          return { id: epId([id, line.sid, ep.nid]), name: ep.name };
        })
      };
    });
    return detailOut(d.title, cover, desc, [], lines, d.actor.slice(0, 60));
  },
  async play(arg) {
    const parts = parseEpId(String((arg && (arg.episodeId || arg.id)) || ''));
    if (parts.length < 3) throw host.error('E_PARSE', NAME + ' 播放信息无效，返回详情重新进入');
    const html = await getHtml(SITE + '/vodplay/' + parts[0] + '-' + parts[1] + '-' +
      parts[2] + '.html', SITE + '/voddetail/' + parts[0] + '.html');
    const m = html.match(/var player_data = (\{[\s\S]*?\})<\/script>/);
    if (!m) throw host.error('E_PARSE', NAME + ' 播放页无播放数据，换一集试试');
    let pd = null;
    try { pd = JSON.parse(m[1]); } catch (e) {}
    if (!pd || !pd.url) throw host.error('E_PARSE', NAME + ' 播放数据异常，换一集试试');
    let url = String(pd.url);
    if (Number(pd.encrypt) === 2) url = unescapeUrl(b64decode(url));
    else if (Number(pd.encrypt) === 1) url = unescapeUrl(url);
    const st = await streamFromUrl(url, '线路' + parts[1],
      SITE + '/vodplay/' + parts[0] + '-' + parts[1] + '-' + parts[2] + '.html');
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
