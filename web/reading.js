// Keep transient searches in memory only, including the number of expanded results.
let searchTimer, results=[], searchState={text:"",shown:20,section:"all"};
let savedState={text:"",notes:false};
const searchField=(id,hint,value)=>`<label class="search">${icon("search",20)}<input id="${id}" value="${esc(value)}" placeholder="${hint}" aria-label="${hint}" type="search" enterkeyhint="search" autocomplete="off"></label>`;
function switcher(items,active,actionName,title){
  return `<div class="segments" role="group" aria-label="${title}">${items.map(([id,name])=>
    `<button data-act="${actionName}:${id}" aria-pressed="${active===id}">${name}</button>`).join("")}</div>`;
}
function saved(){
  const count=Object.keys(state.saved).length;
  return header("Saved verses",count===1?"1 bookmark":count+" bookmarks")+
    (count?searchField("saved-query","Search verses and notes",savedState.text)+
      switcher([["all","All saved"],["notes","With notes"]],savedState.notes?"notes":"all","savedFilter","Saved verses")+
      `<div id="saved-results">${savedResults()}</div>`:
      `<section class="box empty">${icon("saved",38)}<h2>Keep verses close</h2><p>Tap a verse while reading to save it or write a private note.</p>${btn("bible","Open Bible","primary")}</section>`);
}
function savedResults(){
  const term=savedState.text.toLowerCase().trim();
  const refs=Object.keys(state.saved).reverse().filter(id=>{
    const note=state.saved[id].note||"";
    return (!savedState.notes||note.trim())&&[label(id),verse(id),note].some(t=>t.toLowerCase().includes(term));
  });
  return refs.length?refs.map(ref=>verseCard(ref,true)).join(""):
    `<section class="empty">${icon("note",26)}<h2>${term?"No matching verses":"No notes yet"}</h2><p>${term?"Try a different word or reference.":"Open a saved verse and choose Add a note."}</p>${btn("allSaved","Show all saved verses","soft")}</section>`;
}
function bible(){
  return header("Bible","World English Bible · 66 books")+
    searchField("query","Search a word, book or verse",searchState.text)+
    `<div id="matches">${searchState.text.trim()?"":library()}</div>`;
}
function resumeRef(){
  return state.position?.startsWith(state.last+".")?state.position:state.last;
}
function library(){
  const id=resumeRef();
  const section=searchState.section;
  return `${btn("read:"+id,`<div class="thumb">${ill("mark")}</div><span class="grow"><small>${state.started?"Continue reading":"Start with the Gospel"}</small><strong>${label(id)}</strong></span>${icon("next")}`,"shelf")}
  ${state.last.startsWith("MAR.")?"":btn("read:"+(state.mark||"MAR.1"),icon("leaf",18)+"Guided reading · "+label(state.mark||"MAR.1")+icon("right",15),"guided link")}
  ${switcher([["all","All books"],["old","Old"],["new","New"]],section,"shelf","Testament")}
  ${["Old Testament","New Testament"].map((title,index)=>{
    if(section!=="all"&&section!==(index?"new":"old"))return "";
    const slice=books.slice(index?39:0,index?66:39);
    return `<div class="book-heading row"><h2>${title}</h2><small>${slice.length} books</small></div>
      <div class="book-list">${slice.map(b=>{
        const total=Object.keys(scripture[b]).length;
        const done=state.done.filter(ref=>ref.startsWith(b+".")).length;
        return btn("chapters:"+b,`<span>${book(b)}</span><small>${done?done+" / ":""}${total}${total===1?" chapter":" chapters"}</small>${icon("right",16)}`);
      }).join("")}</div>`;
  }).join("")}`;
}
const compactBook=s=>s.toLowerCase().replace(/[\s.]/g,"");
const shortBooks={jn:"JOH",jhn:"JOH",mt:"MAT",mk:"MAR",lk:"LUK",ps:"PSA",psalm:"PSA",jas:"JAM","1jn":"1JO","2jn":"2JO","3jn":"3JO","songofsongs":"SOL"};
function searchText(reset=true){
  clearTimeout(searchTimer);
  const out=$("#matches");
  if(!out)return;
  searchState.text=$("#query").value;
  if(reset)searchState.shown=20;
  const q=searchState.text.trim().toLowerCase();
  results=[];
  if(!q){out.innerHTML=library();return;}
  const match=q.match(/^(.+?)\s*(\d+)(?:\s*[:.]\s*(\d+))?$/);
  const name=compactBook(match?match[1]:q);
  const exact=shortBooks[name]||books.find(b=>compactBook(book(b))===name||b.toLowerCase()===name);
  const list=exact?[exact]:books.filter(b=>name&&[b.toLowerCase(),compactBook(book(b))].some(n=>n.startsWith(name)));
  const links=list.map(b=>{
    if(!match)return btn("chapters:"+b,book(b),"soft");
    const chapter=Number(match[2]),v=match[3]&&Number(match[3]);
    const ref=b+"."+chapter+(v===undefined?"":"."+v);
    if(!scripture[b][chapter]||!verse(ref))return "";
    return v===undefined?btn("read:"+ref,label(ref)+icon("right",16),"primary"):verseCard(ref);
  }).join("");
  if(!match&&q.length>1)for(const b of books)for(const c in scripture[b])for(const v in scripture[b][c]){
    if(scripture[b][c][v].toLowerCase().includes(q))results.push([b,c,v].join("."));
  }
  out.innerHTML=`<div class="wrap">${links}</div>${results.length?`<p>${results.length.toLocaleString("en")} matching ${results.length===1?"verse":"verses"}</p><div id="found"></div>`:links?"":'<div class="empty"><h2>No matching verses</h2><p>Try a word, a book or a reference like John 3:16.</p></div>'}`;
  if(results.length)more(searchState.shown);
}
function more(count=20){
  $("#found button.more")?.remove();
  $("#found").insertAdjacentHTML("beforeend",results.splice(0,count).map(id=>verseCard(id)).join("")+
      (results.length?btn("more","More verses","soft more"):""));
  searchState.shown=document.querySelectorAll("#found .result").length;
}
function selectShelf(id){
  searchState.section=id;
  $("#matches").innerHTML=library();
  $(".segments [aria-pressed=true]").focus({preventScroll:true});
}
document.addEventListener("input",e=>{
  if(e.target.id==="saved-query"){
    savedState.text=e.target.value;
    $("#saved-results").innerHTML=savedResults();
  }
});
document.addEventListener("keydown",e=>{
  if(e.target.id!=="query"||e.key!=="Enter"||e.isComposing)return;
  searchText();e.target.blur();
  const links=document.querySelectorAll("#matches .wrap>button,#matches .wrap .result .link");
  if(links.length===1)links[0].click();
});

function readingHeader(title){
  return `<div class="toolbar"><div class="toolbar-inner">
    ${btn("back",icon("back",23),"circle","Go back")}${title}
    ${btn("font","Aa","circle","Reading preferences")}
    ${btn("listen",icon(playing?"stop":"play",18),"circle listen",playing?"Stop audio":"Read aloud")}
   </div><div class="read-progress" aria-hidden="true"></div></div>`;
}
function versesHTML(chapter,entries,target){
  return `<div class="passage" style="font-size:${state.size}px;--leading:${state.leading||1.72}">${entries.map(([n,t])=>{
    const ref=chapter+"."+n;
    return btn("note:"+ref,`<sup>${n}</sup><span>${esc(t)}</span>`,
      "verse-line"+(n===target?" target":"")+(state.saved[ref]?" highlight":""));
  }).join("")}</div>`;
}
function reader(){
  const [b,c,v]=arg.split("."),ref=b+"."+c;
  const prev=adjacent(b,c,-1),next=adjacent(b,c,1);
  state.started=true;state.last=ref;
  if(b==="MAR")state.mark=ref;
  persist();
  return `<article>${readingHeader(btn("chapters:"+b,label(ref)+icon("down",17),"chapter"))}
  <div class="edition">World English Bible</div><h1>${label(ref)}</h1>
  ${b==="MAR"?`<details><summary>Reading guide</summary>${guidance[c-1]}</details>`:""}
  ${versesHTML(ref,Object.entries(verse(ref)),v)}
  <p class="muted">Tap a verse to save it or add a note.</p>
  <div class="row chapter-actions">${prev?btn("read:"+prev,icon("back",18)+"Previous","soft"):""}${btn("finish:"+(next||""),next?"Next chapter "+icon("next",17):"Finish reading","primary")}</div>
  ${btn("rest",icon("leaf",18)+"Pause and pray","rest")}</article>`;
}
function openPlan(){
  if(setup){queuedPlan=true;return}
  const p=state.plan;
  if(!p)return go("reader",daily());
  go("devotion",plans[p.goal][1][planIndex()][0]);
}
// Keep short readings together at the boundaries of a thought or scene.
const readingRanges=[
  [[1,5],[35,39],[5,8],[1,8],[105,112],[38,42],[7,10]],
  [[16,20],[1,12],[31,35],[35,41],[25,34],[30,34],[14,23]],
  [[15,20],[12,17],[20,27],[8,9],[19,21],[22,25],[1,4]],
  [[1,6],[28,30],[25,27],[4,9],[8,11],[1,4],[6,11]]
];
function devotion(){
  const p=state.plan;
  const [title,days]=plans[p.goal];
  const index=days.findIndex(([id])=>id===arg);
  const [id,prompt]=days[index];
  const [b,c,num]=id.split("."),chapter=b+"."+c;
  const all=Object.entries(verse(chapter));
  const at=all.findIndex(([n])=>n===num);
  const [first,last]=readingRanges[p.goal][index];
  const entries=p.readTime===2?[all[at]]:p.readTime===5?all.filter(([n])=>n>=first&&n<=last):all;
  const done=p.dates.length>index;
  const art=["joy","peace","trust","courage"][p.goal];
  const range=entries.length===1?label(id):entries.length===all.length?label(chapter):label(chapter)+":"+entries[0][0]+"–"+entries.at(-1)[0];
  return `<article class="devotion">${readingHeader(btn("planList","My week"+icon("down",16),"chapter"))}
    <div class="day-cover">${ill(art)}<div><small>DAY ${index+1} OF 7 · ${p.readTime} MIN</small><h1>${title}</h1></div></div>
    <div class="row reading-ref"><h2>${range}</h2>${saveBtn(id)}</div>
    <div class="edition">World English Bible</div>
    ${versesHTML(chapter,entries,entries.length>1?num:"")}
    ${btn("read:"+id,"Read full chapter "+icon("right",17),"link read-full")}
    <div class="reflection"><div>${icon("leaf",18)} Reflect and pray</div><p>${prompt}</p></div>
    ${done?btn("today",icon("check",18)+"Reading complete · Return to Today","soft wide"):
      index===planIndex()?btn("planDone","Mark reading complete "+icon("check",18),"primary wide"):
      btn("plan","Open today’s reading","soft wide")}
  </article>`;
}

// Save the actual verse near the top of the page so a font change needn't lose the place.
function anchorVerse(){
  const lines=document.querySelectorAll(".verse-line");
  if(!lines.length)return;
  const shelf=$(".toolbar").getBoundingClientRect().bottom+20;
  let lo=0,hi=lines.length-1;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(lines[mid].getBoundingClientRect().bottom<shelf)lo=mid+1;else hi=mid;
  }
  return lines[lo];
}
function recordPlace(){
  if(setup||page!=="reader")return;
  const line=anchorVerse();
  if(!line)return;
  const target=$(".passage .target")?.getBoundingClientRect();
  const ref=target&&target.top>=60&&target.top<innerHeight-100?arg:scrollY>80?line.dataset.act.slice(5):state.last;
  if(state.position!==ref){state.position=ref;persist()}
}
let pendingScroll=false,rememberTimer;
function readingProgress(){
  pendingScroll=false;
  const bar=$(".read-progress");
  if(!bar)return;
  const available=document.documentElement.scrollHeight-innerHeight;
  bar.style.transform="scaleX("+(available>0?Math.min(1,Math.max(0,scrollY/available)):1)+")";
}
window.addEventListener("scroll",()=>{
  if(page!=="reader"&&page!=="devotion")return;
  if(!pendingScroll){requestAnimationFrame(readingProgress);pendingScroll=true;}
  clearTimeout(rememberTimer);rememberTimer=setTimeout(recordPlace,350);
},{passive:true});
document.addEventListener("visibilitychange",()=>{if(document.hidden)recordPlace()});
function readingPreferences(){
  popup("Reading preferences",`<div class="row size-controls">${btn("resize:-2",icon("minus"),"soft","Smaller")}<span id="sz">${state.size} px</span>${btn("resize:2",icon("plus"),"soft","Larger")}</div>
   <b>Line spacing</b>
   ${switcher([["1.48","Close"],["1.72","Regular"],["2","Wide"]],String(state.leading||1.72),"spacing","Line spacing")}
   <p class="scripture" id="sample" style="font-size:${state.size}px;line-height:${state.leading||1.72}">${esc(verse("PSA.23.2"))}</p>`);
}
function changeType(delta,spacing){
  const anchor=anchorVerse(),top=anchor?.getBoundingClientRect().top;
  state.size=Math.min(36,Math.max(15,state.size+delta));
  state.leading=spacing||state.leading||1.72;
  persist();
  $("#sz").textContent=state.size+" px";
  $("#sample").style.fontSize=state.size+"px";
  $("#sample").style.lineHeight=state.leading;
  document.querySelectorAll("dialog .segments button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.act==="spacing:"+state.leading)));
  if(anchor){
    $(".passage").style.fontSize=state.size+"px";
    $(".passage").style.setProperty("--leading",state.leading);
    if(scrollY>0)scrollBy(0,anchor.getBoundingClientRect().top-top);
  }
  if(page==="settings")rerender();
}

let unsavedNote="";
function editNote(id,note=state.saved[id]?.note||""){
  popup(label(id),
    `<p class="scripture">${esc(verse(id))}</p>
    <label class="private-label" for="private-note">Private note</label>
    <textarea id="private-note" data-ref="${esc(id)}" placeholder="Write a thought or prayer…">${esc(note)}</textarea>
    ${btn("store:"+id,state.saved[id]?"Save changes":"Save verse","primary wide")}
    ${state.saved[id]?btn("save:"+id,"Remove bookmark","rest"):""}`);
}
function closeDialog(){
  const note=$("#private-note");
  if(note&&note.value!==(state.saved[note.dataset.ref]?.note||"")){
    const id=note.dataset.ref;
    unsavedNote=note.value;
    popup("Save your changes?",`<p>You have an unsaved note on ${label(id)}.</p>
      ${btn("saveDraftNote:"+id,"Save note","primary wide")}
      ${btn("keepNote:"+id,"Keep editing","soft wide")}
      ${btn("discardNote","Discard changes","rest")}`);
  }else if($('[data-act^="keepNote:"]')&&modal.open){
    editNote($('[data-act^="keepNote:"]').dataset.act.split(":")[1],unsavedNote);
  }else modal.close();
}
document.addEventListener("cancel",e=>{
  if(e.target===modal){e.preventDefault();closeDialog()}
},true);
