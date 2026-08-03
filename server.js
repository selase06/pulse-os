// Pulse OS Chat Server v4
// Price proxy uses Yahoo Finance v8 chart (one call per ticker, robust)
const http=require('http');const{WebSocketServer}=require('ws');const fs=require('fs');const path=require('path');
const PORT=8091,DATA_DIR='/app/data',MSG_FILE=path.join(DATA_DIR,'messages.json'),WATCH_FILE=path.join(DATA_DIR,'watchlist.json'),MAX_HIST=500;
const OLLAMA=process.env.OLLAMA_HOST||'http://10.0.0.150:11434',MODEL=process.env.OLLAMA_MODEL||'gemma3:4b';
function ensureDir(){if(!fs.existsSync(DATA_DIR))fs.mkdirSync(DATA_DIR,{recursive:true});}
function loadJSON(f,d){try{ensureDir();if(fs.existsSync(f))return JSON.parse(fs.readFileSync(f,'utf8'));}catch(e){}return d;}
function saveJSON(f,d){try{ensureDir();fs.writeFileSync(f,JSON.stringify(d,null,2),'utf8');}catch(e){}}
let messages=loadJSON(MSG_FILE,[]),watchlist=loadJSON(WATCH_FILE,[]);
const clients=new Map();let portfolioCtx=null;
let _crumb=null,_cookie=null;
function broadcast(d){const p=JSON.stringify(d);wss.clients.forEach(ws=>{if(ws.readyState===1)ws.send(p);});}
function broadcastExcept(d,ex){const p=JSON.stringify(d);wss.clients.forEach(ws=>{if(ws!==ex&&ws.readyState===1)ws.send(p);});}
function onlineUsers(){return[...clients.values()].map(c=>c.name).filter(Boolean);}
function sendPresence(){broadcast({type:'presence',users:onlineUsers()});}
function genId(){return Date.now()+'_'+Math.random().toString(36).slice(2,7);}
function pushMsg(r){messages.push(r);if(messages.length>MAX_HIST)messages.shift();saveJSON(MSG_FILE,messages);broadcast({type:'message',message:r});}

// ── Yahoo Finance with crumb auth ─────────────────────────────
async function getYahooCrumb(){
  // Step 1: get cookie
  const r1=await fetch('https://fc.yahoo.com',{headers:{'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36','Accept':'*/*'}});
  const cookie=r1.headers.get('set-cookie')||'';
  // Step 2: get crumb using cookie
  const r2=await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb',{headers:{'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36','Cookie':cookie,'Accept':'*/*'}});
  const crumb=await r2.text();
  if(!crumb||crumb.includes('<html>')) throw new Error('Bad crumb: '+crumb.slice(0,50));
  _cookie=cookie;_crumb=crumb;
  console.log('[Yahoo] Got crumb:',crumb.slice(0,20)+'...');
  return{crumb,cookie};
}

async function fetchYahooQuotes(tickers){
  // Try crumb-authenticated v7
  if(!_crumb){try{await getYahooCrumb();}catch(e){console.warn('[Yahoo] Crumb failed:',e.message);}}
  if(_crumb){
    try{
      const url='https://query1.finance.yahoo.com/v7/finance/quote?symbols='+tickers.join(',')
        +'&fields=regularMarketPrice,regularMarketChange,regularMarketChangePercent,regularMarketPreviousClose'
        +'&crumb='+encodeURIComponent(_crumb);
      const r=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36','Cookie':_cookie||'','Accept':'application/json','Accept-Language':'en-US,en;q=0.9'}});
      if(r.status===401||r.status===403){_crumb=null;_cookie=null;throw new Error('Auth expired');}
      if(!r.ok) throw new Error('Yahoo v7 HTTP '+r.status);
      const d=await r.json();
      const results=(d.quoteResponse&&d.quoteResponse.result)||[];
      if(results.length) return results;
    }catch(e){console.warn('[Yahoo] v7 failed:',e.message);}
  }
  // Fallback: v8 chart per ticker (no auth needed)
  const results=[];
  for(const ticker of tickers){
    try{
      const r=await fetch('https://query1.finance.yahoo.com/v8/finance/chart/'+ticker+'?interval=1d&range=1d',{
        headers:{'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36','Accept':'application/json','Accept-Language':'en-US,en;q=0.9','Referer':'https://finance.yahoo.com/'}
      });
      if(!r.ok) continue;
      const d=await r.json();
      const meta=d.chart&&d.chart.result&&d.chart.result[0]&&d.chart.result[0].meta;
      if(!meta) continue;
      results.push({symbol:ticker,regularMarketPrice:meta.regularMarketPrice||0,regularMarketChange:(meta.regularMarketPrice||0)-(meta.previousClose||0),regularMarketChangePercent:meta.previousClose?((meta.regularMarketPrice-meta.previousClose)/meta.previousClose*100):0,regularMarketPreviousClose:meta.previousClose||0});
    }catch(e){console.warn('[Yahoo] v8 failed for '+ticker+':',e.message);}
  }
  return results;
}

async function askOllama(sys,msg){const r=await fetch(OLLAMA+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,stream:false,messages:[{role:'system',content:sys},{role:'user',content:msg}]})});if(!r.ok)throw new Error('Ollama '+r.status);const d=await r.json();return(d.message&&d.message.content)?d.message.content.trim():'No response.';}
function sysPrompt(){const base='You are Pulse AI, sharp portfolio coach. Direct, under 200 words.';if(!portfolioCtx)return base;const p=portfolioCtx;return base+'\nPORTFOLIO:\n'+(p.positions||[]).map(x=>x.ticker+': $'+x.val+' | '+(x.totalPct>=0?'+':'')+x.totalPct+'%').join('\n')+'\nTotal: $'+p.total;}

const httpServer=http.createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
  if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
  res.setHeader('Content-Type','application/json');
  const url=req.url.split('?')[0];const params=new URL('http://x'+req.url).searchParams;
  if(url==='/quotes'&&req.method==='GET'){
    const syms=(params.get('symbols')||'').split(',').filter(Boolean);
    if(!syms.length){res.writeHead(400);res.end('{}');return;}
    try{const q=await fetchYahooQuotes(syms);console.log('[Quotes] OK:',syms.join(','));res.end(JSON.stringify({ok:true,quotes:q}));}
    catch(e){console.error('[Quotes]',e.message);res.writeHead(500);res.end(JSON.stringify({ok:false,error:e.message}));}
  }else if(url==='/health'){res.end(JSON.stringify({ok:true,online:onlineUsers(),messages:messages.length,model:MODEL,hasPortfolio:!!portfolioCtx,hasCrumb:!!_crumb}));
  }else if(url==='/history'){res.end(JSON.stringify(messages.slice(-50)));
  }else if(url==='/search'){const q=params.get('q')||'';res.end(JSON.stringify(messages.filter(m=>m.text&&m.text.toLowerCase().includes(q.toLowerCase())).slice(-30)));
  }else if(url==='/watchlist'){res.end(JSON.stringify(watchlist));
  }else if(url==='/portfolio'&&req.method==='POST'){let b='';req.on('data',d=>b+=d);req.on('end',()=>{try{portfolioCtx=JSON.parse(b);res.end(JSON.stringify({ok:true}));}catch(e){res.writeHead(400);res.end('{}');}});
  }else if(url==='/alert'&&req.method==='POST'){let b='';req.on('data',d=>b+=d);req.on('end',()=>{try{const a=JSON.parse(b);pushMsg({id:genId(),user:'\u26a0\ufe0f Alert',text:a.message||'Alert',ts:new Date().toISOString(),type:'alert',reactions:{}});res.end(JSON.stringify({ok:true}));}catch(e){res.writeHead(400);res.end('{}');}});
  }else{res.writeHead(404);res.end('{}');}
});
const wss=new WebSocketServer({server:httpServer});
wss.on('connection',ws=>{
  clients.set(ws,{name:''});ws.send(JSON.stringify({type:'history',messages:messages.slice(-50)}));ws.send(JSON.stringify({type:'watchlist',items:watchlist}));
  ws.on('message',async raw=>{
    try{const msg=JSON.parse(raw.toString());const client=clients.get(ws);
      if(msg.type==='ping')return;
      if(msg.type==='join'&&msg.user){client.name=String(msg.user).substring(0,24);sendPresence();return;}
      if(msg.type==='typing'&&msg.user){broadcastExcept({type:'typing',user:String(msg.user).substring(0,24)},ws);return;}
      if(msg.type==='react'&&msg.msgId&&msg.emoji){const t=messages.find(m=>m.id===msg.msgId);if(t){if(!t.reactions)t.reactions={};const e=String(msg.emoji).substring(0,4);t.reactions[e]=(t.reactions[e]||0)+1;saveJSON(MSG_FILE,messages);broadcast({type:'reaction',msgId:msg.msgId,reactions:t.reactions});}return;}
      if(msg.type==='read'&&msg.msgId){broadcastExcept({type:'read',msgId:msg.msgId,user:client.name},ws);return;}
      if(msg.type==='vote'&&msg.msgId&&msg.vote){const t=messages.find(m=>m.id===msg.msgId&&m.type==='proposal');if(t){if(!t.votes)t.votes={};t.votes[client.name]=msg.vote;saveJSON(MSG_FILE,messages);broadcast({type:'vote_update',msgId:msg.msgId,votes:t.votes});}return;}
      if(msg.type==='watchlist_add'&&msg.ticker){const t=String(msg.ticker).toUpperCase().substring(0,10);if(!watchlist.includes(t)){watchlist.push(t);saveJSON(WATCH_FILE,watchlist);}broadcast({type:'watchlist',items:watchlist});return;}
      if(msg.type==='watchlist_remove'&&msg.ticker){watchlist=watchlist.filter(t=>t!==msg.ticker.toUpperCase());saveJSON(WATCH_FILE,watchlist);broadcast({type:'watchlist',items:watchlist});return;}
      if(msg.type==='message'&&msg.user&&msg.text){
        const text=String(msg.text).substring(0,500),user=String(msg.user).substring(0,24);
        const pm=text.match(/^(?:propose:|\/trade)\s+(BUY|SELL)\s+(\w+)\s+\$?([\d.]+)/i);
        if(pm){pushMsg({id:genId(),user,text,ts:new Date().toISOString(),type:'proposal',reactions:{},votes:{},proposal:{action:pm[1].toUpperCase(),ticker:pm[2].toUpperCase(),amount:parseFloat(pm[3])}});return;}
        const rec={id:genId(),user,text,ts:new Date().toISOString(),type:'message',replyTo:msg.replyTo||null,reactions:{}};pushMsg(rec);
        const ai=text.match(/^@ai\s+(.+)/i);
        if(ai){const tid=genId();broadcast({type:'typing_ai',id:tid});try{const ans=await askOllama(sysPrompt(),ai[1]);pushMsg({id:genId(),user:'\u2746 Pulse AI',text:ans,ts:new Date().toISOString(),type:'ai',reactions:{},replyTo:rec.id,replaceTyping:tid});}catch(e){pushMsg({id:genId(),user:'\u2746 Pulse AI',text:'Ollama offline.',ts:new Date().toISOString(),type:'ai',reactions:{},replaceTyping:tid});}}
        const tm=text.match(/\$([A-Z]{1,5})/g);
        if(tm&&portfolioCtx){const tks=[...new Set(tm.map(t=>t.slice(1)))];const lines=tks.map(t=>{const p=(portfolioCtx.positions||[]).find(x=>x.ticker===t);return p?t+': $'+p.price+' | '+(p.totalPct>=0?'+':'')+p.totalPct+'%':null;}).filter(Boolean);if(lines.length)setTimeout(()=>pushMsg({id:genId(),user:'\ud83d\udcc8 Quote',text:lines.join('\n'),ts:new Date().toISOString(),type:'quote',reactions:{}}),300);}
      }
    }catch(e){console.error('WS:',e.message);}
  });
  ws.on('close',()=>{clients.delete(ws);sendPresence();});
});
httpServer.listen(PORT,'0.0.0.0',()=>{
  console.log('\u2713 Pulse Chat v4 port '+PORT+' | '+OLLAMA);
  // Pre-fetch crumb on startup
  getYahooCrumb().then(()=>console.log('[Yahoo] Crumb ready')).catch(e=>console.warn('[Yahoo] Crumb startup failed:',e.message));
});
