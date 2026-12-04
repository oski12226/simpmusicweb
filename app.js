const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const state={source:'audius',results:[],queue:[],current:-1,player:null,history:JSON.parse(localStorage.getItem('sm_history')||'[]'),favorites:JSON.parse(localStorage.getItem('sm_favs')||'[]'),playlists:JSON.parse(localStorage.getItem('sm_playlists')||'[]')};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function setStatus(s){$('#status').textContent=s}
function trackObj(x,source){return {id:String(x.id||x.permalink||x.title),title:x.title||x.name||'Nieznany utwór',artist:x.artist||x.user?.name||x.creator||'Nieznany wykonawca',art:x.artwork||x.thumbnail||x.user?.profile_picture||'',url:x.url||x.permalink_url||'',stream:x.stream||'',source,raw:x}}
function render(list){state.results=list;$('#results').innerHTML=list.map((t,i)=>`<div class="track"><div class="cover">${t.art?`<img src="${esc(t.art)}" style="width:100%;height:100%;object-fit:cover">`:'♫'}</div><div style="min-width:0"><div class="track-title">${esc(t.title)}</div><div class="track-sub">${esc(t.artist)} · ${esc(t.source)}</div></div><div class="track-actions"><button class="mini" data-play="${i}" title="Odtwórz">▶</button><button class="mini" data-add="${i}" title="Dodaj do kolejki">＋</button><button class="mini" data-fav="${i}" title="Polub">♡</button></div></div>`).join('');$('#resultCount').textContent=list.length?`${list.length} wyników`:''}
async function search(){const q=$('#query').value.trim();if(!q)return;$('#resultsTitle').textContent=`Wyniki dla „${q}”`;setStatus('Szukam…');$('#results').innerHTML='';try{let data=[];if(state.source==='audius'){data=await searchAudius(q)}else if(state.source==='soundcloud'){data=await searchSoundcloud(q)}else{data=await searchYouTube(q)}if(!data.length)throw Error('Brak wyników. Spróbuj innego źródła lub zapytania.');render(data);setStatus('Wybierz utwór, aby go odtworzyć.')}catch(e){setStatus(e.message||'Nie udało się połączyć ze źródłem. Spróbuj ponownie później.');}}
async function searchAudius(q){
 const url=`https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=20&sort_method=relevant`;
 const r=await fetch(url,{headers:{'Accept':'application/json'}});
 if(!r.ok)throw Error(`Audius zwrócił błąd HTTP ${r.status}. Spróbuj ponownie później.`);
 const j=await r.json();
 return (j.data||[]).map(x=>trackObj({id:x.id,title:x.title,artist:x.user?.name,art:x.artwork?.['480x480']||x.user?.profile_picture?.['480x480'],url:`https://audius.co${x.permalink}`,stream:`https://api.audius.co/v1/tracks/${x.id}/stream`},'Audius'));
}
async function searchSoundcloud(q){throw Error('Anonimowe wyszukiwanie SoundCloud wymaga oficjalnych danych aplikacji. Wklej link SoundCloud w polu odtwarzania linkiem.')}
async function searchYouTube(q){throw Error('YouTube nie jest wyszukiwarką w tej aplikacji. Wklej link do filmu w polu odtwarzania linkiem.')}
async function play(i){const t=state.results[i];if(!t)return;state.current=i;$('#nowTitle').textContent=t.title;$('#nowArtist').textContent=t.artist;$('#artwork').innerHTML=t.art?`<img src="${esc(t.art)}" style="width:100%;height:100%;object-fit:cover;border-radius:18px">`:'♫';$('#playerHint').textContent=`Źródło: ${t.source}`;if(t.source==='Audius'&&t.stream){$('#playerMount').innerHTML='<audio id="audio" controls autoplay style="width:100%;height:30px"></audio>';const a=$('#audio');a.src=t.stream;a.play().catch(()=>$('#playerHint').textContent='Kliknij play w pasku odtwarzacza lub sprawdź dostępność utworu.')}else if(t.url){$('#playerHint').innerHTML=`Otwórz utwór: <a target="_blank" rel="noopener" href="${esc(t.url)}">źródło</a>`}state.history.unshift(t);state.history=state.history.slice(0,50);localStorage.setItem('sm_history',JSON.stringify(state.history));loadLyrics(t)}
function addQueue(i){const t=state.results[i];if(t){state.queue.push(t);renderQueue()}}
function renderQueue(){$('#queue').innerHTML=state.queue.length?state.queue.map((t,i)=>`<div class="queue-item" data-q="${i}">${esc(t.title)} <small>· ${esc(t.artist)}</small></div>`).join(''):'<div class="empty">Kolejka jest pusta</div>'}
async function loadLyrics(t){$('#lyricsText').textContent='Szukam tekstu…';try{const r=await fetch(`https://lrclib.net/api/search?track_name=${encodeURIComponent(t.title)}&artist_name=${encodeURIComponent(t.artist)}`);const j=await r.json();const item=j.find(x=>x.syncedLyrics||x.plainLyrics);$('#lyricsText').textContent=item?.plainLyrics||item?.syncedLyrics?.replace(/\[\d{2}:\d{2}(?:\.\d+)?\]/g,'')||'Nie znaleziono tekstu dla tego utworu.'}catch{$('#lyricsText').textContent='Nie udało się pobrać tekstu.'}}
function playExternalLink(raw){
 let u;try{u=new URL(raw.trim())}catch{$('#playerHint').textContent='Wklej poprawny adres URL.';return}
 const host=u.hostname.toLowerCase();
 if(host.includes('youtube.com')||host==='youtu.be'){
   let id=u.searchParams.get('v');if(host==='youtu.be')id=u.pathname.slice(1);
   if(u.pathname.startsWith('/shorts/'))id=u.pathname.split('/')[2];
   if(!id){$('#playerHint').textContent='Nie rozpoznano linku YouTube.';return}
   $('#nowTitle').textContent='YouTube – odtwarzanie z linku';$('#nowArtist').textContent='Bez wyszukiwania YouTube';
   $('#playerMount').innerHTML=`<iframe width="100%" height="170" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1" title="YouTube player" frameborder="0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
   $('#playerHint').textContent='Odtwarzanie przez oficjalny odtwarzacz YouTube. Reklamy i ograniczenia zależą od YouTube.';
 }else if(host.includes('soundcloud.com')){
   $('#nowTitle').textContent='SoundCloud – odtwarzanie z linku';$('#nowArtist').textContent='Bez wyszukiwania SoundCloud';
   const encoded=encodeURIComponent(u.href);
   $('#playerMount').innerHTML=`<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=${encoded}&auto_play=true"></iframe>`;
   $('#playerHint').textContent='Odtwarzanie przez oficjalny widget SoundCloud; dostępność zależy od utworu.';
 }else{$('#playerHint').textContent='Obsługiwane linki: YouTube i SoundCloud.'}
}
$('#openUrl').onclick=()=>playExternalLink($('#mediaUrl').value);
$('#mediaUrl').addEventListener('keydown',e=>{if(e.key==='Enter')playExternalLink($('#mediaUrl').value)});
$('#searchBtn').onclick=search;$('#query').addEventListener('keydown',e=>{if(e.key==='Enter')search()});$('#heroSearch').onclick=()=>$('#query').focus();
$$('.source-tab').forEach(b=>b.onclick=()=>{$$('.source-tab').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');state.source=b.dataset.source;$('#sourceNotice').textContent=state.source==='audius'?'Audius: wyszukiwanie przez publiczne API. Dostępność i katalog zależą od serwerów Audius.':state.source==='soundcloud'?'SoundCloud: wyszukiwanie anonimowe nie jest stabilnie dostępne z GitHub Pages.':'YouTube: nie używamy go do wyszukiwania.'});
$('#results').addEventListener('click',e=>{const p=e.target.closest('[data-play]'),a=e.target.closest('[data-add]'),f=e.target.closest('[data-fav]');if(p)play(+p.dataset.play);if(a)addQueue(+a.dataset.add);if(f){const t=state.results[+f.dataset.fav];state.favorites.unshift(t);localStorage.setItem('sm_favs',JSON.stringify(state.favorites));f.textContent='♥';}});
$('#queue').addEventListener('click',e=>{const q=e.target.closest('[data-q]');if(q){const t=state.queue[+q.dataset.q];state.results=[t];play(0)}});$('#clearQueue').onclick=()=>{state.queue=[];renderQueue()};$('#playBtn').onclick=()=>{const a=$('#audio');if(a){if(a.paused)a.play();else a.pause()}};$('#nextBtn').onclick=()=>{if(state.queue.length){const t=state.queue.shift();state.results=[t];renderQueue();play(0)}};$('#prevBtn').onclick=()=>{const a=$('#audio');if(a)a.currentTime=0};$('#themeBtn').onclick=()=>document.body.classList.toggle('light');
$$('.nav').forEach(b=>b.onclick=()=>{$$('.nav').forEach(x=>x.classList.remove('active'));b.classList.add('active');const v=b.dataset.view;if(v==='search')$('#query').focus();else if(v==='favorites'){render(state.favorites);setStatus('Twoje polubione utwory.')}else if(v==='history'){render(state.history);setStatus('Ostatnio odtwarzane.')}else if(v==='home'){render([]);$('#resultsTitle').textContent='Popularne wyszukiwania';setStatus('Wpisz wykonawcę lub tytuł, aby rozpocząć.')}else if(v==='library'){render(state.favorites);setStatus('Twoja lokalna biblioteka.')}});renderQueue();