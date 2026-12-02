'use strict';
const people=['','杨海龙','夏斯炫','俞佳珣','孙玛丽','雷斯伃'];
const aliases=['','楊海龍','夏斯炫','俞佳珣','孫瑪麗','雷斯伃'];
const tags=['直接批判','個人遭遇式批判','私人痛苦','其他'];
const anchorTypes=['地名','機構','人名','戰爭','工作','金錢','其他'];
const yes=['是','否','?'];
const stages={pilot:'共同試標',main:'正式主標',review:'獨立複核'};
const schema={
 pilot:[['tag','主標籤',tags,1],['why','證據說明','text',1]],
 main:[['tag','主標籤',tags,1],['why','歌詞證據（一句中文）','text',1],['details','社會線索（選填）','checks']],
 review:[['tag','複核標籤',tags,1],['why','複核證據說明','text',1]],
};
const legacyMainFields=[
 ['sub','副標籤',tags],
 ['part','證據段落',['主歌','副歌','橋段','前奏/尾段','全曲']],
 ['falseHit','錨點誤判',yes],
 ['candidate','細讀候選',yes],
 ['doubt','曲風／國籍疑問','text'],
 ['memo','備註','text']
];
const songs=new Map(DATA.songs.map(s=>[s.id,s]));
const prefix='rock-h:'+DATA.fingerprint+':';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let library=get('parallel/v1',{});
let owner=0,stage='',song=null,mode='both',search='',timer;
const app=$('app');
function tell(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4300)}
function save(k,v){try{localStorage.setItem(prefix+k,JSON.stringify(v));return true}catch{alert('瀏覽器無法儲存。請檢查可用空間及本機儲存權限，再重試。');return false}}
function get(k,fallback=null){const v=localStorage.getItem(prefix+k);return v===null?fallback:JSON.parse(v)}
function taskKey(n,t,id){return 'r/'+n+'/'+t+'/'+id}
function record(n,t,id){return get(taskKey(n,t,id),{v:{},done:false})}
function assigned(n,t,s){switch(t){case 'pilot':return !!s.pilot;case 'main':return s.main===n;case 'review':return s.review===n;default:return false}}
function tasks(n,t){const arr=DATA.songs.filter(s=>assigned(n,t,s));if(t==='pilot')return arr.sort((a,b)=>a.pilot-b.pilot);return arr}
function confirmed(n,t,s){const r=record(n,t,s.id);return r.done&&tags.includes(r.v.tag)}
function status(n,t,s){return confirmed(n,t,s)?'已確認':Object.keys(record(n,t,s.id).v).length?'草稿':'待標注'}
let view='login';
$('brandBack').onclick=()=>{if(view==='login')return;if(view==='dashboard')login();else dashboard()};
function header(){ $('who').textContent=owner?people[owner]+' · '+owner+' 號':'';$('leave').hidden=!owner}
function login(){
 view='login';owner=0;stage='';header();
 app.innerHTML=`<section class="entry">
  <div class="entry-cover">
   <p class="entry-period">1965–2015 <span>Billboard 年終榜</span></p>
   <h1>美國搖滾<br>歌詞標注</h1>
   <p>當搖滾唱出個人的痛苦，<br>歌詞還在批判什麼？</p>
   <div class="entry-disc" aria-hidden="true"></div>
  </div>
  <form class="entry-form" id="login">
   <h2>進入我的工作台</h2>
   <p>輸入姓名，即可查看分配給你的歌曲。</p>
   <label for="name">組員姓名</label>
   <input id="name" autocomplete="name" required placeholder="輸入中文全名" maxlength="30" aria-describedby="loginerr">
   <p id="loginerr" role="alert" class="error"></p>
   <button class="primary" type="submit">進入工作台</button>
  </form>
 </section>`;
 $('login').onsubmit=e=>{e.preventDefault();const name=$('name').value.replace(/\s+/g,'').normalize('NFKC');owner=people.findIndex((p,i)=>i>0&&(p===name||aliases[i]===name));if(owner<1){owner=0;$('loginerr').textContent='姓名未在 H 組名冊中，請核對全名。';return}dashboard()}}
$('leave').onclick=login;
$('guide').onclick=()=>{$('guideText').innerHTML='<h2>標注手冊</h2><p>先讀英文全曲，找出敘事者、具體遭遇和造成遭遇的力量，再選主導全曲的寫法。</p>'+DATA.rules.filter(r=>r[0].startsWith('標籤')||r[0].includes('優先')).map(r=>'<h3>'+esc(r[0])+'</h3><p>'+esc(r[1])+'</p>').join('')+'<p>證據不足時可保留草稿，討論後再確認。中文譯文輔助理解，證據與段落以英文及實際演唱版本核對。</p>';$('manual').showModal()};
$('closeGuide').onclick=()=>$('manual').close();
function dashboard(){view='dashboard';stage='';header();const roles=Object.keys(stages).filter(t=>tasks(owner,t).length);
 app.innerHTML='<section class="dash"><div class="topline"><div><p class="eyeline">CUS6043 · H 組</p><h1>'+esc(people[owner])+'的工作台</h1><p>挑一首歌，聽見字句背後的聲音。</p></div><div class="actions"><button id="restore">匯入我的備份</button><button class="primary" id="export">匯出我的結果</button></div></div><div class="cards task-cards">'+roles.map(t=>{const a=tasks(owner,t),done=a.filter(s=>confirmed(owner,t,s)).length;return '<button class="card" data-stage="'+t+'"><span class="card-symbol" aria-hidden="true">'+({pilot:'♫',main:'▤',review:'◎'}[t])+'</span><strong>'+stages[t]+'</strong><small>'+done+' / '+a.length+' 已確認</small><span class="track"><i style="width:'+100*done/a.length+'%"></i></span></button>'}).join('')+'<button class="card" id="readAll"><span class="card-symbol" aria-hidden="true">Aa</span><strong>雙語閱讀</strong><small>查看自己負責的歌曲與譯文</small></button><button class="card" id="checkDone"><span class="card-symbol" aria-hidden="true">✓</span><strong>已標注檢查</strong><small>回看已確認的標籤與證據</small></button></div><p class="foot">換裝置或交件前，請匯出個人結果檔。組內以檔案合併進度。</p><details class="materials"><summary>閱讀材料與校訂</summary><p class="small" id="lyrCount"></p><button id="corpus">匯入更新的雙語材料</button></details>'+'</section>';
 app.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>openStage(b.dataset.stage));$('export').onclick=exportMine;$('restore').onclick=()=>chooseFiles('.json',false,files=>mergeFiles(files,false));$('corpus').onclick=loadCorpus;$('readAll').onclick=()=>collection(false);$('checkDone').onclick=()=>collection(true);
 $('lyrCount').textContent='已載入英文原文 '+Object.keys({...INCLUDED,...library,...get('corpus',{})}).length+' / 201 首（含額外試標曲）。已備繁中對照 '+Object.keys({...INCLUDED,...library}).length+' 首。';
}
function collection(doneOnly){view='collection';stage='';header();
 const records=Object.keys(stages).flatMap(t=>tasks(owner,t).filter(s=>!doneOnly||confirmed(owner,t,s)).map(s=>({t,s})));
 app.innerHTML='<section class="dash"><button id="collectionBack">返回我的任務</button><h1>'+(doneOnly?'已標注檢查':'雙語閱讀')+'</h1><p>點選歌曲返回對應的標注頁。</p><div class="cards">'+records.map(({t,s})=>'<button class="card" data-kind="'+t+'" data-song="'+s.id+'"><strong>'+esc(s.title)+'</strong><small>'+stages[t]+' · '+esc(s.artist)+'</small><small>'+esc(record(owner,t,s.id).v.tag||'待標注')+'</small></button>').join('')+'</div>'+(records.length?'':'<p class="note">目前還沒有已確認的標注。</p>')+'</section>';
 $('collectionBack').onclick=dashboard;app.querySelectorAll('[data-song]').forEach(b=>b.onclick=()=>{stage=b.dataset.kind;song=songs.get(b.dataset.song);search='';desk()})}
function openStage(t){stage=t;search='';const list=tasks(owner,t);song=list.find(s=>!confirmed(owner,t,s))||list[0];desk()}
function matching(){const term=search.trim().toLowerCase();return tasks(owner,stage).filter(s=>(!term||[s.title,s.artist,s.id].join(' ').toLowerCase().includes(term)))}
function drawList(){const full=tasks(owner,stage);$('listProgress').textContent=full.filter(s=>confirmed(owner,stage,s)).length+' / '+full.length+' 已確認';const a=matching();$('items').innerHTML=a.map(s=>'<button class="item '+(s.id===song.id?'on':'')+'" data-id="'+s.id+'"><small>'+s.id+' · '+status(owner,stage,s)+'</small>'+esc(s.title)+'</button>').join('')||'<p>沒有符合的曲目</p>';$('items').querySelectorAll('button').forEach(b=>b.onclick=()=>{song=songs.get(b.dataset.id);desk()})}
function chunks(text){if(!text)return [];return text.trim().split(/\n+/).filter(Boolean).flatMap(line=>{const words=line.split(/\s+/);const out=[];for(let i=0;i<words.length;i+=65)out.push(words.slice(i,i+65).join(' '));return out})}
function pairsFor(id){return library[id]||INCLUDED[id]||null}
function lyric(id){return get('corpus',{})[id]||''}
function translationKey(id){return (pairsFor(id)?'zh/aligned-v1/':'zh/')+id}
function desk(){view='desk';const s=song;app.innerHTML='<section class="desk"><aside class="panel list"><button id="back">我的任務</button><h3>'+stages[stage]+'</h3><input id="search" aria-label="搜尋曲目" placeholder="搜尋歌名、歌手或 ID" value="'+esc(search)+'">'+'<p class="small" id="listProgress"></p><div id="items"></div></aside><article class="panel reader"><div class="eyeline">'+s.id+'　/　'+s.year+' 年 · 年榜第 '+s.rank+' 名</div><h1 lang="en">'+esc(s.title)+'</h1><p class="artist">'+esc(s.artist)+'</p><a href="'+esc(s.link)+'" target="_blank" rel="noopener noreferrer">查閱原詞與段落（Genius）</a><div id="reading"></div></article><section class="panel"><div class="eyeline">'+stages[stage]+'</div><h2>人工標注</h2><div id="form"></div></section></section>';
 $('back').onclick=dashboard;$('search').oninput=e=>{search=e.target.value;drawList()};drawList();reader();form()}
function reader(){const s=song,r=$('reading');const pairs=pairsFor(s.id);const lines=pairs?pairs.map(x=>x[0]):chunks(lyric(s.id));const translations=get(translationKey(s.id),pairs?pairs.map(x=>x[1]):[]);let metrics='';
 if(s.counts){const [words,i,we,you,share]=s.counts;metrics='<details><summary>檢視自動指標</summary><p>詞數 '+words+' · I '+i+' · we '+we+' · you '+you+' · we/(I+we) '+(i+we?(100*share).toFixed(1)+'%':'無分母')+'</p><p>'+s.anchors.map((a,i)=>esc(['地名','機構','人名','戰爭','工作','金錢'][i])+'：'+esc(a||'—')).join('　')+'</p></details>'}
 r.innerHTML=metrics+(s.pilot&&stage==='pilot'?'<p class="small">正式樣本：'+esc(s.pilotScope)+'</p>':'')+
 '<div class="switch">'+[['both','中英對照'],['en','只看英文'],['zh','只看中文']].map(([k,t])=>'<button data-mode="'+k+'" aria-pressed="'+(mode===k)+'" class="'+(mode===k?'on':'')+'">'+t+'</button>').join('')+'</div>'+(lines.length?'<div class="actions"><button id="translate">'+(pairs?'重新機譯':'翻譯成繁體中文')+'</button><button id="editZh">編輯對照譯文</button></div><p class="small" id="translationStatus">' +(pairs?'繁體中文機器初譯 · '+lines.length+' 個閱讀區塊。':'尚未載入組內譯文。')+' 原資料缺少正式分段，主歌及副歌位置請核對原詞。</p><div id="blocks">'+lines.map((l,i)=>'<div class="pair '+(mode==='both'?'':'single')+'"><small class="block-id">區塊 '+String(i+1).padStart(2,'0')+'</small>'+(mode!=='zh'?'<div class="english" lang="en">'+esc(l)+'</div>':'')+(mode!=='en'?'<div class="chinese">'+esc(translations[i]||'尚無譯文')+'</div>':'')+'</div>').join('')+'</div>':'<p class="note">請載入組內歌詞檔，或從上方連結查閱英文原詞。</p><button id="needCorpus">載入組內雙語材料</button>');
 r.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;reader()});if($('needCorpus'))$('needCorpus').onclick=loadCorpus;if(!lines.length)return;
 $('translate').onclick=()=>translateSong(s,lines);$('editZh').onclick=()=>{const box=document.createElement('div');box.className='box';box.innerHTML='<h3>逐塊校訂中文譯文</h3>'+lines.map((l,i)=>'<label class="field"><span>英文區塊 '+(i+1)+'</span><small lang="en">'+esc(l)+'</small><textarea data-zh="'+i+'">'+esc(translations[i]||'')+'</textarea></label>').join('')+'<button id="saveZh" class="primary">儲存對照譯文</button> <button id="cancelZh">取消</button>';r.replaceChildren(box);$('cancelZh').onclick=reader;$('saveZh').onclick=()=>{if(save(translationKey(s.id),[...box.querySelectorAll('textarea')].map(x=>x.value)))reader()}}}
async function translateSong(s,lines){const button=$('translate'),msg=$('translationStatus');button.disabled=true;msg.textContent='正在準備本機翻譯模型…';let tr;try{
 if(!globalThis.Translator)throw Error('此瀏覽器未提供本機翻譯。可用支援的桌面 Chrome，或選「編輯對照譯文」。');
 if(get(translationKey(s.id),[]).some(Boolean)&&!confirm('以機器初譯取代本曲已儲存的譯文？')){msg.textContent='已保留現有譯文。';return}
 tr=await Translator.create({sourceLanguage:'en',targetLanguage:'zh-Hant',monitor(m){m.addEventListener('downloadprogress',e=>msg.textContent='正在下載本機翻譯模型 '+Math.round(e.loaded*100)+'%')}});
 const out=[];for(const line of lines){msg.textContent='翻譯中 '+(out.length+1)+' / '+lines.length;out.push(await tr.translate(line))}
 if(!save(translationKey(s.id),out))return;if(song===s&&stage&&$('reading')){mode='both';reader()}tell('已儲存機器初譯，請按英文核對。')
 }catch(e){msg.textContent='翻譯未完成。'+e.message+' 可在「編輯對照譯文」貼入中文。'}finally{tr?.destroy?.();button.disabled=false}}
function fieldHtml([key,label,type,required],v){const head='<span>'+label+(required?' *':'')+'</span>',val=v[key]??'';
 if(type==='checks')return '<details class="field" id="detailField"'+(val?' open':'')+'><summary>'+label+'</summary><div class="checklist">'+anchorTypes.map(a=>'<label><input type="checkbox" data-detail="'+a+'" '+(val.split('、').includes(a)?'checked':'')+'> '+a+'</label>').join('')+'</div></details>';
 let control;if(Array.isArray(type))control='<select data-key="'+key+'"><option value="">請選擇</option>'+type.map(o=>'<option '+(val===o?'selected':'')+' value="'+esc(o)+'">'+esc(o)+'</option>').join('')+'</select>';
 else control='<textarea data-key="'+key+'" placeholder="用一句話指出支持你判斷的歌詞細節">'+esc(val)+'</textarea>';return '<label class="field">'+head+control+'</label>'}
function form(){const box=$('form'),r=record(owner,stage,song.id);box.innerHTML=' '+(stage==='review'?'<p class="note">請獨立閱讀，填寫自己的標籤及證據。</p>':'')+'<p class="small" id="state">'+status(owner,stage,song)+'　·　* 必填</p>'+schema[stage].map(f=>fieldHtml(f,r.v)).join('')+'<div class="bar actions"><button id="prev">上一首</button><button class="primary" id="next">確認並繼續</button></div>';
 const updateDetails=()=>{if($('detailField'))$('detailField').hidden=!['個人遭遇式批判','私人痛苦'].includes(box.querySelector('[data-key=tag]').value)};
 updateDetails();
 const read=()=>{const v={...r.v};box.querySelectorAll('[data-key]').forEach(el=>v[el.dataset.key]=el.value.trim());if($('detailField'))v.details=$('detailField').hidden?'':[...box.querySelectorAll('[data-detail]:checked')].map(e=>e.dataset.detail).join('、');return v};
 box.oninput=e=>{if(!e.target.matches('select,textarea,input'))return;updateDetails();if(save(taskKey(owner,stage,song.id),{v:read(),done:false,at:new Date().toISOString()})){$('state').textContent='草稿已儲存　·　* 必填';drawList()}};
 $('prev').onclick=()=>{const l=matching(),i=l.indexOf(song);if(i>0){song=l[i-1];desk()}};$('prev').disabled=matching().indexOf(song)<=0;
 $('next').onclick=()=>{const v=read();const miss=schema[stage].find(([k,l,t,req])=>req&&!v[k]);if(miss){box.querySelector('[data-key='+miss[0]+']').focus();tell('請填寫「'+miss[1]+'」。');return}
 if(!save(taskKey(owner,stage,song.id),{v,done:true,at:new Date().toISOString()}))return;
 const l=matching(),i=l.indexOf(song),next=[...l.slice(i+1),...l.slice(0,i)].find(x=>!confirmed(owner,stage,x));if(next){song=next;desk()}else dashboard();tell('已確認並儲存。')}}
function chooseFiles(accept,multiple,fn){const inp=document.createElement('input');inp.type='file';inp.accept=accept;inp.multiple=multiple;inp.onchange=async()=>{try{if(inp.files.length)await fn([...inp.files])}catch(e){alert('無法完成：'+e.message)}};inp.click()}
function download(filename,blob){const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function outputRows(n){const rows=[];for(const t of Object.keys(stages))for(const s of tasks(n,t)){const r=get(taskKey(n,t,s.id));if(r)rows.push({stage:t,id:s.id,...r})}return rows}
function exportMine(){const file={version:1,project:DATA.fingerprint,owner,name:people[owner],rows:outputRows(owner)};const stamp=new Date().toISOString().replace(/[:.]/g,'-');download('H組_'+owner+'號_'+people[owner]+'_'+stamp+'.json',new Blob([JSON.stringify(file,null,2)],{type:'application/json'}))}
function validate(b,all){if(Array.isArray(b.rows))for(const r of b.rows){if(r.v?.tag==='?'){r.v.tag='';r.done=false}if(r.v?.sub==='?'){r.v.sub='';r.done=false}}if(b.version!==1||b.project!==DATA.fingerprint||!Number.isInteger(b.owner)||b.owner<1||b.owner>5||b.name!==people[b.owner]||!Array.isArray(b.rows)||(!all&&b.owner!==owner))throw Error('檔案版本、組員或原始曲單不符。');const keys=new Set();
 for(const r of b.rows){const s=songs.get(r.id);if(!s||!Object.hasOwn(stages,r.stage)||!assigned(b.owner,r.stage,s)||keys.has(r.stage+r.id)||typeof r.done!=='boolean'||!r.v||typeof r.v!=='object'||Array.isArray(r.v))throw Error('無效或重複的任務。');keys.add(r.stage+r.id);
 const fields=r.stage==='main'?[...schema.main,...legacyMainFields]:schema[r.stage];
 for(const k of Object.keys(r.v))if(!fields.some(f=>f[0]===k)||typeof r.v[k]!=='string'||r.v[k].length>32000)throw Error('欄位格式有誤。');
 for(const [k,label,type,req] of fields){const v=r.v[k]||'';if(r.done&&req&&!v.trim()||v&&Array.isArray(type)&&!type.includes(v)||v&&type==='checks'&&v.split('、').some(c=>!anchorTypes.includes(c)))throw Error('請核對欄位「'+label+'」。')}
 }}
async function mergeFiles(files,all){const bundles=[];for(const f of files){const b=JSON.parse(await f.text());validate(b,all);bundles.push(b)}
 const batch=new Map();let added=0,kept=0;
 for(const b of bundles)for(const r of b.rows){const key=taskKey(b.owner,r.stage,r.id),old=batch.get(key)||get(key);
 const incoming={v:r.v,done:r.done,at:r.at,source:r.source};
 if(old){if(JSON.stringify(old.v)===JSON.stringify(r.v)&&old.done===r.done&&old.source===r.source)continue;
 if(!confirm(people[b.owner]+' · '+r.id+' · '+stages[r.stage]+' 有兩個版本。\n現有：'+JSON.stringify(old.v)+'\n匯入：'+JSON.stringify(r.v)+'\n確定使用匯入版本？取消會保留現有版本。')){kept++;continue}}
 batch.set(key,incoming)}
 for(const [k,v] of batch){if(!save(k,v))break;added++}if(LEADER)leaderPage();else dashboard();tell('已合併 '+added+' 筆，保留現有衝突版本 '+kept+' 筆。')}
const xmlParser=new DOMParser(),xmlWriter=new XMLSerializer();
function parseXml(text){const d=xmlParser.parseFromString(text,'application/xml');if(d.getElementsByTagName('parsererror').length)throw Error('Excel XML 無法讀取。');return d}
async function loadWorkbookLyrics(file){const z=await JSZip.loadAsync(file),ss=z.file('xl/sharedStrings.xml');const strings=ss?[...parseXml(await ss.async('string')).getElementsByTagName('si')].map(el=>el.textContent):[];
 const sheet=z.file('xl/worksheets/sheet1.xml');if(!sheet)throw Error('Excel 缺少第一個工作表。');const d=parseXml(await sheet.async('string'));return [...d.getElementsByTagName('row')].map(row=>{const cells={};for(const c of row.getElementsByTagName('c')){const col=c.getAttribute('r').replace(/\d/g,'');cells[col]=c.getAttribute('t')==='s'?strings[Number(c.textContent)]:c.textContent}return cells})}
function loadCorpus(){chooseFiles('.xlsx',false,async([f])=>{const [head,...rows]=await loadWorkbookLyrics(f);const col=v=>Object.keys(head||{}).find(k=>v.includes(head[k]));const idCol=col(['ID','曲目ID']),enCol=col(['Lyrics','英文歌詞','歌詞']);if(!idCol||!enCol)throw Error('請使用含 ID 與 Lyrics 欄的組內歌詞檔。');
 const zhCol=col(['繁體中文','中文譯文']),data={...get('corpus',{})},next={...library};let count=0;
 for(const r of rows){const s=songs.get(r[idCol]);if(!(s?.main||s?.pilot)||!r[enCol]?.trim())continue;
 const english=r[enCol].trim();if(zhCol){const en=english.split(/\r?\n/),zh=(r[zhCol]||'').trim().split(/\r?\n/);
 if(en.length!==zh.length||zh.some(t=>!t.trim()))throw Error(s.id+' 的中英區塊數量不符。請使用原雙語檔。');
 next[s.id]=en.map((line,i)=>[line,zh[i]])}else data[s.id]=english;count++}
 if(!count)throw Error('沒有與本組曲目 ID 相符的歌詞。');
 if(zhCol){if(!save('parallel/v1',next))return;library=next}else if(!save('corpus',data))return;
 if(stage)reader();else dashboard();tell('已載入 '+count+' 首'+(zhCol?'中英對照。':'英文歌詞。'))})}
async function writeExcel(){const zip=await JSZip.loadAsync(DATA.template,{base64:true});const docs=new Map();
 for(const n of [2,3,4,5,8])docs.set(n,parseXml(await zip.file('xl/worksheets/sheet'+n+'.xml').async('string')));
 const maps=new Map([...docs].map(([k,d])=>[k,new Map([...d.getElementsByTagName('c')].map(c=>[c.getAttribute('r'),c]))]));
 function put(n,col,row,val){if(!val)return;const addr=col+row;const d=docs.get(n),cell=maps.get(n).get(addr);if(!cell)throw Error('原表缺少儲存格 '+addr);if(cell.getElementsByTagName('f').length)throw Error('此儲存格含有公式 '+addr);const ns=d.documentElement.namespaceURI;const wrap=d.createElementNS(ns,'is'),txt=d.createElementNS(ns,'t');txt.textContent=val;wrap.append(txt);cell.replaceChildren(wrap);cell.setAttribute('t','inlineStr')}
 for(let n=1;n<=5;n++){put(2,'B',n+1,people[n]);for(const r of outputRows(n)){const s=songs.get(r.id);if(!confirmed(n,r.stage,s))continue;const v=r.v;
 switch(r.stage){case 'pilot':put(3,['','F','H','J','L','N'][n],s.pilot,v.tag);put(3,['','G','I','K','M','O'][n],s.pilot,v.why);break;
 case 'main':for(const [k,c] of Object.entries({tag:'W',sub:'X',part:'Y',why:'Z',details:'AA',falseHit:'AB',candidate:'AC',doubt:'AD',memo:'AE'}))put(4,c,s.mainRow,v[k]);break;
 case 'review':put(5,'G',s.reviewRow,v.tag);put(5,'H',s.reviewRow,v.why);break;
 }
 }}
 for(const [n,d] of docs)zip.file('xl/worksheets/sheet'+n+'.xml',xmlWriter.serializeToString(d));
 download('CUS6043_H組_人工標注表.xlsx',await zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));tell('已匯出已確認記錄。主標、複核及終判分欄保存。')}
function leaderPage(){
 app.innerHTML='<section class="dash"><div class="topline"><div><p class="eyeline">CUS6043 · H 組</p><h1>組長收件匯總</h1></div></div><div class="box"><p>選取五位組員交來的 JSON，可分批匯入。確認每人進度後下載原格式 Excel。</p><div class="actions"><button id="merge" class="primary">匯入組員結果檔</button><button id="excel">下載 Colab 用標注表</button></div></div><div class="box" style="overflow:auto"><table><thead><tr><th>組員</th><th>共同試標</th><th>正式主標</th><th>獨立複核</th></tr></thead><tbody>'+
 people.slice(1).map((name,i)=>'<tr><th>'+esc(name)+'</th>'+Object.keys(stages).map(t=>{const a=tasks(i+1,t);return '<td>'+a.filter(s=>confirmed(i+1,t,s)).length+' / '+a.length+'</td>'}).join('')+'</tr>').join('')+
 '</tbody></table><p class="small">進度只計已確認記錄。原表保留試標五人的原判，以及主標與複核的獨立答案。可在 Excel 的「試標_5首」及「雙人複核」頁補上討論共識與終判，再交給原 Colab。</p></div></section>';
 $('merge').onclick=()=>chooseFiles('.json',true,files=>mergeFiles(files,true));$('excel').onclick=()=>writeExcel().catch(e=>alert('匯出失敗：'+e.message))
}
if(LEADER)leaderPage();else login();
