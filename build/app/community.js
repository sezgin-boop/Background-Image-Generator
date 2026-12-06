/*g2*/
import{COMMUNITY_TAGS,ago,avatarHtml,communityGet,count,creatorUrl,esc,imgUrl,linksHtml,officialMark,presetUrl,studioUrl,tagLabel}from"../chunks/chunk-UNQK7MOW.js";import{track}from"../chunks/chunk-CNY3QB6J.js";import{__name}from"../chunks/chunk-E2KFFBTD.js";var $=__name(s=>document.querySelector(s),"$"),view=$("#view"),heart=__name((s=14)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-9.4-9.3C1.3 7.7 3.4 4.3 6.9 4.3c2.1 0 3.7 1.2 5.1 3 1.4-1.8 3-3 5.1-3 3.5 0 5.6 3.4 4.3 6.7-1.8 4.7-9.4 9.3-9.4 9.3Z"/></svg>`,"heart"),play='<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',arrow='<span class="arrow" aria-hidden="true">\u2192</span>';function setMeta(title,description,image){document.title=title;let set=__name((sel,attr,v)=>document.querySelector(sel)?.setAttribute(attr,v),"set");set('meta[name="description"]',"content",description),set('meta[property="og:title"]',"content",title),set('meta[property="og:description"]',"content",description),set('link[rel="canonical"]',"href",location.origin+location.pathname),set('meta[property="og:url"]',"content",location.origin+location.pathname),image&&set('meta[property="og:image"]',"content",new URL(image,location.origin).href)}__name(setMeta,"setMeta");function madeCard(p,{creator:creator2=!0}={}){return`<article class="cmp-made" style="--ar:${p.w} / ${p.h}">
    <a class="cmp-made-pic" href="${presetUrl(p.id)}" aria-label="${esc(p.name)}">
      <img src="${imgUrl(p.id)}?v=${p.updated||p.created}" alt="" loading="lazy" decoding="async">
      <span class="cmp-made-try"><span>Try this look</span></span>
    </a>
    <div class="cmp-made-row">
      ${creator2&&p.creator?`<a class="cmp-card-by" href="${creatorUrl(p.creator.handle)}">${avatarHtml(p.creator,20)}<span>by @${esc(p.creator.handle)}</span>${officialMark(p.creator,13)}</a>`:`<span class="cmp-card-by muted">${esc(p.name)}</span>`}
      <span class="cmp-likes">${heart(13)}${count(p.likes)}</span>
    </div>
  </article>`}__name(madeCard,"madeCard");function card(p,{creator:creator2=!0}={}){return p.tag==="made"?madeCard(p,{creator:creator2}):`<article class="cmp-card${p.h>p.w?" tall":""}">
    <a class="cmp-thumb" href="${presetUrl(p.id)}" aria-label="${esc(p.name)}">
      <img src="${imgUrl(p.id)}?v=${p.updated||p.created}" alt="" loading="lazy" decoding="async">
      ${p.pro?'<span class="cm-pro">PRO</span>':""}
      <span class="cmp-open"><span>${play}Open in the studio</span></span>
    </a>
    <div class="cmp-card-row">
      <div class="cmp-card-text">
        <a class="cmp-card-name" href="${presetUrl(p.id)}">${esc(p.name)}</a>
        ${creator2&&p.creator?`<a class="cmp-card-by" href="${creatorUrl(p.creator.handle)}">${avatarHtml(p.creator,20)}<span>${esc(p.creator.name)}</span>${officialMark(p.creator,13)}</a>`:`<span class="cmp-card-by muted">${esc(tagLabel(p.tag))} \xB7 ${count(p.uses)} uses</span>`}
      </div>
      <span class="cmp-likes">${heart(13)}${count(p.likes)}</span>
    </div>
  </article>`}__name(card,"card");view.addEventListener("click",e=>{let open=e.target.closest(".cmp-open");if(!open)return;let id=open.closest("a.cmp-thumb")?.getAttribute("href")?.split("/").pop();id&&(e.preventDefault(),track("community_open_studio"),location.href=studioUrl(id))});async function home(){let params=new URLSearchParams(location.search),sort=["trending","new","top"].includes(params.get("sort"))?params.get("sort"):"trending",tag=COMMUNITY_TAGS.some(t=>t.id===params.get("tag"))?params.get("tag"):"",q=params.get("q")||"",items=[],more=!1;setMeta("Community presets: animated backgrounds made by Hueloop creators | Hueloop","Animated background presets made and published by the Hueloop community. Open any of them in the studio, make it yours, and publish your own with your name and links."),view.innerHTML=`
    <header class="cmp-hero">
      <div class="cmp-hero-text">
        <p class="eyebrow">Community</p>
        <h1>Made by people who make things move.</h1>
        <p class="tp-lede">Presets designed and published by Hueloop creators. Open any of them in the studio, make it yours, and share your own with your name, your bio and your links on it.</p>
        <div class="tp-ctas">
          <a class="btn btn-light" href="/studio?community=publish" data-track="community_hero_publish">Publish yours ${arrow}</a>
          <a class="btn btn-glass" href="#browse">Browse presets</a>
        </div>
        <div class="cmp-stats" id="cmp-stats"></div>
      </div>
      <div class="cmp-mosaic" id="cmp-mosaic" aria-hidden="true"></div>
    </header>
    <section class="cmp-creators" id="cmp-creators" hidden aria-labelledby="cmp-creators-h">
      <h2 id="cmp-creators-h">Creators to follow</h2>
      <div class="cmp-creator-row" id="cmp-creator-row"></div>
    </section>
    <section class="cmp-wall" id="wall" aria-labelledby="cmp-wall-h">
      <div class="cmp-wall-head">
        <div>
          <p class="eyebrow">Made with Hueloop</p>
          <h2 id="cmp-wall-h">The wall</h2>
          <p>Photos and videos people turned into something else in Edit, and shared. Tap one to see it, and try its look on your own photo.</p>
        </div>
        <a class="btn btn-light" href="/edit" data-track="community_wall_make">Make your own ${arrow}</a>
      </div>
      <div class="cmp-wall-grid" id="cmp-wall-grid"></div>
      <div class="cmp-wall-empty" id="cmp-wall-empty" hidden>
        <b>Be the first on the wall.</b>
        <span>Open a photo in Edit, pick a look, and press <b>Share</b>. It appears here with your name and your links.</span>
        <a class="btn btn-glass" href="/edit?sample=car&preset=light-letters">Try it on a photo ${arrow}</a>
      </div>
      <button class="btn btn-glass cmp-more" id="cmp-wall-more" type="button" hidden>Show more</button>
    </section>
    <section id="browse" class="cmp-browse" aria-label="Browse community presets">
      <div class="cmp-controls">
        <div class="cmp-tabs" role="tablist" aria-label="Sort">
          ${[["trending","Trending"],["new","New"],["top","Most loved"]].map(([id,l])=>`<button type="button" role="tab" data-sort="${id}">${l}</button>`).join("")}
        </div>
        <input class="cmp-search" type="search" placeholder="Search presets or creators" aria-label="Search the community" value="${esc(q)}">
      </div>
      <div class="cmp-chips">${[{id:"",label:"All"},...COMMUNITY_TAGS].map(t=>`<button type="button" class="cm-chip" data-tag="${t.id}">${esc(t.label)}</button>`).join("")}</div>
      <div class="cmp-grid" id="cmp-grid"></div>
      <div class="cmp-empty" id="cmp-empty" hidden></div>
      <button class="btn btn-glass cmp-more" id="cmp-more" type="button" hidden>Show more</button>
    </section>
    <section class="cmp-cta">
      <div>
        <h2>Your look, your name on it.</h2>
        <p>Make a background in the studio, press <b>Publish</b> in the Community panel, and it\u2019s here for everyone, with your picture, your bio and your links. Free, with any Hueloop account.</p>
      </div>
      <a class="btn btn-light" href="/studio?community=publish" data-track="community_cta_publish">Start creating ${arrow}</a>
    </section>`;let wallGrid=$("#cmp-wall-grid"),wallCount=0,loadWall=__name(async()=>{try{let d=await communityGet("",{kind:"made",sort:"new",offset:wallCount||""});wallGrid.insertAdjacentHTML("beforeend",d.items.map(p=>madeCard(p)).join("")),wallCount+=d.items.length,$("#cmp-wall-empty").hidden=wallCount>0,$("#cmp-wall-more").hidden=!d.more}catch{$("#cmp-wall-empty").hidden=wallCount>0}},"loadWall");$("#cmp-wall-more").addEventListener("click",loadWall),loadWall();let grid=$("#cmp-grid"),sync=__name(()=>{view.querySelectorAll("[data-sort]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.sort===sort))),view.querySelectorAll("[data-tag]").forEach(b=>b.classList.toggle("active",b.dataset.tag===tag));let u=new URL(location.href);for(let[k,v,d]of[["sort",sort,"trending"],["tag",tag,""],["q",q,""]])v&&v!==d?u.searchParams.set(k,v):u.searchParams.delete(k);history.replaceState(null,"",u)},"sync"),loading=0;async function load(append=!1){let mine=++loading;append||(grid.innerHTML=Array.from({length:8},()=>'<div class="cmp-card cmp-skel"><div class="cmp-thumb"></div><div class="cmp-skel-line"></div></div>').join("")),$("#cmp-more").hidden=!0,$("#cmp-empty").hidden=!0;try{let data=await communityGet("",{sort,tag,q,offset:append?items.length:0});if(mine!==loading)return;if(items=append?[...items,...data.items]:data.items,more=data.more,append?grid.insertAdjacentHTML("beforeend",data.items.map(p=>card(p)).join("")):grid.innerHTML=items.map(p=>card(p)).join(""),$("#cmp-more").hidden=!more,!items.length){let e=$("#cmp-empty");e.hidden=!1,e.innerHTML=q||tag?'<p>Nothing matches yet. <button type="button" class="link" id="cmp-clear">Show everything</button></p>':`<p><b>Nobody has published a preset yet.</b> Be the first: yours will be right here.</p><a class="btn btn-light" href="/studio?community=publish">Publish yours ${arrow}</a>`,$("#cmp-clear")?.addEventListener("click",()=>{tag="",q="",view.querySelector(".cmp-search").value="",sync(),load()})}!append&&!tag&&!q&&data.total!=null&&hero(data)}catch(err){if(mine!==loading)return;grid.innerHTML="";let e=$("#cmp-empty");e.hidden=!1,e.innerHTML=`<p>${esc(err.message)}</p>`}}__name(load,"load");let heroDone=!1;function hero(data){if(heroDone||sort!=="trending")return;heroDone=!0;let top=data.items.slice(0,3);$("#cmp-mosaic").innerHTML=top.map((p,i)=>`<a class="cmp-tile t${i}" href="${presetUrl(p.id)}" tabindex="-1"><img src="${imgUrl(p.id)}?v=${p.updated||p.created}" alt=""><span>${avatarHtml(p.creator,22)}${esc(p.name)}</span></a>`).join("");let creators=[];for(let p of data.items)p.creator&&!creators.some(c=>c.handle===p.creator.handle)&&creators.push({...p.creator,top:p});$("#cmp-stats").innerHTML=data.total?`<span><b>${count(data.total)}</b> presets</span><span><b>${count(creators.length)}${data.more?"+":""}</b> creators</span>`:"",creators.length&&($("#cmp-creators").hidden=!1,$("#cmp-creator-row").innerHTML=creators.slice(0,12).map(c=>`<a class="cmp-creator" href="${creatorUrl(c.handle)}">
        <span class="cmp-creator-cover"><img src="${imgUrl(c.top.id)}" alt="" loading="lazy"></span>
        ${avatarHtml(c,54,"cmp-creator-av")}<b>${esc(c.name)}${officialMark(c,14)}</b><span>@${esc(c.handle)}</span></a>`).join(""))}__name(hero,"hero"),view.addEventListener("click",e=>{let s=e.target.closest("[data-sort]"),t=e.target.closest("[data-tag]");s&&s.dataset.sort!==sort?(sort=s.dataset.sort,sync(),load()):t?(tag=t.dataset.tag,sync(),load()):e.target.id==="cmp-more"&&load(!0)});let timer=0;view.querySelector(".cmp-search").addEventListener("input",e=>{clearTimeout(timer),timer=setTimeout(()=>{q=e.target.value.trim(),sync(),load()},300)}),sync(),load()}__name(home,"home");async function creator(handle){let data;try{data=await communityGet(`creator/${encodeURIComponent(handle)}`)}catch(e){return notFound(e.status===404?`There\u2019s no creator called @${handle}.`:e.message)}let c=data.creator,madeOnly=!data.items.length&&!!data.made?.length,cover=data.items[0]||data.made?.[0];setMeta(`${c.name} (@${c.handle}) \xB7 Hueloop community`,c.bio||`${c.name}\u2019s animated background presets on Hueloop: ${data.items.length} published.`,cover?imgUrl(cover.id):""),view.innerHTML=`
    <nav class="cmp-crumbs" aria-label="Breadcrumb"><a href="/community">Community</a><span>\u203A</span><span>@${esc(c.handle)}</span></nav>
    <header class="cmp-profile">
      <div class="cmp-cover">${cover?`<img src="${imgUrl(cover.id)}" alt="">`:""}</div>
      <div class="cmp-profile-main">
        ${avatarHtml(c,112,"cmp-profile-av")}
        <div class="cmp-profile-text">
          <h1>${esc(c.name)}${officialMark(c,26)}</h1>
          <p class="cmp-handle">@${esc(c.handle)}</p>
          ${c.bio?`<p class="cmp-bio">${esc(c.bio)}</p>`:""}
          <div class="cmp-links">${linksHtml(c.links,17)}</div>
        </div>
        <div class="cmp-profile-side">
          <div class="cmp-nums">
            ${madeOnly?`<span><b>${count(data.made.length)}</b>pictures</span>`:`<span><b>${count(c.presets)}</b>presets</span>`}
            <span><b>${count(c.likes)}</b>likes</span>
            <span><b>${count(c.uses)}</b>uses</span>
          </div>
          <button type="button" class="btn btn-glass btn-sm" id="cmp-share">Share profile</button>
          <p class="cmp-since">On Hueloop since ${new Date(c.since).toLocaleDateString("en",{month:"long",year:"numeric"})}</p>
        </div>
      </div>
    </header>
    ${madeOnly?"":`<section aria-label="${esc(c.name)}\u2019s presets">
      <h2 class="cmp-h2">Presets <span>${data.items.length}</span></h2>
      ${data.items.length?`<div class="cmp-grid">${data.items.map(p=>card(p,{creator:!1})).join("")}</div>`:'<p class="cmp-empty">Nothing published yet.</p>'}
    </section>`}
    ${data.made?.length?`<section aria-label="Made in Edit by ${esc(c.name)}">
      <h2 class="cmp-h2">Made in Edit <span>${data.made.length}</span></h2>
      <div class="cmp-wall-grid">${data.made.map(p=>madeCard(p,{creator:!1})).join("")}</div>
    </section>`:""}`,$("#cmp-share").addEventListener("click",()=>share(location.href,`${c.name} on Hueloop`)),track("view_community_creator")}__name(creator,"creator");async function preset(id){let data;try{data=await communityGet(`p/${encodeURIComponent(id)}`)}catch(e){return notFound(e.status===404?"This preset isn\u2019t in the community any more.":e.message)}let p=data.preset,c=p.creator,made=p.tag==="made";made?setMeta(`${p.name} by ${c.name} \xB7 Made with Hueloop`,p.description||`${p.name}, made in Hueloop Edit by ${c.name} (@${c.handle}). Try its look on your own photo.`,imgUrl(p.id)):setMeta(`${p.name} by ${c.name} \xB7 Hueloop community`,p.description||`${p.name}, an animated background preset by ${c.name} (@${c.handle}). Open it in the Hueloop studio and make it yours.`,imgUrl(p.id)),view.innerHTML=`
    <nav class="cmp-crumbs" aria-label="Breadcrumb"><a href="/community">Community</a><span>\u203A</span><a href="${creatorUrl(c.handle)}">@${esc(c.handle)}</a><span>\u203A</span><span>${esc(p.name)}</span></nav>
    <article class="cmp-detail">
      <figure class="cmp-stage" style="--ar:${p.w} / ${p.h}">
        <img src="${imgUrl(p.id)}?v=${p.updated||p.created}" alt="${esc(p.name)}, by ${esc(c.name)}">
        ${p.pro?'<span class="cm-pro">PRO</span>':""}
      </figure>
      <div class="cmp-info">
        <p class="eyebrow">${made?"Made in Edit":`${esc(tagLabel(p.tag))}${p.motion?" \xB7 Animated":" \xB7 Still"}`}</p>
        <h1>${esc(p.name)}</h1>
        ${p.description?`<p class="cmp-desc">${esc(p.description)}</p>`:""}
        <div class="cmp-actions">
          ${made?`<a class="btn btn-light" href="/edit?look=${encodeURIComponent(p.id)}" data-track="community_try_look">${play} Try this look on your photo</a>`:`<a class="btn btn-light" href="${studioUrl(p.id)}" data-track="community_open_studio">${play} Open in the studio</a>`}
          <button type="button" class="btn btn-glass cmp-like" id="cmp-like" aria-pressed="false">${heart(16)}<span>${count(p.likes)}</span></button>
          <button type="button" class="btn btn-glass" id="cmp-share" aria-label="Share">Share</button>
        </div>
        <p class="cmp-meta"><span>${count(p.uses)} uses</span><span>${esc(ago(p.created))}</span>${made?p.pro?"<span>Its look uses a Pro style</span>":"<span>Its look is free to use</span>":p.pro?"<span>Uses Pro looks: free exports carry a small watermark</span>":"<span>Free to use</span>"}</p>
        <a class="cmp-maker" href="${creatorUrl(c.handle)}">
          ${avatarHtml(c,56)}
          <span class="cmp-maker-text"><span class="cmp-maker-label">Made by</span><b>${esc(c.name)}${officialMark(c,15)}</b><span class="cmp-handle">@${esc(c.handle)}</span></span>
          <span class="cmp-maker-go">${arrow}</span>
        </a>
        ${c.bio?`<p class="cmp-bio">${esc(c.bio)}</p>`:""}
        <div class="cmp-links">${linksHtml(c.links,17)}</div>
        <button type="button" class="cmp-report" id="cmp-report">Report this preset</button>
      </div>
    </article>
    <section class="cmp-more-from" id="cmp-more-from" hidden>
      <h2 class="cmp-h2">More from ${esc(c.name)}</h2>
      <div class="cmp-grid" id="cmp-more-grid"></div>
    </section>`,$("#cmp-share").addEventListener("click",()=>share(location.href,`${p.name} by ${c.name}`));let likeBtn=$("#cmp-like"),liked=!1,syncLike=__name(()=>{likeBtn.classList.toggle("on",liked),likeBtn.setAttribute("aria-pressed",String(liked)),likeBtn.lastElementChild.textContent=count(p.likes)},"syncLike");fetch(`/api/community/p/${p.id}`,{credentials:"same-origin"}).then(r=>r.json()).then(d=>{liked=!!d?.preset?.liked,syncLike()}).catch(()=>{});let post=__name(async(path2,body)=>{let r=await fetch(`/api/community/${path2}`,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});if(r.status===401)return location.href=`/studio?login&c=${p.id}`,null;let d=await r.json().catch(()=>null);if(!d?.ok)throw new Error(d?.error||"That didn\u2019t work. Try again.");return d},"post");likeBtn.addEventListener("click",async()=>{liked=!liked,syncLike();try{let d=await post(`p/${p.id}/like`,{on:liked});if(!d)return;p.likes=d.likes,liked=d.liked,syncLike(),liked&&track("community_like")}catch(e){liked=!liked,syncLike(),alert(e.message)}}),$("#cmp-report").addEventListener("click",async()=>{let reason=prompt(`What\u2019s wrong with \u201C${p.name}\u201D? (For example: offensive, spam, copied from someone else.)`);if(reason!==null)try{await post(`p/${p.id}/report`,{reason})&&alert("Thank you. We\u2019ll take a look.")}catch(e){alert(e.message)}}),communityGet(`creator/${encodeURIComponent(c.handle)}`).then(d=>{let others=[...made?d.made||[]:[],...d.items,...made?[]:d.made||[]].filter(x=>x.id!==p.id).slice(0,8);others.length&&($("#cmp-more-from").hidden=!1,$("#cmp-more-grid").innerHTML=others.map(x=>card(x,{creator:!1})).join(""))}).catch(()=>{}),track("view_community_preset")}__name(preset,"preset");function notFound(message){setMeta("Not found \xB7 Hueloop community",message),view.innerHTML=`<div class="cmp-404"><h1>${esc(message)}</h1><p><a class="btn btn-light" href="/community">See the community ${arrow}</a></p></div>`}__name(notFound,"notFound");async function share(url,title){try{if(navigator.share&&matchMedia("(pointer: coarse)").matches)return await navigator.share({title,url});await navigator.clipboard.writeText(url);let t=document.createElement("div");t.className="cmp-toast",t.textContent="Link copied",document.body.append(t),setTimeout(()=>t.remove(),1800)}catch{}}__name(share,"share");var path=decodeURIComponent(location.pathname.replace(/\/+$/,"")),mUser=path.match(/^\/community\/@([a-z0-9_.]{3,24})$/i),mPreset=path.match(/^\/community\/p\/([a-f0-9]{12})$/);mUser?creator(mUser[1].toLowerCase()):mPreset?preset(mPreset[1]):path==="/community"||path==="/community.html"||path===""?home():notFound("That page isn\u2019t here.");for(let a of document.querySelectorAll("[data-track]"))a.addEventListener("click",()=>track(a.dataset.track));track("view_community");
