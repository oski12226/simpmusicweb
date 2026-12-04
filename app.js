/* SimpMusic Web — no API key, static GitHub Pages app */
(() => {
  "use strict";
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const STORE = "simpmusic-web-v2";
  const DEFAULT_INSTANCES = [
    "https://inv.nadeko.net",
    "https://invidious.nerdvpn.de",
    "https://invidious.privacyredirect.com",
    "https://iv.melmac.space"
  ];
  const state = {
    view:"home", source:"all", filter:"all", results:[], queue:[], current:null,
    index:-1, playing:false, shuffle:false, repeat:false, duration:0, position:0,
    timer:null, ytPlayer:null, ytReady:false, audio:null, settings:{open:true,youtube:true,dataSaver:false,instance:""},
    favorites:[], playlists:[], history:[]
  };
  const load = () => {
    try {
      const x=JSON.parse(localStorage.getItem(STORE)||"{}");
      Object.assign(state,{favorites:x.favorites||[],playlists:x.playlists||[],history:x.history||[],settings:{...state.settings,...(x.settings||{})}});
    } catch(e) { console.warn("Local data could not be read",e); }
  };
  const persist = () => localStorage.setItem(STORE,JSON.stringify({favorites:state.favorites,playlists:state.playlists,history:state.history.slice(0,80),settings:state.settings}));
  const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toast = msg => { const el=$("#toast");el.textContent=msg;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2500); };
  const fmt = n => {n=Math.max(0,Math.floor(Number(n)||0));return `${Math.floor(n/60)}:${String(n%60).padStart(2,"0")}`;};
  const normalize = t => ({id:t.id,title:t.title||"Nieznany utwór",artist:t.artist||"Nieznany wykonawca",source:t.source||"open",url:t.url||"",art:t.art||"",duration:t.duration||0,license:t.license||"",page:t.page||"",videoId:t.videoId||"",kind:t.kind||"audio"});
  const isFav = t => state.favorites.some(x=>x.id===t.id);
  const trackHTML = (track,i,opts={}) => {
    const t=normalize(track);
    const cover=t.art?`<img src="${esc(t.art)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:"♫";
    return `<article class="track-row" data-id="${esc(t.id)}"><div class="track-cover">${cover}</div><div class="track-info"><b>${esc(t.title)}</b><small>${esc(t.artist)}${t.license?` · ${esc(t.license)}`:""}</small></div><span class="source-label">${t.source==="youtube"?"YouTube":"Otwarty katalog"}</span><div class="track-actions"><button class="icon-btn fav-action" data-action="fav" title="Ulubione">${isFav(t)?"♥":"♡"}</button>${opts.remove?`<button class="icon-btn" data-action="remove" title="Usuń">×</button>`:""}<button class="play-small" data-action="play" title="Odtwarzaj">▶</button></div></article>`;
  };
  const renderTracks = (selector,tracks,empty,opts={}) => {const el=$(selector);el.innerHTML=tracks.length?tracks.map((t,i)=>trackHTML(t,i,opts)).join(""):`<div class="empty-state">${empty}</div>`;};
  const switchView = view => {
    state.view=view;$$(".view").forEach(v=>v.classList.toggle("active",v.id===`view-${view}`));
    $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
    if(view==="favorites")renderTracks("#favorites-list",state.favorites,"Nie masz jeszcze ulubionych utworów.");
    if(view==="history")renderTracks("#history-list",state.history,"Historia odtwarzania jest pusta.");
    if(view==="playlists")renderPlaylists();
    window.scrollTo({top:0,behavior:"smooth"});
  };
  const openSearch = q => {switchView("search");if(q){$("#page-search").value=q;runSearch(q);}};
  const setStatus = s => $("#search-status").textContent=s;
  async function fetchJSON(url,timeout=9000){
    const c=new AbortController(),id=setTimeout(()=>c.abort(),timeout);
    try{const r=await fetch(url,{signal:c.signal,headers:{Accept:"application/json"}});if(!r.ok)throw Error(`HTTP ${r.status}`);return await r.json();}
    finally{clearTimeout(id);}
  }
  async function searchCommons(query){
    const params=new URLSearchParams({action:"query",format:"json",origin:"*",generator:"search",gsrsearch:`filetype:audio ${query}`,gsrnamespace:"6",gsrlimit:"18",prop:"imageinfo|info",iiprop:"url|extmetadata",iiurlwidth:"180"});
    const data=await fetchJSON(`https://commons.wikimedia.org/w/api.php?${params}`);
    const pages=Object.values(data.query?.pages||{});
    return pages.map(p=>{
      const info=p.imageinfo?.[0]||{},meta=info.extmetadata||{};
      const raw=info.url||"";
      if(!/\.(mp3|ogg|oga|opus|wav|flac)(?:$|\?)/i.test(raw))return null;
      const artist=(meta.Artist?.value||"Wikimedia Commons contributor").replace(/<[^>]*>/g,"").slice(0,120);
      const license=(meta.LicenseShortName?.value||"Licencja nieustalona").replace(/<[^>]*>/g,"");
      return {id:`commons:${p.pageid}`,title:p.title.replace(/^File:/,"").replace(/\.(mp3|ogg|oga|opus|wav|flac)$/i,"").replace(/_/g," "),artist,source:"open",url:raw,art:info.thumburl||"",license,page:p.fullurl||`https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title)}`,kind:"audio"};
    }).filter(Boolean);
  }
  function instances(){
    const custom=state.settings.instance.trim().replace(/\/+$/,"");
    return custom?[custom]:DEFAULT_INSTANCES;
  }
  async function searchInvidious(query){
    let last;
    for(const host of instances()){
      try{
        const data=await fetchJSON(`${host}/api/v1/search?q=${encodeURIComponent(query)}&type=video`,7500);
        const videos=(Array.isArray(data)?data:[]).filter(v=>v.type==="video"||v.videoId).slice(0,18);
        if(videos.length)return videos.map(v=>({id:`yt:${v.videoId}`,videoId:v.videoId,title:v.title||"YouTube video",artist:v.author||"YouTube",source:"youtube",art:v.videoThumbnails?.find(x=>x.quality==="medium")?.url||v.videoThumbnails?.[0]?.url||`https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`,duration:v.lengthSeconds||0,page:`https://www.youtube.com/watch?v=${v.videoId}`,kind:"youtube"}));
        last=Error("Brak wyników w tej instancji");
      }catch(e){last=e;}
    }
    throw last||Error("Brak dostępnej instancji wyszukiwania");
  }
  async function runSearch(query){
    query=query.trim();if(!query)return;
    $("#result-count").textContent="Wyszukiwanie…";setStatus("Szukam w wybranych źródłach…");$("#search-results").innerHTML="";
    const tasks=[];
    if(state.settings.open&&state.filter!=="youtube")tasks.push(searchCommons(query).then(x=>({source:"open",items:x})).catch(e=>({source:"open",error:e})));
    if(state.settings.youtube&&state.filter!=="open")tasks.push(searchInvidious(query).then(x=>({source:"youtube",items:x})).catch(e=>({source:"youtube",error:e})));
    if(!tasks.length){setStatus("Włącz przynajmniej jedno źródło w ustawieniach.");return;}
    const responses=await Promise.all(tasks);
    state.results=responses.flatMap(x=>x.items||[]);
    const errors=responses.filter(x=>x.error);
    renderTracks("#search-results",state.results,"Nie znaleziono wyników. Spróbuj innego zapytania.");
    $("#result-count").textContent=`${state.results.length} wyników`;
    setStatus(errors.length?`Niektóre źródła nie odpowiedziały: ${errors.map(x=>x.source==="open"?"Wikimedia Commons":"YouTube").join(", ")}. Możesz spróbować ponownie.`:"Gotowe — wybierz utwór, aby rozpocząć odtwarzanie.");
  }
  function addHistory(t){state.history=[t,...state.history.filter(x=>x.id!==t.id)].slice(0,80);persist();renderTracks("#home-recent",state.history.slice(0,4),"Twoja kolekcja pojawi się tutaj. Dodaj utwory do ulubionych ♡");}
  function updatePlayer(){
    const t=state.current;if(!t)return;
    $("#player-title").textContent=t.title;$("#player-artist").textContent=t.artist;
    $("#player-cover").innerHTML=t.art?`<img src="${esc(t.art)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`:"♫";
    $("#player-favorite").textContent=isFav(t)?"♥":"♡";
    $("#play-btn").textContent=state.playing?"Ⅱ":"▶";
  }
  function ensureYouTube(){
    if(window.YT?.Player){createYouTubePlayer();return;}
    if(document.querySelector('script[data-yt-api]'))return;
    const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.dataset.ytApi="1";document.head.appendChild(s);
    window.onYouTubeIframeAPIReady=()=>{state.ytReady=true;createYouTubePlayer();};
  }
  function createYouTubePlayer(){
    if(state.ytPlayer||!window.YT?.Player)return;
    const host=$("#media-host");host.innerHTML='<div id="yt-player"></div>';
    state.ytPlayer=new YT.Player("yt-player",{height:"1",width:"1",playerVars:{playsinline:1,rel:0},events:{
      onReady:e=>{e.target.setVolume(Number($("#volume").value));},
      onStateChange:e=>{if(e.data===YT.PlayerState.PLAYING){state.playing=true;updatePlayer();startClock();}else if(e.data===YT.PlayerState.PAUSED){state.playing=false;updatePlayer();}else if(e.data===YT.PlayerState.ENDED)nextTrack();}
    }});
    if(state.current?.source==="youtube")playCurrent();
  }
  function playTrack(track,addToQueue=true){
    const t=normalize(track);state.current=t;
    if(addToQueue){const found=state.queue.findIndex(x=>x.id===t.id);if(found>=0)state.index=found;else{state.queue.push(t);state.index=state.queue.length-1;}}
    updatePlayer();addHistory(t);playCurrent();
  }
  function playCurrent(){
    const t=state.current;if(!t)return;
    stopClock();
    if(t.source==="youtube"){
      if(state.audio){state.audio.pause();state.audio=null;}
      ensureYouTube();
      if(state.ytPlayer?.loadVideoById){state.ytPlayer.loadVideoById(t.videoId);state.ytPlayer.setVolume(Number($("#volume").value));}
      else toast("Ładowanie odtwarzacza YouTube…");
    }else{
      if(state.ytPlayer?.stopVideo)state.ytPlayer.stopVideo();
      if(state.audio){state.audio.pause();state.audio=null;}
      const a=new Audio(t.url);a.preload="metadata";a.volume=Number($("#volume").value)/100;state.audio=a;
      a.addEventListener("loadedmetadata",()=>{state.duration=a.duration||0;$("#total-time").textContent=fmt(state.duration);});
      a.addEventListener("timeupdate",()=>{state.position=a.currentTime||0;state.duration=a.duration||0;updateProgress();});
      a.addEventListener("ended",nextTrack);
      a.addEventListener("error",()=>{state.playing=false;updatePlayer();toast("Nie udało się odtworzyć pliku audio.");});
      a.play().then(()=>{state.playing=true;updatePlayer();}).catch(()=>{state.playing=false;updatePlayer();toast("Przeglądarka zablokowała odtwarzanie. Kliknij ▶ ponownie.");});
    }
  }
  function togglePlay(){
    if(!state.current){if(state.results[0])playTrack(state.results[0]);else openSearch();return;}
    if(state.current.source==="youtube"){
      if(!state.ytPlayer?.playVideo){ensureYouTube();return;}
      if(state.playing)state.ytPlayer.pauseVideo();else state.ytPlayer.playVideo();
    }else if(state.audio){if(state.audio.paused)state.audio.play().then(()=>{state.playing=true;updatePlayer();}).catch(()=>{});else state.audio.pause();}
  }
  function nextTrack(){
    if(!state.queue.length)return;
    let next=state.shuffle?Math.floor(Math.random()*state.queue.length):state.index+1;
    if(next>=state.queue.length){if(state.repeat)next=0;else{state.playing=false;updatePlayer();return;}}
    state.index=next;state.current=state.queue[next];updatePlayer();playCurrent();
  }
  function prevTrack(){if(state.position>4){seekTo(0);return;}if(!state.queue.length)return;state.index=Math.max(0,state.index-1);state.current=state.queue[state.index];updatePlayer();playCurrent();}
  function startClock(){stopClock();state.timer=setInterval(()=>{if(state.current?.source==="youtube"&&state.ytPlayer?.getCurrentTime){state.position=state.ytPlayer.getCurrentTime()||0;state.duration=state.ytPlayer.getDuration()||0;updateProgress();}},500);}
  function stopClock(){if(state.timer)clearInterval(state.timer);state.timer=null;}
  function updateProgress(){const pct=state.duration?state.position/state.duration*1000:0;$("#seek").value=String(Math.min(1000,pct));$("#current-time").textContent=fmt(state.position);$("#total-time").textContent=fmt(state.duration);}
  function seekTo(value){const time=state.duration*(Number(value)/1000);if(state.current?.source==="youtube")state.ytPlayer?.seekTo(time,true);else if(state.audio)state.audio.currentTime=time;}
  function toggleFavorite(track=state.current){
    if(!track)return;const t=normalize(track);if(isFav(t))state.favorites=state.favorites.filter(x=>x.id!==t.id);else state.favorites.unshift(t);
    persist();updatePlayer();renderTracks("#favorites-list",state.favorites,"Nie masz jeszcze ulubionych utworów.");
    renderTracks("#home-recent",state.history.slice(0,4),"Twoja kolekcja pojawi się tutaj. Dodaj utwory do ulubionych ♡");
    $$(".fav-action").forEach(b=>{const row=b.closest(".track-row"),x=[...state.results,...state.history,...state.favorites].find(z=>z.id===row?.dataset.id);if(x)b.textContent=isFav(x)?"♥":"♡";});
  }
  function renderPlaylists(){
    const el=$("#playlist-grid");el.innerHTML=state.playlists.length?state.playlists.map((p,i)=>`<div class="playlist-card" data-playlist="${i}"><div class="playlist-art">♫</div><b>${esc(p.name)}</b><small>${p.tracks.length} utworów</small></div>`).join(""):`<div class="empty-state">Nie masz jeszcze playlist. Utwórz pierwszą składankę.</div>`;
  }
  function createPlaylist(){const name=prompt("Nazwa playlisty:");if(!name?.trim())return;state.playlists.push({name:name.trim(),tracks:[]});persist();renderPlaylists();toast("Utworzono playlistę.");}
  function addToPlaylist(track){if(!state.playlists.length){createPlaylist();}if(!state.playlists.length)return;const names=state.playlists.map((p,i)=>`${i+1}. ${p.name}`).join("\n");const n=Number(prompt(`Dodaj do której playlisty?\n${names}`));if(!n||!state.playlists[n-1])return;const p=state.playlists[n-1];if(!p.tracks.some(x=>x.id===track.id))p.tracks.push(track);persist();renderPlaylists();toast("Dodano do playlisty.");}
  function openDrawer(id){$("#drawer-backdrop").classList.add("show");$(id).classList.add("open");}
  function closeDrawers(){$("#drawer-backdrop").classList.remove("show");$$(".drawer").forEach(d=>d.classList.remove("open"));}
  function openSettings(){$("#modal-backdrop").classList.add("show");$("#open-enabled").checked=state.settings.open;$("#youtube-enabled").checked=state.settings.youtube;$("#data-saver").checked=state.settings.dataSaver;$("#instance-url").value=state.settings.instance;}
  async function loadLyrics(){
    if(!state.current)return toast("Najpierw wybierz utwór.");
    openDrawer("#lyrics-drawer");$("#lyrics-content").textContent="Szukam tekstu…";
    try{const p=new URLSearchParams({track_name:state.current.title,artist_name:state.current.artist});const d=await fetchJSON(`https://lrclib.net/api/search?${p}`,9000);const hit=d.find(x=>x.syncedLyrics||x.plainLyrics);$("#lyrics-content").textContent=hit?(hit.syncedLyrics||hit.plainLyrics).replace(/\[(\d{2}:\d{2}(?:\.\d{2})?)\]/g,"\n"):"Nie znaleziono tekstu dla tego utworu.";}
    catch(e){$("#lyrics-content").textContent="Nie udało się pobrać tekstu. Spróbuj ponownie później.";}
  }
  document.addEventListener("click",e=>{
    const nav=e.target.closest("[data-view]");if(nav)switchView(nav.dataset.view);
    const goto=e.target.closest("[data-goto]");if(goto)switchView(goto.dataset.goto);
    const quick=e.target.closest("[data-query]");if(quick)openSearch(quick.dataset.query);
    const src=e.target.closest("[data-source]");if(src){state.source=src.dataset.source;$$(".source-pill").forEach(x=>x.classList.toggle("selected",x===src));state.filter=state.source;$$(".filter-tab").forEach(x=>x.classList.toggle("active",x.dataset.filter===state.filter));if($("#page-search").value)runSearch($("#page-search").value);}
    const filter=e.target.closest("[data-filter]");if(filter){state.filter=filter.dataset.filter;$$(".filter-tab").forEach(x=>x.classList.toggle("active",x===filter));if($("#page-search").value)runSearch($("#page-search").value);}
    const action=e.target.closest("[data-action]");if(action){const row=action.closest(".track-row"),t=[...state.results,...state.favorites,...state.history,...state.queue].find(x=>x.id===row?.dataset.id);if(!t)return;if(action.dataset.action==="play")playTrack(t);if(action.dataset.action==="fav")toggleFavorite(t);if(action.dataset.action==="remove"){state.favorites=state.favorites.filter(x=>x.id!==t.id);persist();renderTracks("#favorites-list",state.favorites,"Nie masz jeszcze ulubionych utworów.");}}
    if(e.target.closest("#settings-open")||e.target.closest("#settings-open-top"))openSettings();
    if(e.target.closest("[data-close-drawer]"))closeDrawers();
    if(e.target.id==="drawer-backdrop")closeDrawers();
    if(e.target.id==="modal-backdrop")$("#modal-backdrop").classList.remove("show");
    if(e.target.closest("#settings-close"))$("#modal-backdrop").classList.remove("show");
    if(e.target.closest("#hero-search"))openSearch();
    if(e.target.closest("#show-trending"))openSearch("new music");
    if(e.target.closest("#new-playlist"))createPlaylist();
    if(e.target.closest("#queue-btn")){renderTracks("#queue-list",state.queue,"Kolejka jest pusta.",{remove:true});openDrawer("#queue-drawer");}
    if(e.target.closest("#lyrics-btn"))loadLyrics();
    if(e.target.closest("#player-favorite"))toggleFavorite();
    if(e.target.closest("#play-btn"))togglePlay();
    if(e.target.closest("#next-btn"))nextTrack();
    if(e.target.closest("#prev-btn"))prevTrack();
    if(e.target.closest("#shuffle-btn")){state.shuffle=!state.shuffle;$("#shuffle-btn").classList.toggle("active",state.shuffle);}
    if(e.target.closest("#repeat-btn")){state.repeat=!state.repeat;$("#repeat-btn").classList.toggle("active",state.repeat);}
    const pl=e.target.closest("[data-playlist]");if(pl){const p=state.playlists[Number(pl.dataset.playlist)];renderTracks("#search-results",p.tracks,`Playlista „${esc(p.name)}” jest pusta.`);switchView("search");setStatus(`Playlista: ${p.name}`);$("#result-count").textContent=`${p.tracks.length} utworów`;}
  });
  const submitSearch=()=>{const q=$("#page-search").value.trim();if(q)runSearch(q);};
  $("#search-submit").addEventListener("click",submitSearch);$("#page-search").addEventListener("keydown",e=>{if(e.key==="Enter")submitSearch();});
  $("#global-search").addEventListener("keydown",e=>{if(e.key==="Enter")openSearch(e.target.value);});
  $("#seek").addEventListener("input",e=>seekTo(e.target.value));
  $("#volume").addEventListener("input",e=>{const v=Number(e.target.value);if(state.audio)state.audio.volume=v/100;if(state.ytPlayer?.setVolume)state.ytPlayer.setVolume(v);});
  $("#save-settings").addEventListener("click",()=>{state.settings={open:$("#open-enabled").checked,youtube:$("#youtube-enabled").checked,dataSaver:$("#data-saver").checked,instance:$("#instance-url").value.trim()};persist();$("#modal-backdrop").classList.remove("show");toast("Zapisano ustawienia.");});
  $("#clear-data").addEventListener("click",()=>{if(confirm("Usunąć ulubione, playlisty, historię i ustawienia?")){localStorage.removeItem(STORE);location.reload();}});
  load();renderTracks("#home-recent",state.history.slice(0,4),"Twoja kolekcja pojawi się tutaj. Dodaj utwory do ulubionych ♡");renderTracks("#favorites-list",state.favorites,"Nie masz jeszcze ulubionych utworów.");renderPlaylists();
})();