const API = "https://itunes.apple.com/search";
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const audio = $("#audioPlayer");
const state = { view:"home", queue:[], current:null, liked:load("sm-liked",[]), recent:load("sm-recent",[]), playlists:load("sm-playlists",[]), shuffle:false, repeat:false, searchTimer:null, toastTimer:null };
function load(key, fallback){ try{return JSON.parse(localStorage.getItem(key)) ?? fallback}catch{return fallback} }
function save(){ localStorage.setItem("sm-liked",JSON.stringify(state.liked));localStorage.setItem("sm-recent",JSON.stringify(state.recent));localStorage.setItem("sm-playlists",JSON.stringify(state.playlists)); }
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function trackFrom(item){return {id:String(item.trackId||item.collectionId||item.artistId),title:item.trackName||item.collectionName||"Nieznany utwór",artist:item.artistName||"Nieznany wykonawca",album:item.collectionName||"—",art:(item.artworkUrl100||"").replace("100x100bb","600x600bb"),preview:item.previewUrl||"",url:item.trackViewUrl||"",duration:item.trackTimeMillis||30000};}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>t.classList.remove("show"),2300);}
function fmt(ms){const n=Math.max(0,Math.floor(ms/1000));return `${Math.floor(n/60)}:${String(n%60).padStart(2,"0")}`;}
function liked(id){return state.liked.some(x=>x.id===id);}
function setView(view){state.view=view;$$(".view").forEach(v=>v.classList.toggle("active",v.id===view+"View"));$$("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));$("#contentScroll").scrollTo({top:0,behavior:"smooth"});if(view==="liked")renderList("#likedResults",state.liked);if(view==="recent")renderList("#recentResults",state.recent);if(view==="queue")renderList("#queueResults",state.queue);if(view==="settings")$("#themeSetting").textContent=document.body.classList.contains("light")?"Jasny ☼":"Ciemny ◐";}
$$("[data-view]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
function card(t){return `<button class="album-card" data-play-id="${esc(t.id)}"><div class="album-cover">${t.art?`<img loading="lazy" src="${esc(t.art)}" alt="">`:""}<span class="cover-play">▶</span></div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></button>`;}
function renderCards(target,items){$(target).innerHTML=items.length?items.map(card).join(""):`<div class="empty-state">Brak propozycji do wyświetlenia.</div>`;}
function row(t,i){return `<div class="track-row"><img class="track-cover" src="${esc(t.art||"")}" alt="" onerror="this.style.opacity=.15"><div class="track-info"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div><div class="track-album">${esc(t.album||"—")}</div><div class="track-duration">${fmt(t.duration||30000)}</div><div class="track-actions"><button class="like-track ${liked(t.id)?"liked":""}" data-id="${esc(t.id)}" title="Polub">${liked(t.id)?"♥":"♡"}</button><button class="row-play" data-play-id="${esc(t.id)}" title="Odtwórz">▶</button></div></div>`;}
function renderList(target,items){$(target).innerHTML=items.length?items.map(row).join(""):`<div class="empty-state"><b>Na razie jest tu pusto</b>Wyszukaj muzykę i dodaj coś do swojej kolekcji.</div>`;}
function findTrack(id){return [...state.queue,...state.liked,...state.recent,...(window.catalog||[])].find(t=>String(t.id)===String(id));}
async function search(term, target="#searchResults"){if(!term.trim())return;const status=$("#searchStatus");if(status)status.textContent="Szukam w katalogu…";$(target).innerHTML='<div class="loading-card"><span class="loader"></span><p>Wyszukiwanie...</p></div>';try{const url=`${API}?term=${encodeURIComponent(term)}&media=music&entity=song&limit=35&country=PL`;const res=await fetch(url);if(!res.ok)throw new Error("Błąd katalogu");const data=await res.json();const items=(data.results||[]).map(trackFrom).filter(t=>t.preview);window.catalog=items;if(status)status.textContent=items.length?`Znaleziono ${items.length} utworów z dostępnym podglądem audio.`:"Nie znaleziono utworów z dostępnym podglądem audio. Spróbuj innej frazy.";renderList(target,items);}catch(e){if(status)status.textContent="Nie udało się połączyć z katalogiem. Sprawdź połączenie i spróbuj ponownie.";$(target).innerHTML='<div class="empty-state"><b>Nie udało się pobrać wyników</b>Usługa katalogu może być chwilowo niedostępna. Spróbuj ponownie za chwilę.</div>';}}
function doSearch(term){if(!term.trim())return;$("#searchInput").value=term;$("#searchInputLarge").value=term;setView("search");search(term);}
function play(t,addRecent=true){if(!t)return;if(!t.preview){toast("Ten utwór nie ma dostępnego podglądu audio.");return;}state.current=t;audio.src=t.preview;audio.play().then(()=>{updatePlayer();if(addRecent){state.recent=[t,...state.recent.filter(x=>x.id!==t.id)].slice(0,40);save();}}).catch(()=>toast("Przeglądarka zablokowała odtwarzanie. Kliknij ▶ ponownie."));}
function updatePlayer(){const t=state.current;if(!t)return;$("#npTitle").textContent=t.title;$("#npArtist").textContent=t.artist;$("#npCover").innerHTML=t.art?`<img src="${esc(t.art)}" alt="">`:"♪";$("#npLike").textContent=liked(t.id)?"♥":"♡";$("#npLike").classList.toggle("liked",liked(t.id));$("#playBtn").textContent=audio.paused?"▶":"Ⅱ";$("#duration").textContent=fmt(t.duration||30000);}
function toggleLike(t){if(!t)return;if(liked(t.id))state.liked=state.liked.filter(x=>x.id!==t.id);else state.liked.unshift(t);save();$("#likedCount").textContent=`${state.liked.length} utworów`;renderList("#likedResults",state.liked);if(state.current?.id===t.id)updatePlayer();$$(".like-track[data-id='"+CSS.escape(String(t.id))+"']").forEach(b=>{b.textContent=liked(t.id)?"♥":"♡";b.classList.toggle("liked",liked(t.id));});}
function addQueue(t){if(!t)return;state.queue.push(t);toast("Dodano do kolejki");if(state.view==="queue")renderList("#queueResults",state.queue);}
function next(){if(!state.queue.length){toast("Kolejka jest pusta.");return;}let i=state.current?state.queue.findIndex(x=>x.id===state.current.id):-1;if(state.shuffle)i=Math.floor(Math.random()*state.queue.length);else i=(i+1)%state.queue.length;play(state.queue[i]);}
function prev(){if(audio.currentTime>3){audio.currentTime=0;return;}if(state.recent.length>1)play(state.recent[1]);}
document.addEventListener("click",e=>{const p=e.target.closest("[data-play-id]");if(p){const t=findTrack(p.dataset.playId);if(t){if(!state.queue.some(x=>x.id===t.id))state.queue.push(t);play(t);}return;}const l=e.target.closest(".like-track");if(l){toggleLike(findTrack(l.dataset.id));return;}});
$("#searchInput").addEventListener("input",e=>{const term=e.target.value;$("#clearSearch").style.display=term?"block":"none";clearTimeout(state.searchTimer);if(term.trim().length>1)state.searchTimer=setTimeout(()=>{setView("search");$("#searchInputLarge").value=term;search(term);},500);});
$("#searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")doSearch(e.target.value);});
$("#searchInputLarge").addEventListener("keydown",e=>{if(e.key==="Enter")search(e.target.value);});
$("#searchSubmit").onclick=()=>search($("#searchInputLarge").value);
$("#clearSearch").onclick=()=>{$("#searchInput").value="";$("#clearSearch").style.display="none";$("#searchInput").focus();};
$("#heroExplore").onclick=()=>{setView("search");$("#searchInputLarge").focus();};
$("#loadPopular").onclick=loadPopular;
$("#settingsTop").onclick=()=>setView("settings");
$("#themeToggle").onclick=toggleTheme;$("#themeSetting").onclick=toggleTheme;
function toggleTheme(){document.body.classList.toggle("light");localStorage.setItem("sm-theme",document.body.classList.contains("light")?"light":"dark");$("#themeSetting").textContent=document.body.classList.contains("light")?"Jasny ☼":"Ciemny ◐";}
if(localStorage.getItem("sm-theme")==="light")document.body.classList.add("light");
$("#playBtn").onclick=()=>{if(!state.current){toast("Najpierw wybierz utwór.");return;}if(audio.paused)audio.play();else audio.pause();updatePlayer();};
$("#nextBtn").onclick=next;$("#prevBtn").onclick=prev;
$("#shuffleBtn").onclick=()=>{state.shuffle=!state.shuffle;$("#shuffleBtn").style.color=state.shuffle?"var(--accent)":"var(--muted)";toast(state.shuffle?"Losowanie włączone":"Losowanie wyłączone");};
$("#repeatBtn").onclick=()=>{state.repeat=!state.repeat;audio.loop=state.repeat;$("#repeatBtn").style.color=state.repeat?"var(--accent)":"var(--muted)";};
$("#npLike").onclick=()=>toggleLike(state.current);
$("#queueToggle").onclick=()=>setView("queue");
$("#volume").oninput=e=>audio.volume=Number(e.target.value);
$("#progress").oninput=e=>{if(audio.duration)audio.currentTime=(Number(e.target.value)/100)*audio.duration;};
audio.ontimeupdate=()=>{if(audio.duration){$("#progress").value=audio.currentTime/audio.duration*100;$("#currentTime").textContent=fmt(audio.currentTime*1000);}};
audio.onplay=updatePlayer;audio.onpause=updatePlayer;audio.onended=()=>{if(!state.repeat)next();};
$("#newPlaylist").onclick=()=>{const name=prompt("Nazwa playlisty:");if(!name?.trim())return;state.playlists.push({name:name.trim(),items:[]});save();renderPlaylists();toast("Utworzono playlistę");};
function renderPlaylists(){$("#playlistNav").innerHTML=state.playlists.map((p,i)=>`<button data-playlist="${i}">♫ ${esc(p.name)}</button>`).join("");}
$("#playlistNav").addEventListener("click",e=>{const b=e.target.closest("[data-playlist]");if(!b)return;const p=state.playlists[Number(b.dataset.playlist)];renderList("#queueResults",p.items);setView("queue");});
$("#clearData").onclick=()=>{if(!confirm("Usunąć polubienia, historię i playlisty zapisane w tej przeglądarce?"))return;state.liked=[];state.recent=[];state.playlists=[];state.queue=[];save();renderPlaylists();renderList("#likedResults",[]);renderList("#recentResults",[]);renderList("#queueResults",[]);$("#likedCount").textContent="0 utworów";toast("Wyczyszczono dane lokalne");};
$("#queueResults").addEventListener("contextmenu",e=>{const r=e.target.closest(".track-row");if(!r)return;});
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#searchInput").focus();}if(e.code==="Space"&&!["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){e.preventDefault();$("#playBtn").click();}});
async function loadPopular(){const grid=$("#popularGrid");grid.innerHTML='<div class="loading-card"><span class="loader"></span><p>Ładowanie propozycji...</p></div>';try{const res=await fetch("https://itunes.apple.com/search?term=polish+hits&media=music&entity=song&limit=15&country=PL");const data=await res.json();const items=(data.results||[]).map(trackFrom);window.catalog=items;renderCards("#popularGrid",items.slice(0,10));}catch{grid.innerHTML='<div class="empty-state">Nie udało się pobrać propozycji. Użyj wyszukiwarki, aby znaleźć utwory.</div>';}}
$("#chartsGrid").innerHTML='<div class="loading-card"><span class="loader"></span><p>Ładowanie rankingu...</p></div>';
async function loadCharts(){try{const res=await fetch("https://itunes.apple.com/search?term=top+hits&media=music&entity=song&limit=20&country=PL");const data=await res.json();const items=(data.results||[]).map(trackFrom);window.catalog=items;renderCards("#chartsGrid",items);}catch{$("#chartsGrid").innerHTML='<div class="empty-state">Nie udało się załadować rankingu.</div>';}}
$("#likedCount").textContent=`${state.liked.length} utworów`;renderPlaylists();renderList("#likedResults",state.liked);renderList("#recentResults",state.recent);renderList("#queueResults",state.queue);loadPopular();loadCharts();
