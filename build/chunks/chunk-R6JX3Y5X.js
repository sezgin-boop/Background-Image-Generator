import{bakeLuts}from"./chunk-3Q3QJEGE.js";import{hexToRgb,linearToOklab,rgbToHex,toLinear,toSrgb}from"./chunk-3QSFKIWC.js";import{__name}from"./chunk-4GNC52GK.js";var r2=__name(v=>Math.round(v*100)/100,"r2"),r3=__name(v=>Math.round(v*1e3)/1e3,"r3"),pct=__name(v=>`${r2(v*100)}%`,"pct"),clamp01=__name(v=>v<0?0:v>1?1:v,"clamp01");function mapper(state){let{grad,curves}=bakeLuts(state),s=state.shape,wrap=s.wrap==="clamp"?0:s.wrap==="repeat"?1:2,wrapT=__name(x=>wrap===0?clamp01(x):wrap===1?x-Math.floor(x):1-Math.abs(1-(x%2+2)%2),"wrapT"),lut=__name((arr,row,x)=>arr[row*1024+Math.round(clamp01(x)*1023)],"lut"),bands=s.bands>=2?Math.round(s.bands):0,feather=Math.max(.001,s.feather??.35),smooth=__name((a,b,x)=>{let t=clamp01((x-a)/(b-a));return t*t*(3-2*t)},"smooth");return t=>{let v=lut(curves,2,wrapT(t*(s.repeat||1)+(s.offset||0)));if(bands){let x=v*bands,i=Math.floor(x);v=clamp01((i+smooth(1-feather,1,x-i))/(bands-1))}let k=Math.round(clamp01(v)*1023)*4;return rgbToHex([toSrgb(grad[k]),toSrgb(grad[k+1]),toSrgb(grad[k+2])])}}__name(mapper,"mapper");function sampleStops(colorAt,from,to,n){let pts=[];for(let i=0;i<n;i++){let p=from+(to-from)*i/(n-1);pts.push({pos:p,color:colorAt(p)})}return pts.filter((q,i)=>i===0||i===pts.length-1||!(q.color===pts[i-1].color&&q.color===pts[i+1].color))}__name(sampleStops,"sampleStops");function averageHex(list){if(!list.length)return"#000000";let acc=[0,0,0];return list.forEach(c=>hexToRgb(c).forEach((v,i)=>acc[i]+=v*v)),rgbToHex(acc.map(v=>Math.sqrt(v/list.length)))}__name(averageHex,"averageHex");function cssPatterns(state,aspect){let out=[],all=!0,u=1/1080;for(let l of(state.patterns||[]).slice().reverse()){if(!l.on||l.type==="none")continue;let col=hexA(l.color,Math.min(1,l.opacity*1.15)),clear=hexA(l.color,0),lw=(.35+clamp01(l.weight)*10)*u;if((l.type==="lines"||l.type==="grid"||l.type==="crosshatch")&&!(l.warp>.05)){let dirs=l.type==="lines"?[l.rotation+90]:l.type==="grid"?[l.rotation+90,l.rotation]:[l.rotation+45,l.rotation-45],gaps=l.type==="grid"?[l.scale*(l.aspect||1),l.scale]:[l.scale*(l.type==="lines"&&l.aspect||1),l.scale];dirs.forEach((deg,i)=>{let th=deg*Math.PI/180,ext=Math.abs(aspect*Math.sin(th))+Math.abs(Math.cos(th)),gap=gaps[i]*u/ext,w=lw/ext;out.push(`repeating-linear-gradient(${r2(deg)}deg, ${col} 0 ${r3(w*100)}%, ${clear} ${r3(w*100)}% ${r3(gap*100)}%)`)})}else if(l.type==="rings"&&!(l.warp>.05)){let cx=(state.shape.cx||.5)+(l.offsetX||0)*u/aspect,cy=(state.shape.cy||.5)+(l.offsetY||0)*u,sc=Math.max(1,l.scale)*u,first=l.subdiv>=1&&l.horizon||0,count=l.subdiv>=1?Math.round(l.subdiv):0;if(count){let outer=(first+count+.5)*sc,stops=[`${clear} 0%`];for(let k=0;k<count;k++){let r=(first+k+.5)*sc,a=Math.min(1,l.opacity*1.15)*(1-(l.minor||0)*(k/count)),c=hexA(l.color,a);stops.push(`${clear} ${r3((r-lw)/outer*100)}%`,`${c} ${r3(r/outer*100)}%`,`${clear} ${r3((r+lw)/outer*100)}%`)}out.push(`radial-gradient(${r2(outer/aspect*100)}% ${r2(outer*100)}% at ${pct(cx)} ${pct(cy)}, ${stops.join(", ")}, ${clear} 100%)`)}else out.push(`repeating-radial-gradient(${r2(sc/aspect*100)}% ${r2(sc*100)}% at ${pct(cx)} ${pct(cy)}, ${clear} 0%, ${clear} ${r2((1-lw/sc)*50)}%, ${col} 50%, ${clear} ${r2((1+lw/sc)*50)}%, ${clear} 100%)`)}else all=!1}return[out,all]}__name(cssPatterns,"cssPatterns");function gradientOnly(state){let d=state.distort;return state.glass.style==="none"&&(d.warp||0)+(d.liquid||0)<=.2&&!(d.waves>.1)&&!(d.ripple>.05)&&!d.swirl&&!(d.kaleido>=2)&&!(d.burst>.05)&&d.mirror==="off"}__name(gradientOnly,"gradientOnly");var hexA=__name((hex,a)=>`${hex}${Math.round(clamp01(a)*255).toString(16).padStart(2,"0")}`,"hexA"),mixHex=__name((h1,h2,t)=>{let a=hexToRgb(h1),b=hexToRgb(h2);return rgbToHex(a.map((v,i)=>v+(b[i]-v)*t))},"mixHex"),smoothstep=__name((a,b,x)=>{let t=clamp01((x-a)/(b-a));return t*t*(3-2*t)},"smoothstep");function profileLayer(x,y,R,outer,at,marks=[]){let rs=new Set;for(let k=0;k<=400;k++)rs.add(outer*k/400);for(let m of marks)m>=0&&m<=outer&&rs.add(m);let pts=[...rs].sort((a,b)=>a-b).map(r=>({r,v:at(r)})),keep=new Set([0,pts.length-1]),split=__name((i,j)=>{let worst=-1,at0=0;for(let k=i+1;k<j;k++){let f=(pts[k].r-pts[i].r)/(pts[j].r-pts[i].r||1),d=Math.max(...pts[k].v.map((v,c)=>Math.abs(v-(pts[i].v[c]+(pts[j].v[c]-pts[i].v[c])*f))));d>worst&&(worst=d,at0=k)}worst>.004&&(keep.add(at0),split(i,at0),split(at0,j))},"split");split(0,pts.length-1);let stops=[...keep].sort((a,b)=>a-b).map(k=>{let[pr,pg,pb,a]=pts[k].v,inv=a>1e-4?1/a:0;return{color:rgbToHex([pr*inv,pg*inv,pb*inv]),a:clamp01(a),pos:pts[k].r/outer}});return{x,y,r:R*outer,stops}}__name(profileLayer,"profileLayer");function sunLayer(el,blur,aspect){let R=Math.max(.002,el.size),soft=Math.min(.9,Math.hypot(Math.max(.002,el.softness??.02),blur/R)),gs=Math.max(.01,el.glowSize??.3),glow=Math.max(0,el.glow??0),rim=Math.max(0,el.rim??0),rw=Math.max(el.rimWidth??.01,.002)+soft*.5,ring=el.style==="ring",eclipse=el.style==="eclipse",arc=el.arc??1,focus=el.focus??0,kM=1,kW=1;if(arc<.999){let a0=(el.rimAngle??-90)*Math.PI/180,n=0,sm=0,sw=0;for(let pass=0;pass<2&&!n;pass++)for(let k=0;k<360;k++){let th=k*Math.PI/180,u=el.x+R*Math.cos(th)/aspect,v=el.y+R*Math.sin(th);if(pass===0&&(u<0||u>1||v<0||v>1))continue;let da=Math.abs((th-a0+3*Math.PI)%(2*Math.PI)-Math.PI);sm+=Math.exp(-((da/(Math.max(arc,.02)*Math.PI))**2));let w=Math.exp(-((da/(Math.min(Math.max(arc,.02)*2.2,1)*Math.PI))**2));sw+=1+(.25+.75*w-1)*focus,n++}kM=sm/n,kW=sw/n}let op=clamp01(el.opacity??1),lin=__name(hex=>hexToRgb(hex).map(toLinear),"lin"),c1=lin(el.color),c2=lin(el.glowColor||el.color),c3=lin(el.rimColor||el.color),rimC=ring?c3:c2.map((v,i)=>v+(c3[i]-v)*kM),glowAt=__name(r=>{let out=ring?Math.abs(r-1):Math.max(r-1,0);return glow*(Math.exp(-out/gs)+.6*Math.exp(-out/(gs*.18)))*kW},"glowAt"),at=__name(r=>{let g=glowAt(r),disc=ring?0:1-smoothstep(1-soft,1+soft,r),rl=ring?rim*Math.exp(-Math.abs(r-1)/rw)*(.35+.95*kM):rim*(Math.exp(-Math.abs(r-1)/rw)*.7+(r>=1?.3*Math.exp(-(r-1)/(rw*4)):0))*(.3+1.3*kM);eclipse&&r<1&&(rl*=.45);let P=[0,1,2].map(i=>c2[i]*g*(1-disc)+c1[i]*disc*(eclipse||ring?1:1+.35*Math.max(0,1-r*r))+rimC[i]*rl).map(v=>toSrgb(Math.min(1,v))),a=Math.min(1,Math.max(disc,...P));return P.map(v=>v*op).concat(a*op)},"at"),reach=Math.max(1+soft+(glow>0?gs*Math.log(Math.max(1.01,glow*1.6/8e-4)):.02),rim>0?1+rw*12:0),marks=[1-soft,1-soft/2,1,1+soft/2,1+soft];for(let k of[.25,.5,1,2,3,4,6,8,12])marks.push(1-k*rw,1+k*rw,1-k*soft,1+k*soft);return profileLayer(el.x,el.y,R,reach,at,marks)}__name(sunLayer,"sunLayer");function objectLayers(state,aspect){let layers=[],skipped=new Set,blur=(state.distort.blur||0)*.1;for(let el of state.elements||[]){if(el.on===!1)continue;let R=Math.max(.002,el.size),op=clamp01(el.opacity??1);if(el.type==="sun"&&(el.style==="sun"||el.style==="eclipse"||el.style==="ring"||!el.style))layers.push(sunLayer(el,blur,aspect));else if(el.type==="planet"||el.type==="blob"||el.type==="bubble"){let light=el.color||"#ffffff",dark=el.shadowColor||mixHex(light,"#000000",.7),rim=el.rimColor||light,mid=el.type==="planet"&&el.lightSide>1?dark:mixHex(light,dark,.45),edge=Math.min(.3,.025+blur/R);layers.push({x:el.x,y:el.y,r:R*(1+edge),stops:[{color:el.type==="planet"&&el.lightSide>1?dark:light,a:op,pos:0},{color:mid,a:op,pos:.7/(1+edge)},{color:dark,a:op,pos:.93/(1+edge)},{color:rim,a:op,pos:(1-edge/2)/(1+edge)},{color:rim,a:0,pos:1}]})}else el.type==="halo"?layers.push({x:el.x,y:el.y,r:R*1.2,stops:[{color:el.glowColor||el.color,a:0,pos:0},{color:el.glowColor||el.color,a:0,pos:.7},{color:el.color,a:op,pos:.83},{color:el.glowColor||el.color,a:0,pos:1}]}):el.type==="streaks"?(layers.push({x:el.x,y:el.y,r:Math.max(.2,(el.size||1)*.6),stops:[{color:el.glowColor,a:.35*op,pos:0},{color:el.glowColor,a:0,pos:1}]}),skipped.add("light streaks")):el.type==="sparks"?(el.haze>0&&layers.push({x:el.x,y:el.y,r:Math.max(.1,(el.rise||.8)*.45),stops:[{color:el.glowColor,a:Math.min(.7,el.haze*.35)*op,pos:0},{color:el.glowColor,a:0,pos:1}]}),skipped.add("sparks")):skipped.add({sun:"light rings",orb:"lens orbs",blackhole:"black holes",line:"light lines",particles:"particles",beams:"light beams",shape3d:"3D shapes",rings:"light rings",pills:"glass stacks",ribbon:"light ribbons"}[el.type]||"objects")}for(let l of layers){let prev=0;for(let q of l.stops)q.pos=Math.min(1,Math.max(prev,q.pos)),prev=q.pos}return[layers,[...skipped]]}__name(objectLayers,"objectLayers");function vignetteLayer(state,aspect){let e=state.effects;if(!(e.vignette>0)||e.vignetteShape==="frame")return null;let inner=.85+(.05-.85)*(e.vignetteSoft??.6),at=__name(r=>[0,0,0,1-(1-smoothstep(inner,1.3,r)*Math.min(1,e.vignette))**(1/2.2)],"at");return profileLayer(.5,.5,.5*Math.hypot(aspect,1),1.3,at,[inner])}__name(vignetteLayer,"vignetteLayer");var rgba=__name(q=>{let c=hexToRgb(q.color),a=q.a??1;return[c[0]*a,c[1]*a,c[2]*a,a]},"rgba");function stopAt(stops,t){if(t<=stops[0].pos)return rgba(stops[0]);for(let i=1;i<stops.length;i++)if(t<=stops[i].pos){let a=rgba(stops[i-1]),b=rgba(stops[i]),f=(t-stops[i-1].pos)/(stops[i].pos-stops[i-1].pos||1);return a.map((v,k)=>v+(b[k]-v)*f)}return rgba(stops[stops.length-1])}__name(stopAt,"stopAt");var over=__name((dst,src)=>[0,1,2].map(i=>src[i]+dst[i]*(1-src[3])),"over");function modelColorAt(m,u,v){let W=m.aspect,c=hexToRgb(m.base);if(m.kind==="linear"){let th=m.angle*Math.PI/180,dx=Math.sin(th),dy=-Math.cos(th),L=Math.abs(W*dx)+Math.abs(dy);c=over(c,stopAt(m.stops,((u-.5)*W*dx+(v-.5)*dy)/L+.5))}else if(m.kind==="radial")c=over(c,stopAt(m.stops,Math.hypot((u-m.cx)*W,v-m.cy)/m.R));else if(m.kind==="conic"){let a=Math.atan2((u-m.cx)*W,-(v-m.cy))*180/Math.PI;c=over(c,stopAt(m.stops,((a-m.from)%360+360)%360/360))}else if(m.kind==="mesh")for(let i=m.blobs.length-1;i>=0;i--){let b=m.blobs[i],k=clamp01(1-Math.hypot((u-b.x)/b.sx,(v-b.y)/b.sy)),bc=hexToRgb(b.color);c=c.map((x,j)=>x+(bc[j]-x)*k)}for(let i=(m.layers||[]).length-1;i>=0;i--){let l=m.layers[i];c=over(c,stopAt(l.stops,Math.hypot((u-l.x)*W,v-l.y)/l.r))}return c}__name(modelColorAt,"modelColorAt");function modelError(m,fine){let{cols,rows,colors}=fine,sum=0;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){let acc=[0,0,0];for(let sy=0;sy<2;sy++)for(let sx=0;sx<2;sx++){let c=modelColorAt(m,(i+.25+sx*.5)/cols,(j+.25+sy*.5)/rows);for(let k=0;k<3;k++)acc[k]+=c[k]/4}let s=hexToRgb(colors[j*cols+i]);sum+=(Math.abs(acc[0]-s[0])+Math.abs(acc[1]-s[1])+Math.abs(acc[2]-s[2]))/3}return sum/(cols*rows)*255}__name(modelError,"modelError");function gridError(samples){let{cols,rows,colors}=samples,{fine}=samples,c=colors.map(hexToRgb),at=__name((x,y)=>c[Math.min(rows-1,Math.max(0,y))*cols+Math.min(cols-1,Math.max(0,x))],"at"),sum=0;for(let j=0;j<fine.rows;j++)for(let i=0;i<fine.cols;i++){let gx=(i+.5)/fine.cols*cols-.5,gy=(j+.5)/fine.rows*rows-.5,x0=Math.floor(gx),y0=Math.floor(gy),fx=gx-x0,fy=gy-y0,s=hexToRgb(fine.colors[j*fine.cols+i]);for(let k=0;k<3;k++){let v=(at(x0,y0)[k]*(1-fx)+at(x0+1,y0)[k]*fx)*(1-fy)+(at(x0,y0+1)[k]*(1-fx)+at(x0+1,y0+1)[k]*fx)*fy;sum+=Math.abs(v-s[k])/3}}return sum/(fine.cols*fine.rows)*255}__name(gridError,"gridError");var MAX_MODEL_ERROR=7;function buildModel(state,samples){let s=state.shape,W=state.canvas.width,H=state.canvas.height,aspect=W/H,colorAt=mapper(state),rep=Math.max(1,s.repeat||1),n=Math.min(64,10+Math.ceil(rep*(s.bands>=2?s.bands:3))*3),rad=Math.PI/180,notes=[],e=state.effects,d=state.distort;state.glass.style!=="none"&&notes.push("glass"),state.dots.on&&notes.push("dots"),state.glitter.amount>0&&notes.push("glitter"),(d.warp||0)+(d.liquid||0)>.2&&notes.push("warp"),state.text?.on&&notes.push("text"),state.image?.on&&state.image.asset&&notes.push("the image layer"),(state.shapes||[]).some(sh=>sh.on!==!1)&&notes.push("drawn shapes");let model=null,own=[];if(gradientOnly(state)||!samples){if(s.mode==="linear"){let a=s.angle*rad,ext=Math.abs(aspect*Math.cos(a))+Math.abs(Math.sin(a)),proj=Math.cos(a)*(s.cx-.5)*aspect+Math.sin(a)*(s.cy-.5),zoom=Math.max(.02,s.zoom),tAt=__name(p=>.5+((p-.5)*ext-proj)/(ext*zoom),"tAt");model={kind:"linear",angle:r2(((s.angle+90)%360+360)%360),stops:sampleStops(p=>colorAt(tAt(p)),0,1,n)}}else if(s.mode==="radial"||s.mode==="diamond"){let R=Math.max(.02,s.zoom)*.5*Math.hypot(aspect,1),cx=s.cx,cy=s.cy,far=Math.max(...[[0,0],[1,0],[0,1],[1,1]].map(([x,y])=>Math.hypot((x-cx)*aspect,y-cy)))/R,reach=s.wrap==="clamp"?Math.min(far,1):far,fx=s.mode==="radial"&&s.focalX||0,fy=s.mode==="radial"&&s.focalY||0,fl=Math.hypot(fx,fy);fl>.95&&(fx*=.95/fl,fy*=.95/fl),model={kind:"radial",cx,cy,R,reach,fx,fy,aspect,stops:sampleStops(p=>colorAt(p),0,reach,n)},s.mode==="diamond"&&own.push("the diamond shape (drawn as a circle)"),(fx||fy)&&own.push("the focal point in CSS (SVG and Flutter keep it)")}else if(s.mode==="conic"||s.mode==="spiral"){let mirror=s.wrap==="mirror",tAt=__name(u=>mirror?Math.abs((u-.5)*2*Math.PI)/Math.PI:u,"tAt");model={kind:"conic",from:r2(((s.angle+270)%360+360)%360),cx:s.cx,cy:s.cy,stops:sampleStops(u=>colorAt(tAt(u)),0,1,n)},s.mode==="spiral"&&own.push("the spiral twist")}else if(s.mode==="mesh"){let soft=s.meshSoftness||1.6,blobs=state.gradient.stops.map(st=>({x:st.x,y:st.y,color:colorAt(st.pos),sx:.45+.18*soft,sy:.45+.18*soft}));model={kind:"mesh",blobs,base:averageHex(blobs.map(b=>b.color))}}}if(model){let[layers,skipped]=objectLayers(state,aspect),vig=vignetteLayer(state,aspect);if(model.layers=vig?[vig,...layers]:layers,model.aspect=aspect,model.base||=averageHex(model.kind==="mesh"?model.blobs.map(b=>b.color):model.stops.map(q=>q.color)),own.push(...skipped),samples?.fine){let err=modelError(model,samples.fine);err>MAX_MODEL_ERROR&&err>gridError(samples)&&(model=null)}}if(model)notes.push(...own);else if(samples){let{cols,rows,colors}=samples;model={kind:"grid",cols,rows,colors,base:averageHex(colors),layers:[],sampled:!0},notes.push("fine detail (this code is a smooth version of the whole picture)")}else model={kind:"linear",angle:180,stops:sampleStops(colorAt,0,1,n),layers:[]},model.base=averageHex(model.stops.map(q=>q.color)),notes.push("the shape (drawn as a vertical gradient)");let[patterns,allPatterns]=cssPatterns(state,aspect);model.patterns=patterns;let anyPattern=(state.patterns||[]).some(l=>l.on&&l.type!=="none");return model.cssNotes=[...notes,...anyPattern&&!allPatterns?["some pattern layers"]:[]],anyPattern&&notes.push("pattern layers"),model.palette=[...new Set(state.gradient.stops.slice().sort((a,b)=>a.pos-b.pos).map(q=>q.color.toLowerCase()))],model.notes=notes,model.grain=e.grain>.02?Math.min(.35,e.grain*1.1):0,model.duration=state.anim.duration,model.motion=state.output==="motion",model.aspect=aspect,model.width=W,model.height=H,model.name=state.name||"Hueloop",model}__name(buildModel,"buildModel");function averageGrid(data,width,height,cols,rows){let colors=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){let acc=[0,0,0],count=0,x0=Math.floor(i*width/cols),x1=Math.floor((i+1)*width/cols),y0=Math.floor(j*height/rows),y1=Math.floor((j+1)*height/rows);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){let k=(y*width+x)*4;acc[0]+=(data[k]/255)**2,acc[1]+=(data[k+1]/255)**2,acc[2]+=(data[k+2]/255)**2,count++}colors.push(rgbToHex(acc.map(v=>Math.sqrt(v/Math.max(1,count)))))}return colors}__name(averageGrid,"averageGrid");function sampleGrid(data,width,height,cols,rows){return{cols,rows,colors:averageGrid(data,width,height,cols,rows),fine:{cols:cols*2,rows:rows*2,colors:averageGrid(data,width,height,cols*2,rows*2)}}}__name(sampleGrid,"sampleGrid");function gridFor(aspect){let long=__name(k=>Math.max(12,Math.min(30,Math.round(12*k))),"long");return aspect>=1?{cols:long(aspect),rows:12}:{cols:12,rows:long(1/aspect)}}__name(gridFor,"gridFor");var GRID_BLUR=.6;function gridSvg(m,id,q='"'){let{cols:C,rows:R,colors}=m,at=__name((k,v)=>`${k}=${q}${v}${q}`,"at"),off=__name(v=>String(Math.round(v*1e3)/1e3).replace(/^0\./,"."),"off"),defs=[`<filter ${at("id",`${id}f`)} ${at("filterUnits","userSpaceOnUse")} ${at("x",0)} ${at("y",-1)} ${at("width",C)} ${at("height",R+2)} ${at("color-interpolation-filters","sRGB")}><feGaussianBlur ${at("stdDeviation",`0 ${GRID_BLUR}`)}/></filter>`],rects=[];for(let j=0;j<R;j++){let stops=[];for(let i=0;i<C;i++)stops.push(`<stop ${at("offset",off((i+.5)/C))} ${at("stop-color",colors[j*C+i])}/>`);defs.push(`<linearGradient ${at("id",`${id}${j}`)}>${stops.join("")}</linearGradient>`);let y0=j===0?-1:j,y1=j===R-1?R+1:j+1;rects.push(`<rect ${at("y",y0)} ${at("width",C)} ${at("height",y1-y0)} ${at("fill",`url(#${id}${j})`)}/>`)}return{defs,body:`<g ${at("filter",`url(#${id}f)`)} ${at("shape-rendering","crispEdges")}>${rects.join("")}</g>`}}__name(gridSvg,"gridSvg");function gridDataUrl(m,bare=!1){let{defs,body}=gridSvg(m,"r","'"),svg=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${m.cols} ${m.rows}' preserveAspectRatio='none'><defs>${defs.join("")}</defs>${body}</svg>`;return bare?`url(data:image/svg+xml,${svg.replace(/%/g,"%25").replace(/#/g,"%23").replace(/</g,"%3C").replace(/>/g,"%3E").replace(/'/g,"%27").replace(/\(/g,"%28").replace(/\)/g,"%29").replace(/ /g,"%20")})`:`url("data:image/svg+xml,${svg.replace(/%/g,"%25").replace(/#/g,"%23")}")`}__name(gridDataUrl,"gridDataUrl");var cssStops=__name((stops,scale=1,unit="%")=>stops.map(q=>`${q.color} ${r2(q.pos*scale)}${unit}`).join(", "),"cssStops");function cssLayer(l,aspect){let stops=l.stops.map(q=>`${hexA(q.color,q.a)} ${r2(q.pos*100)}%`).join(", ");return`radial-gradient(${r2(l.r/aspect*100)}% ${r2(l.r*100)}% at ${pct(l.x)} ${pct(l.y)}, ${stops})`}__name(cssLayer,"cssLayer");function cssImage(m,vars=!1,bare=!1){return[...m.patterns||[],...(m.layers||[]).map(l=>cssLayer(l,m.aspect))].map(x=>`${x},
    `).join("")+cssBase(m,vars,bare)}__name(cssImage,"cssImage");function cssBase(m,vars=!1,bare=!1){if(m.kind==="linear")return`linear-gradient(${vars?`calc(${m.angle}deg + var(--hl-angle, 0deg))`:`${m.angle}deg`}, ${cssStops(m.stops,100)})`;if(m.kind==="radial"){let size=`${r2(m.R/m.aspect*100)}% ${r2(m.R*100)}%`,at=vars?`var(--hl-x, ${pct(m.cx)}) var(--hl-y, ${pct(m.cy)})`:`${pct(m.cx)} ${pct(m.cy)}`;return`radial-gradient(${size} at ${at}, ${cssStops(m.stops,100)})`}return m.kind==="conic"?`conic-gradient(from ${vars?`calc(${m.from}deg + var(--hl-angle, 0deg))`:`${m.from}deg`} at ${pct(m.cx)} ${pct(m.cy)}, ${cssStops(m.stops,360,"deg")})`:m.kind==="grid"?gridDataUrl(m,bare):m.blobs.map(b=>`radial-gradient(${pct(b.sx)} ${pct(b.sy)} at ${pct(b.x)} ${pct(b.y)}, ${b.color} 0%, ${b.color}00 100%)`).join(`,
    `)}__name(cssBase,"cssBase");var noRepeat=__name(m=>m.kind==="mesh"||m.kind==="grid"||m.layers.length>0||m.patterns.length>0,"noRepeat"),GRAIN_MARKUP="<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",GRAIN_SVG=`url("data:image/svg+xml;utf8,${GRAIN_MARKUP.replace(/#/g,"%23")}")`,GRAIN_URL=`url(data:image/svg+xml,${GRAIN_MARKUP.replace(/%/g,"%25").replace(/#/g,"%23").replace(/</g,"%3C").replace(/>/g,"%3E").replace(/'/g,"%27").replace(/\(/g,"%28").replace(/\)/g,"%29").replace(/ /g,"%20")})`;function cssMotion(m){let d=r2(m.duration);if(m.kind==="linear")return{props:`  animation: hl-sway ${d}s ease-in-out infinite;
`,extra:`@property --hl-angle { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes hl-sway {
  0%, 100% { --hl-angle: -10deg; }
  50% { --hl-angle: 10deg; }
}
`};if(m.kind==="conic")return{props:`  animation: hl-turn ${d}s linear infinite;
`,extra:`@property --hl-angle { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes hl-turn { to { --hl-angle: 360deg; } }
`};if(m.kind==="radial"){let x=r2(m.cx*100),y=r2(m.cy*100);return{props:`  animation: hl-drift ${d}s ease-in-out infinite;
`,extra:`@property --hl-x { syntax: '<percentage>'; inherits: false; initial-value: ${x}%; }
@property --hl-y { syntax: '<percentage>'; inherits: false; initial-value: ${y}%; }
@keyframes hl-drift {
  0%, 100% { --hl-x: ${x}%; --hl-y: ${y}%; }
  25% { --hl-x: ${r2(x+6)}%; --hl-y: ${r2(y-4)}%; }
  50% { --hl-x: ${x}%; --hl-y: ${r2(y+5)}%; }
  75% { --hl-x: ${r2(x-6)}%; --hl-y: ${r2(y-4)}%; }
}
`}}return{props:`  background-size: 130% 130%;
  animation: hl-drift ${d}s ease-in-out infinite;
`,extra:`@keyframes hl-drift {
  0%, 100% { background-position: 0% 0%; }
  50% { background-position: 100% 100%; }
}
`}}__name(cssMotion,"cssMotion");function header(m,lang="css",css=!1){let lines=[`Hueloop \xB7 \u201C${m.name}\u201D (${m.width}\xD7${m.height}) \xB7 made with https://hueloop.app`],notes=css?m.cssNotes:m.notes;return notes.length&&lines.push(`Not included: ${notes.join(", ")}. For the exact look, export an image, video or live wallpaper.`),lang==="css"?`/* ${lines.join(`
   `)} */
`:lang==="html"?`<!-- ${lines.join(`
     `)} -->
`:lines.map(l=>`// ${l}`).join(`
`)+`
`}__name(header,"header");function toCSS(m,{animate=!1,selector=".hueloop-bg"}={}){let mo=animate&&m.motion?cssMotion(m):null,vars=!!mo&&m.kind!=="mesh"&&m.kind!=="grid",out=header(m,"css",!0);return out+=`${selector} {
  background-color: ${m.base};
  background-image: ${cssImage(m,vars)};
`,out+=noRepeat(m)&&!mo?`  background-repeat: no-repeat;
`:"",out+=m.kind==="grid"&&!mo?`  background-size: 100% 100%;
`:"",out+=mo?mo.props:"",m.grain&&(out+=`  position: relative;
  isolation: isolate;
`),out+=`}
`,m.grain&&(out+=`/* Film grain, over the background and under your content */
${selector}::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  opacity: ${r2(m.grain)};
  mix-blend-mode: overlay;
  background-image: ${GRAIN_SVG};
}
`),mo&&(out+=`${mo.extra}@media (prefers-reduced-motion: reduce) {
  ${selector} { animation: none; }
}
`),out}__name(toCSS,"toCSS");var twValue=__name(v=>v.replace(/\n\s*/g,"").replace(/, /g,",").replace(/ /g,"_"),"twValue");function toTailwind(m){let cls=["min-h-screen",`bg-[${m.base}]`,`bg-[${twValue(cssImage(m,!1,!0))}]`];noRepeat(m)&&cls.push("bg-no-repeat"),m.kind==="grid"&&cls.push("bg-[length:100%_100%]"),m.grain&&cls.push("relative","isolate","after:pointer-events-none","after:absolute","after:inset-0","after:-z-10",`after:opacity-[${r2(m.grain)}]`,"after:mix-blend-overlay",`after:bg-[${GRAIN_URL}]`);let out=header(m,"html",!0);return out+=`<div class="${cls.join(" ")}">
  <!-- your content -->
</div>

`,out+=`<!-- Your palette as theme colors (bg-hueloop-1, text-hueloop-2\u2026).

  Tailwind v4, in your CSS:
  @theme {
${m.palette.map((c,i)=>`    --color-hueloop-${i+1}: ${c};`).join(`
`)}
  }

  Tailwind v3, in tailwind.config.js \u2192 theme.extend.colors:
  hueloop: {
${m.palette.map((c,i)=>`    ${i+1}: '${c}',`).join(`
`)}
  },
-->
`,out}__name(toTailwind,"toTailwind");function svgParts(m){let W=m.width,H=m.height,stops=__name((list,scale=1)=>list.map(q=>`      <stop offset="${r3(clamp01(q.pos/scale))}" stop-color="${q.color}"/>`).join(`
`),"stops"),oval=__name((id,b)=>{let cx=b.x*W,cy=b.y*H,rx=b.sx*W,ry=b.sy*H;return`    <radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(ry)}" gradientTransform="translate(${r2(cx)} ${r2(cy)}) scale(${r3(rx/ry)} 1) translate(${r2(-cx)} ${r2(-cy)})">
      <stop offset="0" stop-color="${b.color}"/>
      <stop offset="1" stop-color="${b.color}" stop-opacity="0"/>
    </radialGradient>`},"oval"),defs=[],body=[];if(m.kind==="linear"){let th=m.angle*Math.PI/180,dx=Math.sin(th),dy=-Math.cos(th),L=Math.abs(W*dx)+Math.abs(H*dy),x1=W/2-dx*L/2,y1=H/2-dy*L/2;defs.push(`    <linearGradient id="hl" gradientUnits="userSpaceOnUse" x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(W-x1)}" y2="${r2(H-y1)}">
${stops(m.stops)}
    </linearGradient>`),body.push(`  <rect width="${W}" height="${H}" fill="url(#hl)"/>`)}else if(m.kind==="radial"){let cx=m.cx*W,cy=m.cy*H;defs.push(`    <radialGradient id="hl" gradientUnits="userSpaceOnUse" cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(m.R*m.reach*H)}" fx="${r2(cx+m.fx*m.R*H)}" fy="${r2(cy+m.fy*m.R*H)}">
${stops(m.stops,m.reach)}
    </radialGradient>`),body.push(`  <rect width="${W}" height="${H}" fill="url(#hl)"/>`)}else if(m.kind==="conic"){let cx=m.cx*W,cy=m.cy*H,far=Math.max(...[[0,0],[W,0],[0,H],[W,H]].map(([x,y])=>Math.hypot(x-cx,y-cy)))+2,N=120,pt=__name(deg=>{let a=(deg-90)*Math.PI/180;return`${r2(cx+far*Math.cos(a))} ${r2(cy+far*Math.sin(a))}`},"pt");body.push(`  <rect width="${W}" height="${H}" fill="${m.base}"/>`,'  <g shape-rendering="crispEdges">');for(let i=0;i<N;i++){let c=stopAt(m.stops,(i+.5)/N),a0=m.from+i*360/N;body.push(`    <path d="M${r2(cx)} ${r2(cy)}L${pt(a0)}L${pt(a0+360/N+.6)}Z" fill="${rgbToHex(c)}"/>`)}body.push("  </g>")}else if(m.kind==="grid"){let g=gridSvg(m,"hlr");defs.push(...g.defs.map(x=>`    ${x}`)),body.push(`  <rect width="${W}" height="${H}" fill="${m.base}"/>`,`  <svg width="${W}" height="${H}" viewBox="0 0 ${m.cols} ${m.rows}" preserveAspectRatio="none">
    ${g.body}
  </svg>`)}else body.push(`  <rect width="${W}" height="${H}" fill="${m.base}"/>`),m.blobs.slice().reverse().forEach((b,i)=>{defs.push(oval(`b${i}`,b)),body.push(`  <rect width="${W}" height="${H}" fill="url(#b${i})"/>`)});return(m.layers||[]).slice().reverse().forEach((l,i)=>{let st=l.stops.map(q=>`      <stop offset="${r3(q.pos)}" stop-color="${q.color}" stop-opacity="${r3(q.a)}"/>`).join(`
`);defs.push(`    <radialGradient id="o${i}" gradientUnits="userSpaceOnUse" cx="${r2(l.x*W)}" cy="${r2(l.y*H)}" r="${r2(l.r*H)}">
${st}
    </radialGradient>`),body.push(`  <rect width="${W}" height="${H}" fill="url(#o${i})"/>`)}),m.grain&&(defs.push('    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>'),body.push(`  <rect width="${W}" height="${H}" filter="url(#grain)" opacity="${r2(m.grain*.6)}" style="mix-blend-mode:overlay"/>`)),{defs,body}}__name(svgParts,"svgParts");function toSVG(m){let W=m.width,H=m.height,{defs,body}=svgParts(m);return`${header(m,"html")}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice">
  <defs>
${defs.join(`
`)}
  </defs>
${body.join(`
`)}
</svg>
`}__name(toSVG,"toSVG");function toReact(m,{animate=!1}={}){let mo=animate&&m.motion?cssMotion(m):null,img=cssImage(m,!!mo&&m.kind!=="mesh"&&m.kind!=="grid").replace(/\n\s*/g," "),css="";mo&&(css+=`.hueloop-bg {
${mo.props}}
${mo.extra}@media (prefers-reduced-motion: reduce) { .hueloop-bg { animation: none; } }
`),m.grain&&(css+=`.hueloop-bg::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: ${r2(m.grain)}; mix-blend-mode: overlay; background-image: ${GRAIN_SVG}; }
`);let style=["        position: 'relative',","        isolation: 'isolate',","        minHeight: '100vh',",`        backgroundColor: '${m.base}',`,`        backgroundImage: \`${img}\`,`,...noRepeat(m)&&!mo?["        backgroundRepeat: 'no-repeat',"]:[],...m.kind==="grid"&&!mo?["        backgroundSize: '100% 100%',"]:[],"        ...style,"],out=header(m,"js",!0);return out+=`// HueloopBackground.jsx: a full-screen background. Put your page inside it.
`,out+=css?`const css = \`
${css.replace(/\\/g,"\\\\").replace(/`/g,"\\`").replace(/\$\{/g,"\\${")}\`;

`:"",out+=`export default function HueloopBackground({ children, style }) {
  return (
    <div
      className="hueloop-bg"
      style={{
${style.join(`
`)}
      }}
    >
${css?`      <style>{css}</style>
`:""}      {children}
    </div>
  );
}
`,out}__name(toReact,"toReact");var swiftColor=__name(hex=>`Color(hueloop: 0x${hex.replace("#","").toUpperCase()})`,"swiftColor");function toSwiftUI(m){let stops=__name((list,scale=1,ind="              ")=>list.map(q=>`${ind}.init(color: ${swiftColor(q.color)}, location: ${r3(clamp01(q.pos/scale))})`).join(`,
`),"stops"),base;if(m.kind==="linear"){let th=m.angle*Math.PI/180,dx=Math.sin(th),dy=-Math.cos(th),L=Math.abs(m.aspect*dx)+Math.abs(dy),sx=.5-dx*L/(2*m.aspect),sy=.5-dy*L/2;base=`            LinearGradient(
              stops: [
${stops(m.stops,1,"                ")}
              ],
              startPoint: UnitPoint(x: ${r3(sx)}, y: ${r3(sy)}),
              endPoint: UnitPoint(x: ${r3(1-sx)}, y: ${r3(1-sy)})
            )`}else if(m.kind==="radial")base=`            RadialGradient(
              stops: [
${stops(m.stops,m.reach,"                ")}
              ],
              center: UnitPoint(x: ${r3(m.cx)}, y: ${r3(m.cy)}),
              startRadius: 0,
              endRadius: geo.size.height * ${r3(m.R*m.reach)}
            )`;else if(m.kind==="conic")base=`            AngularGradient(
              stops: [
${stops(m.stops,1,"                ")}
              ],
              center: UnitPoint(x: ${r3(m.cx)}, y: ${r3(m.cy)}),
              angle: .degrees(${r2(m.from-90)})
            )`;else if(m.kind==="grid"){let rows=[];for(let j=0;j<m.rows;j++){let row=[];for(let i=0;i<m.cols;i++)row.push(`.init(color: ${swiftColor(m.colors[j*m.cols+i])}, location: ${r3((i+.5)/m.cols)})`);rows.push(`              LinearGradient(stops: [${row.join(", ")}], startPoint: .leading, endPoint: .trailing)`)}base=`            VStack(spacing: 0) {
${rows.join(`
`)}
            }
            .blur(radius: geo.size.height * ${r3(GRID_BLUR/m.rows)}, opaque: true)`}else base=`            ${swiftColor(m.base)}
`+m.blobs.slice().reverse().map(b=>`            EllipticalGradient(colors: [${swiftColor(b.color)}, ${swiftColor(b.color)}.opacity(0)], center: UnitPoint(x: ${r3(b.x)}, y: ${r3(b.y)}), startRadiusFraction: 0, endRadiusFraction: ${r3(b.sx)})`).join(`
`);let objects=(m.layers||[]).slice().reverse().map(l=>`            RadialGradient(
              stops: [
${l.stops.map(q=>`                .init(color: ${swiftColor(q.color)}.opacity(${r3(q.a)}), location: ${r3(q.pos)})`).join(`,
`)}
              ],
              center: UnitPoint(x: ${r3(l.x)}, y: ${r3(l.y)}),
              startRadius: 0,
              endRadius: geo.size.height * ${r3(l.r)}
            )`).join(`
`);return`${header(m,"js")}import SwiftUI

struct HueloopBackground: View {
    var body: some View {
        GeometryReader { geo in
          ZStack {
${base}
${objects?`${objects}
`:""}          }
        }
        .ignoresSafeArea()
    }
}

struct HueloopBackground_Previews: PreviewProvider {
    static var previews: some View { HueloopBackground() }
}

// sRGB colors written as hex, like 0xE5CEBA.
fileprivate extension Color {
    init(hueloop hex: UInt32) {
        self.init(red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)
    }
}
`}__name(toSwiftUI,"toSwiftUI");var dartColor=__name(hex=>`Color(0xFF${hex.replace("#","").toUpperCase()})`,"dartColor");function toFlutter(m){let colors=__name(list=>list.map(q=>dartColor(q.color)).join(", "),"colors"),stopsOf=__name((list,scale=1)=>list.map(q=>r3(clamp01(q.pos/scale))).join(", "),"stopsOf"),short=Math.min(1,m.aspect),I="                ",deco;if(m.kind==="linear"){let th=m.angle*Math.PI/180,dx=Math.sin(th),dy=-Math.cos(th),L=Math.abs(m.aspect*dx)+Math.abs(dy),sx=(.5-dx*L/(2*m.aspect))*2-1,sy=(.5-dy*L/2)*2-1;deco=`LinearGradient(
${I}begin: Alignment(${r3(sx)}, ${r3(sy)}),
${I}end: Alignment(${r3(-sx)}, ${r3(-sy)}),
${I}colors: [${colors(m.stops)}],
${I}stops: [${stopsOf(m.stops)}],
              )`}else if(m.kind==="radial"){let focal=m.fx||m.fy?`${I}focal: Alignment(${r3((m.cx+m.fx*m.R/m.aspect)*2-1)}, ${r3((m.cy+m.fy*m.R)*2-1)}),
`:"";deco=`RadialGradient(
${I}center: Alignment(${r3(m.cx*2-1)}, ${r3(m.cy*2-1)}),
${I}radius: ${r3(m.R*m.reach/short)},
${focal}${I}colors: [${colors(m.stops)}],
${I}stops: [${stopsOf(m.stops,m.reach)}],
              )`}else m.kind==="conic"&&(deco=`SweepGradient(
${I}center: Alignment(${r3(m.cx*2-1)}, ${r3(m.cy*2-1)}),
${I}transform: const GradientRotation(${r3((m.from-90)*Math.PI/180)}),
${I}colors: [${colors(m.stops)}],
${I}stops: [${stopsOf(m.stops)}],
              )`);let layer=__name(g=>`        Positioned.fill(
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: ${g},
            ),
          ),
        ),`,"layer"),children=[],extra="",uiImport="";if(deco)children.push(layer(deco));else if(m.kind==="grid"){uiImport=`import 'dart:ui' show ImageFilter, TileMode;
`;let rows=[];for(let j=0;j<m.rows;j++)rows.push(`    [${m.colors.slice(j*m.cols,(j+1)*m.cols).map(dartColor).join(", ")}],`);let stopsList=Array.from({length:m.cols},(_,i)=>r3((i+.5)/m.cols)).join(", ");extra=`
  static const _rows = <List<Color>>[
${rows.join(`
`)}
  ];
  static const _stops = <double>[${stopsList}];
`,children.push(`        Positioned.fill(
          child: LayoutBuilder(
            builder: (context, box) => ImageFiltered(
              imageFilter: ImageFilter.blur(sigmaX: 0, sigmaY: box.maxHeight * ${r3(GRID_BLUR/m.rows)}, tileMode: TileMode.clamp),
              child: Column(
                children: [
                  for (final row in _rows)
                    Expanded(child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: row, stops: _stops)))),
                ],
              ),
            ),
          ),
        ),`)}else children.push(`        Positioned.fill(child: ColoredBox(color: ${dartColor(m.base)})),`),m.blobs.slice().reverse().forEach(b=>children.push(`        Positioned.fill(child: DecoratedBox(decoration: BoxDecoration(gradient: RadialGradient(center: Alignment(${r3(b.x*2-1)}, ${r3(b.y*2-1)}), radius: ${r3(b.sy/short)}, transform: const _Fit(), colors: [${dartColor(b.color)}, ${dartColor(b.color)}.withAlpha(0)])))),`)),extra="";(m.layers||[]).slice().reverse().forEach(l=>{children.push(layer(`RadialGradient(
${I}center: Alignment(${r3(l.x*2-1)}, ${r3(l.y*2-1)}),
${I}radius: ${r3(l.r/short)},
${I}colors: [${l.stops.map(q=>`${dartColor(q.color)}.withAlpha(${Math.round(clamp01(q.a)*255)})`).join(", ")}],
${I}stops: [${l.stops.map(q=>r3(q.pos)).join(", ")}],
              )`))});let fit=m.kind==="mesh"?`
/// Stretches a round gradient across the box (around its center), so each blob is an ellipse
/// the shape of the box, as in CSS.
class _Fit extends GradientTransform {
  const _Fit();

  @override
  Matrix4 transform(Rect bounds, {TextDirection? textDirection}) {
    final c = bounds.center;
    return Matrix4.translationValues(c.dx, c.dy, 0)
      ..multiply(Matrix4.diagonal3Values(bounds.width / bounds.height, 1, 1))
      ..multiply(Matrix4.translationValues(-c.dx, -c.dy, 0));
  }
}
`:"",body=`    return Stack(
      children: [
${children.join(`
`)}
        if (child != null) Positioned.fill(child: child!),
      ],
    );`;return`${header(m,"js")}${uiImport}import 'package:flutter/material.dart';

class HueloopBackground extends StatelessWidget {
  const HueloopBackground({super.key, this.child});
  final Widget? child;
${extra}
  @override
  Widget build(BuildContext context) {
${body}
  }
}
${fit}`}__name(toFlutter,"toFlutter");function toTokens(m){let color={};m.palette.forEach((c,i)=>{color[`hueloop-${i+1}`]={$type:"color",$value:c}});let tokens={hueloop:{$description:`Colors of \u201C${m.name}\u201D, made with https://hueloop.app`,color:{...color,background:{$type:"color",$value:m.base}},...m.stops?{gradient:{$type:"gradient",$value:m.stops.filter((_,i,a)=>a.length<=12||i%Math.ceil(a.length/12)===0||i===a.length-1).map(q=>({color:q.color,position:r3(clamp01(m.kind==="radial"?q.pos/m.reach:q.pos))}))}}:{}}},vars=[...m.palette.map((c,i)=>`  --hueloop-${i+1}: ${c};`),`  --hueloop-background: ${m.base};`,`  --hueloop-${m.kind==="grid"?"image":"gradient"}: ${cssImage(m).replace(/\n\s*/g," ")};`],use=m.kind==="grid"?`
/* Use: background: var(--hueloop-background) var(--hueloop-image) no-repeat center / 100% 100%; */
`:"";return`/* Design tokens (W3C format), for Figma Tokens Studio, Style Dictionary and friends */
${JSON.stringify(tokens,null,2)}

/* The same as CSS custom properties */
:root {
${vars.join(`
`)}
}
${use}`}__name(toTokens,"toTokens");function inkOn(hex){let lum=hexToRgb(hex).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4),L=.2126*lum[0]+.7152*lum[1]+.0722*lum[2];return(L+.05)/.05>=1.05/(L+.05)?"#111111":"#ffffff"}__name(inkOn,"inkOn");function toEmbed(m,slugName){let file=`${slugName||"hueloop"}-live.html`,fallback=cssImage(m).replace(/\n\s*/g," ");return`${header(m,"html",!0)}<!--
  Animated website background, two ways:
  1. Live wallpaper: Export \u2192 Live wallpaper \u2192 Download .html, and upload it next to your page as "${file}".
     It renders live on the GPU at any screen size (about 150 KB).
  2. Video: Export \u2192 Video \u2192 MP4, and upload it as "${slugName||"hueloop"}.mp4".
  Both fall back to a CSS version of your design, and people who ask for less motion get the still one.
-->
<section class="hero">
  <iframe class="hero-bg" src="${file}" title="" aria-hidden="true" tabindex="-1" loading="lazy"></iframe>
  <!-- or: <video class="hero-bg" src="${slugName||"hueloop"}.mp4" autoplay muted loop playsinline aria-hidden="true"></video> -->
  <div class="hero-content">
    <h1>Your headline</h1>
    <p>A short line about what you do.</p>
  </div>
</section>

<style>
  .hero {
    position: relative;
    min-height: 100vh;
    overflow: hidden;
    display: grid;
    place-items: center;
    background-color: ${m.base};
    background-image: ${fallback};${noRepeat(m)?`
    background-repeat: no-repeat;`:""}${m.kind==="grid"?`
    background-size: 100% 100%;`:""}
  }
  .hero-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border: 0;
    object-fit: cover;
    pointer-events: none;
  }
  .hero-content { position: relative; z-index: 1; text-align: center; color: ${inkOn(m.base)}; }
  @media (prefers-reduced-motion: reduce) {
    .hero-bg { display: none; }
  }
</style>
`}__name(toEmbed,"toEmbed");var NAMED=[["black","#000000"],["jet black","#0b0b0f"],["charcoal","#2a2b2e"],["graphite","#4a4d52"],["slate gray","#6b7280"],["silver","#c0c4cc"],["pale gray","#e5e7eb"],["white","#ffffff"],["warm white","#f6f1e9"],["cream","#f3e7cf"],["beige","#dccbb0"],["sand","#d8b98c"],["taupe","#8b7d6b"],["mocha brown","#6b4a3a"],["chocolate","#3d2419"],["caramel","#b8733a"],["terracotta","#c2603f"],["rust","#a3421f"],["burnt orange","#cc5500"],["orange","#ff7a1a"],["amber","#ffb020"],["gold","#d4a53a"],["champagne","#f1ddb0"],["butter yellow","#f8e58c"],["lemon yellow","#fff44f"],["olive green","#6b7a3a"],["sage green","#a3b18a"],["moss green","#4f6b36"],["forest green","#1f4d2b"],["emerald","#14a06a"],["mint","#9fe6c8"],["lime","#a3e635"],["neon green","#39ff14"],["teal","#127c7c"],["aqua","#3ad8e0"],["turquoise","#30c8b8"],["sky blue","#8ecbf0"],["baby blue","#bfe0f8"],["azure","#2f8ce0"],["cobalt blue","#1f4fd0"],["electric blue","#2a6aff"],["royal blue","#2a3fb0"],["navy","#0f1d4a"],["midnight blue","#0a1230"],["indigo","#3b2a8a"],["periwinkle","#9aa4f0"],["lavender","#c6b8ff"],["lilac","#c8a2e0"],["violet","#7a3cf0"],["purple","#6a1fa0"],["plum","#5a2350"],["deep purple","#2a0f4a"],["magenta","#e0249a"],["hot pink","#ff3d9a"],["pink","#ff9ec4"],["blush pink","#f4c6cf"],["peach","#ffc2a0"],["coral","#ff6f61"],["salmon","#f08c76"],["red","#e0142a"],["crimson","#b0102a"],["deep red","#7a0a14"],["burgundy","#5a0f24"],["maroon","#3f0d12"],["rose gold","#d8a08a"],["bronze","#8c5e2a"],["copper","#b8683a"],["ivory","#fbf7ec"],["icy blue","#dcebf5"],["steel blue","#4a6a8a"],["denim blue","#3a5a8c"],["cyan","#18d0ff"]],NAMED_LAB=NAMED.map(([n,h])=>[n,linearToOklab(hexToRgb(h).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4))]);function labOf(hex){return linearToOklab(hexToRgb(hex).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4))}__name(labOf,"labOf");function colorName(hex){let[L,a,b]=labOf(hex),best=NAMED_LAB[0],bd=1/0;for(let e of NAMED_LAB){let[L2,a2,b2]=e[1],dist=(L-L2)**2*.8+(a-a2)**2+(b-b2)**2;dist<bd&&(bd=dist,best=e)}return best[0]}__name(colorName,"colorName");function ratio(w,h){let g=__name((a,b)=>b?g(b,a%b):a,"g"),k=g(w,h);if(w/k<=32&&h/k<=32)return`${w/k}:${h/k}`;let common=[[16,9],[9,16],[4,3],[3,4],[1,1],[3,2],[2,3],[4,5],[5,4],[21,9],[9,21],[2,1],[1,2],[9,19],[19,9],[4,1],[3,1]],r=w/h,best=common.reduce((p,c)=>Math.abs(Math.log(c[0]/c[1]/r))<Math.abs(Math.log(p[0]/p[1]/r))?c:p);return`${best[0]}:${best[1]}`}__name(ratio,"ratio");function where(x,y){let v=y<.35?"top":y>.65?"bottom":"",hz=x<.35?"left":x>.65?"right":"";return v||hz?`at the ${[v,hz].filter(Boolean).join("-")}`:"in the center"}__name(where,"where");var PATTERN_WORDS={grid:"a thin grid",perspective:"a glowing perspective grid floor",lines:"fine parallel lines",crosshatch:"crosshatched lines",waves:"wavy lines",zigzag:"zigzag lines",dots:"a dot pattern",halftone:"a halftone dot texture",checker:"a checkerboard",diamonds:"a diamond pattern",hex:"a hexagon grid",triangles:"a triangle grid",cross:"small plus signs",marks:"small marks where the lines of a grid cross",scanlines:"CRT scanlines",rings:"glowing concentric arcs",contours:"topographic contour lines"},GLASS_WORDS={ribs:"seen through vertical fluted (reeded) glass",reeded:"seen through tall reeded glass slats that stretch the light into stepped, curving bands",waves:"seen through wavy glass",rings:"seen through concentric ring glass",tiles:"seen through glass tiles",hex:"seen through hexagonal glass cells",diamonds:"seen through prismatic faceted glass",bubbles:"seen through bubbled glass",shards:"seen through shattered glass shards",frosted:"behind frosted glass",clear:"behind a clear glass pane",orb:"with a glass lens sphere"},SHAPE_WORDS={line:"lines",arrow:"arrows",rect:"rectangles",circle:"circles",corners:"corner brackets",cross:"small crosses",polygon:"polygons",star:"stars",squiggle:"squiggles",arc:"arcs"};function objectWords(el,names){switch(el.type){case"sun":return(el.style==="eclipse"?"a solar eclipse with a thin bright rim":el.style==="ring"?"a glowing ring of light":el.style==="window"?`a round window onto the gradient, ringed by a soft ${colorName(el.glowColor)} halo in a dark sky`:`a glowing ${colorName(el.color)} sun`)+(el.flare>.2?" and a diamond-ring flare":"")+(el.streak>.2?", with an anamorphic lens-flare streak":"");case"orb":return el.edge>.4?"a clear crystal ball that curls the horizon light around its rim":"a clear glass lens sphere refracting the background";case"blackhole":return"a black hole with a glowing, lensed accretion disk";case"bubble":return el.style==="soap"?"iridescent soap bubbles":el.style==="bowl"?"a glossy Apple-style glass bowl":"a glossy glass sphere";case"line":return el.fill>.5?`${names?"glowing curved edges":"a glowing curved edge"} of ${names||colorName(el.color)} light, like the lit rim of a planet, dividing the colors`:el.rainbow>.2?"a curving streak of prismatic rainbow light":`a thin curving line of ${colorName(el.color)} light with a soft glow`;case"halo":return"a thin elliptical ring of light fading into a smoky trail";case"particles":return el.layout==="globe"&&el.wave>.2?`a sphere of tiny ${colorName(el.color)} dots rippling like cloth, its folds glowing ${colorName(el.accent)}`:el.layout==="slab"?"a glowing 3D block made of columns of tiny particles, with dust streaming off it":el.layout==="globe"?"a 3D globe made of tiny white dots":el.layout==="sphere"?"a sphere made of tiny glowing particles":el.layout==="spiral"?"a spiral galaxy of glowing particles":el.layout==="rays"?"bursts of glowing particles":el.layout==="disc"?"a disc of glowing particles":"a ring of glowing particles";case"beams":return el.soften>.5&&el.spread<20?`a narrow ${colorName(el.color)} spotlight shining down from a small bright source`:`soft ${colorName(el.color)} light rays shining through haze`;case"blob":return"a liquid chrome blob with mirror reflections";case"planet":return el.style==="voice"?`a dark glass orb with ribbons of ${colorName(el.color)} and ${colorName(el.shadowColor)} light flowing through its middle, like a voice assistant`:`a 3D sphere with ${el.style==="dots"?"a surface of tiny dots":el.style==="chrome"?"a mirror-chrome surface":el.style==="plain"?"a smooth matte surface":el.style==="prism"?"wedges of light fanning out like a crystal ball splitting light":"swirling marbled bands"}${el.lightSide>1?", lit from behind as a thin crescent":""}${el.gap>0?", sliced by a thin gap":""}`;case"streaks":{let a=(el.angle%180+180)%180,dir=a<20||a>160?"horizontal":a>82&&a<98?"vertical":a>60&&a<120?"steep diagonal":"diagonal";return`${el.fan>12?"a fan of ":""}${el.count>30?"many fine":"sharp"} ${dir} streaks of ${names||colorName(el.glowColor)} light with ${colorName(el.color)} cores${el.dispersion>.3?` and ${colorName(el.accent)} prism edges`:""}`}case"sparks":return`${el.feather>.6?"soft, out-of-focus":"tiny glowing"} ${colorName(el.color)} sparks rising from the bottom${el.flare>.3?", glinting like little stars":""}${el.haze>.3?` above a warm ${colorName(el.glowColor)} glow`:""}`;case"shape3d":{let solid={sphere:"sphere",torus:"torus (donut)",cube:"rounded cube",pill:"capsule",cylinder:"cylinder",gem:"faceted gem",cone:"cone",blob:"organic blob",plus:"plus sign",asterisk:"asterisk",hash:"hash sign (#)",star:"five-pointed star"}[el.shape]||"shape";return`a floating ${{glass:"clear glass 3D",chrome:"mirror-chrome 3D",clay:`matte ${colorName(el.color)} clay 3D`,iridescent:"iridescent pearly 3D"}[el.material]||"3D"} ${solid}${el.material==="glass"?" refracting the background":""}${el.shadow>.2?" with a soft contact shadow":""}`}case"rings":return el.count>1?`${el.count} nested ${el.arc<1||el.nest>.5?"arches":"rings"} of thin ${colorName(el.color)} light, each glowing ${colorName(el.glowColor)} toward the middle`:`a large circle with a thin ${colorName(el.color)} rim of light glowing ${colorName(el.glowColor)} inward`;case"ribbon":return el.mode!=="ring"&&el.head>.5?`comet-like light trails: bright ${colorName(el.color)} heads trailing fine strands of ${names||colorName(el.glowColor)} light that fade and spread out behind them`:`${el.mode==="ring"?names?"rings":"a ring":names?"flowing waves":"a flowing wave"} of fine ${names||colorName(el.glowColor)} strands of light twisting around one another, brightening to ${colorName(el.color)} where they cross${el.dots>.3?", drawn as fine particles":""}${el.haze>.2?` in a soft ${colorName(el.accent)} haze`:""}`;case"pills":return`a stack of ${el.count} glossy glass pills seen from slightly above, lit from one side in ${colorName(el.color)} fading into ${colorName(el.accent)} and black, with bright thin rims${el.glow>.2?` and a ${colorName(el.glowColor)} glow`:""}`;default:return""}}__name(objectWords,"objectWords");var andList=__name(xs=>xs.length>1?`${xs.slice(0,-1).join(", ")} and ${xs[xs.length-1]}`:xs[0]||"","andList"),RELIEF_WORDS={channels:"glowing outlines of winding channels cut into a smooth surface, with light pooled inside them",arcs:"nested arcs raised from a smooth surface, each edge catching a thin line of light",ribbons:"smooth raised ribbons on a matte surface, their edges catching thin lines of light",liquid:"liquid metal with thin neon reflections running along its ripples",wells:"round wells sunk into a smooth surface, each rimmed with a thin line of light",slabs:"interlocking slabs separated by hairline seams of light",crest:"the crest of a smooth wave, a thin line of light along its edge"},SHADOW_WORDS={palm:"palm leaves",branch:"leafy branches",monstera:"monstera leaves",window:"a sunlit window frame",blinds:"window blinds",shape:"simple geometric shapes",arch:"an arched window",lattice:"a lattice screen",picture:"a cut-out silhouette"};function motionWords(d){if(!(d.motionBlur>.25))return"";if(d.motionMode==="zoom")return`zoom-burst blur: everything streaks outward from a point ${where(d.motionX??.5,d.motionY??.5)}, as if the lens zoomed during a long exposure`;if(d.motionMode==="spin")return`spin blur: everything swirls around a point ${where(d.motionX??.5,d.motionY??.5)}, as if the camera turned during a long exposure`;let a=((d.motionAngle??30)%180+180)%180;return`smeared into long ${a<20||a>160?"horizontal":a>82&&a<98?"vertical":a>60&&a<120?"steep diagonal":"diagonal"} streaks by camera motion blur, like an intentional-camera-movement long-exposure photo`}__name(motionWords,"motionWords");function aiPrompt(state,m,target="image"){let s=state.shape,d=state.distort,e=state.effects,stops=state.gradient.stops.slice().sort((a,b)=>a.pos-b.pos),tally=new Map;stops.forEach(q=>{let n=colorName(q.color).replace(/^jet black$/,"black");tally.set(n,(tally.get(n)||0)+1)});let top=[...tally.entries()].map(([n,c],i)=>[n,c,i]).sort((x,y)=>y[1]-x[1]||x[2]-y[2]).slice(0,5).sort((x,y)=>x[2]-y[2]).map(e2=>e2[0]),colors=andList(top),labs=stops.map(q=>labOf(q.color)),L=labs.reduce((acc,l)=>acc+l[0],0)/labs.length,accents=[...(state.patterns||[]).filter(l=>l.on).map(l=>l.color),...(state.elements||[]).filter(el=>el.on!==!1).map(el=>el.glowColor||el.color).filter(Boolean)],chroma=[...labs,...accents.map(labOf)].map(l=>Math.hypot(l[1],l[2])),C=Math.max(labs.reduce((acc,l)=>acc+Math.hypot(l[1],l[2]),0)/labs.length,accents.length?Math.max(...chroma)*.7:0),mood=[L<.35?"dark and moody":L>.78?"bright and airy":"",C>.13?"vibrant":C<.04?"muted, almost monochrome":"soft"].filter(Boolean).join(", "),WC_WORDS={wash:"loose watercolor washes on textured paper, with soft bleeding edges, darker dried edges and pigment granulation",flower:"loose watercolor flowers with soft translucent petals and darker hearts, on textured paper",sprig:"delicate watercolor flowers on thin stems with buds, like pressed flowers, on textured paper",leaf:"soft watercolor leaves with darker veins, on textured paper",garden:"loose watercolor flowers among leaves, on textured paper",foliage:"watercolor foliage dabbed with a sponge in small overlapping marks, on textured paper",pond:"translucent watercolor lily pads with fine veins and little pressed flowers on stems, on textured paper"},parts=[`${{linear:`a smooth ${Math.abs(Math.sin(s.angle*Math.PI/180))>.85?"vertical":Math.abs(Math.cos(s.angle*Math.PI/180))>.85?"horizontal":"diagonal"} gradient`,radial:`a soft radial glow ${where(s.cx,s.cy)}`,conic:`a conic color sweep ${where(s.cx,s.cy)}`,diamond:"a diamond-shaped glow",spiral:"a swirling spiral of color",curves:"sweeping curved bands of light",mesh:"a soft mesh gradient of blurred color blobs",noise:"flowing, organic shapes",sky:"a bright sky with soft, fluffy clouds drifting across it, lighter toward the horizon",aurora:"northern lights: curtains of glowing light rising from a folding band over a dark, starry night sky",flow:"a soft, flowing fluid blend of colors, like silk in water",retro:(d.blur||0)>.5||(d.motionBlur||0)>.8?"soft spots of color melted into a deep, hazy blur":"big soft retro color blobs on a plain ground, 1970s poster style",pools:"soft pools of glowing color merging into one another, like blurred eclipses",mist:"layered mountain ranges one behind another, fading into soft mist and haze toward a glowing sky with a low sun",watercolor:WC_WORDS[state.style?.watercolor?.form]||WC_WORDS.wash,silk:"draped silk fabric in soft flowing folds, with a glossy sheen and bright highlights along the folds",folds:"smooth abstract sheets curving over one another like soft fabric, with crisp edges catching the light, deep soft shadows and a thin bright filament, an elegant minimal wallpaper",paper:`layered cut-paper art: ${{waves:"sheets of paper cut into rolling hills, stacked one in front of another",rings:"a tunnel of cut-paper frames around a deep center, each hole a little smaller than the one in front",arches:"nested cut-paper arches rising from the bottom"}[state.style?.paper?.layout]||"stacked sheets of cut paper"}, each sheet casting a soft shadow on the ones behind it, with crisp cut edges and fine paper fibres`,sheet:(()=>{let k=state.style?.sheet||{},paper={smooth:"smooth paper",watercolor:"cold-pressed watercolor paper with a soft bumpy tooth",kraft:"brown kraft paper with fine fibres and specks",handmade:"handmade paper with long fibres and pressed bits of petals and threads",laid:"laid paper with fine laid lines"}[k.paper]||"paper";return`a paper texture, a close-up of ${{flat:`a flat sheet of ${paper}, lit from the side`,crumpled:`a sheet of ${paper}, crumpled and smoothed out again, with sharp creases and flat facets catching the light`,folded:`a sheet of ${paper}, ${(k.folds??3)<=2?"folded in thirds like a letter":"folded into panels like a map"}, with soft ridges and valleys${(k.edges??0)>.2?" worn pale along the folds":""}`,torn:`strips of ${paper} torn across and layered like a collage, with rough torn edges showing the white paper core and a fringe of fibres, each strip casting a soft shadow`}[k.form]||`a sheet of ${paper}`}${(k.age??0)>.3?", aged and yellowed toward the edges, with faint stains and foxing":""}, a flat lay photograph`})(),relief:`a premium minimal wallpaper: ${RELIEF_WORDS[state.style?.relief?.layout]||RELIEF_WORDS.wells}`,seascape:"a misty sea painted in soft watercolor, a hazy horizon and thin broken lines of white foam and glints on the waves, on textured paper with fine grain",ocean:"an aerial satellite view of the ocean from high above, with a coastline, turquoise shallows over sand, white surf breaking on the shore, lines of waves rolling in and wisps of cloud",skyline:"a city skyline silhouette against the sky, with rows of buildings fading into haze, lit windows and a reflection in the water"}[s.mode]||"an abstract gradient"} in ${colors}`];s.bands>=2&&parts.push(`posterized into ${Math.round(s.bands)} soft layered bands`);let blurMove=motionWords(d);(d.warp||0)+(d.liquid||0)>.35&&!(blurMove&&d.warpStretch>.3)&&parts.push(d.warpStretch>.3?"stretched into long silky strands":"with liquid, marbled flow"),blurMove&&parts.push(blurMove),d.waves>.2&&parts.push("rippling in gentle waves"),d.ripple>.2&&parts.push("with concentric ripples"),d.swirl&&parts.push("twisted into a swirl"),d.kaleido>=2&&parts.push(`in ${Math.round(d.kaleido)}-fold kaleidoscopic symmetry`),d.burst>.2&&parts.push("splashed outward like an ink burst"),d.mirror!=="off"&&parts.push("mirrored symmetrically");let live=(state.elements||[]).filter(el=>el.on!==!1),plainLines=live.filter(el=>el.type==="line"&&!(el.fill>.5)&&!(el.rainbow>.2)),byKind=new Map;live.filter(el=>!plainLines.includes(el)).forEach(el=>{let k=`${el.type}:${el.mode||el.style||el.layout||""}:${el.head>.5}:${el.fill>.5}`;byKind.has(k)||byKind.set(k,[]),byKind.get(k).push(el)});let mainColor=__name(el=>colorName(el.type==="line"?el.color:el.glowColor||el.color),"mainColor"),objs=[...byKind.values()].map(g=>{let cs=[...new Set(g.map(mainColor))];return g.length>1&&["streaks","ribbon","line"].includes(g[0].type)?objectWords(g[0],andList(cs)):objectWords(g[0])}).filter(Boolean);plainLines.length===1?objs.push(objectWords(plainLines[0])):plainLines.length&&objs.push(`thin curving lines of ${andList([...new Set(plainLines.map(el=>colorName(el.color)))])} light with a soft glow`),objs.length&&parts.push(`featuring ${andList([...new Set(objs)])}`);let drawn=(state.shapes||[]).filter(sh2=>sh2.on!==!1);if(drawn.length){let kinds=[...new Set(drawn.map(sh2=>SHAPE_WORDS[sh2.kind]).filter(Boolean))].slice(0,4),hand=drawn.some(sh2=>sh2.sketch>.3),glow=drawn.some(sh2=>sh2.glow>.6);parts.push(`with ${hand?"hand-drawn":glow?"glowing neon":"thin minimal"} ${andList(kinds)} drawn in ${andList([...new Set(drawn.map(sh2=>colorName(sh2.color)))].slice(0,2))}`)}let sh=state.shadows?.on?(state.shadows.items||[]).filter(it=>it.opacity!==0):[];if(sh.length){let what=[...new Set(sh.map(it=>it.type==="stamp"?`${it.stamp||"plant"} silhouettes`:SHADOW_WORDS[it.type]).filter(Boolean))].slice(0,3);parts.push(`with soft natural shadows of ${andList(what)} falling across it, as if lit by sunlight`)}state.glass.style!=="none"&&parts.push(state.glass.maskShape==="card"?"with a frosted glass card in the middle":GLASS_WORDS[state.glass.style]||"behind glass");let pats=(state.patterns||[]).filter(l=>l.on&&PATTERN_WORDS[l.type]).map(l=>`${PATTERN_WORDS[l.type]} in ${colorName(l.color)}`);pats.length&&parts.push(`overlaid with ${[...new Set(pats)].join(" and ")}${(state.patterns||[]).some(l=>l.on&&l.warp>.2)?" that bend and flow":""}`),state.dots.on&&parts.push(state.dots.layout==="scatter"&&state.dots.softness>.4?"with soft round bokeh lights":state.dots.colorMode==="image"?"as an LED dot-matrix screen":"with a fine dot pattern"),state.glitter.amount>0&&parts.push("sprinkled with tiny sparkling stars");let fx=[],tex=state.texture?.type!=="none"&&state.texture?.amount>.15?{paper:"printed on fine textured paper",crumpled:"printed on crumpled, creased paper",scratched:"a scratched, worn surface texture",dusty:"dust specks and hairs like an old scan",film:"old film scratches, dust and flicker",canvas:"woven canvas texture",plaster:"rough plaster wall texture",folded:"printed on pebbled paper folded into soft creases",frost:"frost creeping in from the edges, with ice crystals and glints"}[state.texture.type]:"";tex&&fx.push(tex),e.stipple>.3?fx.push("stippled, grainy speck texture"):e.grain>.05&&fx.push("fine film grain"),e.glow>.3&&fx.push("soft bloom"),e.chroma>.2&&fx.push("chromatic aberration with prismatic rainbow edges"),(e.soft>.3||d.blur>.1)&&fx.push("dreamy soft focus"),e.vignette>.3&&fx.push("subtle vignette"),e.dither>=2&&fx.push("retro dithering"),e.crt>.15&&fx.push("shown on an old CRT screen, with a visible phosphor mask and scanlines");let text=state.text?.on&&state.text.content?state.text.content.includes("{time}")?"a large, minimal clock showing the time":`the text "${state.text.content.replace(/\n/g," ")}" in ${["serif","playfair","instrument"].includes(state.text.font)?"elegant serif":"clean sans-serif"} lettering`:"",size=`${m.width}\xD7${m.height}`,ar=ratio(m.width,m.height),prompt=`Abstract background: ${parts.join(", ")}.${fx.length?` ${fx[0][0].toUpperCase()}${fx.join(", ").slice(1)}.`:""} ${mood[0].toUpperCase()}${mood.slice(1)}; minimal, premium look.${text?` With ${text}.`:""}`;if(target==="midjourney")return`${prompt} --ar ${ar} --style raw${text?"":" --no text, watermark, logo"}
`;if(target==="video"){let a=state.anim,mv=[];(a.evolve>0||a.drift>0)&&mv.push("the colors slowly flow and morph"),s.mode==="mesh"&&a.meshMotion>0&&mv.push("the color blobs drift and orbit"),s.mode==="pools"&&a.meshMotion>0&&mv.push("the pools of color wander and breathe"),a.cycle&&mv.push("colors travel through the gradient"),a.rotate&&mv.push("the whole gradient slowly rotates"),a.sway&&mv.push("the light sways gently"),(state.elements||[]).filter(el=>el.on!==!1).forEach(el=>{el.spin&&mv.push(`the ${el.type==="planet"?"sphere":el.type==="particles"?"particles":"object"} slowly spins`),(el.floatX||el.floatY)&&mv.push("objects float slowly"),el.pulse&&mv.push("the light breathes softly"),el.type==="streaks"&&el.speed>0&&mv.push("streaks of light slide outward and fade in and out"),el.type==="sparks"&&mv.push(`sparks drift upward${el.sway>.01?", swaying gently":""} and fade out as they rise`),el.type==="ribbon"&&mv.push(el.head>.5?"the light trails drift and flicker slowly":"the strands of light flow slowly")}),state.tracks?.some(tr=>tr.on!==!1)&&mv.push("the scene gradually changes over the loop"),state.glitter.amount>0&&mv.push("stars twinkle"),(e.grain>.05||e.stipple>.3)&&e.grainAnimated&&mv.push("film grain flickers");let motion=mv.length?[...new Set(mv)].join(", "):"very slow, subtle movement";return prompt+=` Motion: ${motion}. A seamless ${r2(a.duration)}-second loop that ends exactly where it starts; static camera, no cuts, no people${text?"":", no text"}. Aspect ratio ${ar}, ${size}.`,`${prompt}
`}return`${prompt} High resolution ${size} (${ar}), clean, no people${text?"":", no text, no watermark"}.

Negative prompt (for Stable Diffusion, Flux and similar): text, watermark, logo, signature, people, frame, border, jpeg artifacts, low resolution
`}__name(aiPrompt,"aiPrompt");var CODE_FORMATS=[{value:"css",label:"CSS",ext:"css",mime:"text/css"},{value:"tailwind",label:"Tailwind",ext:"html",mime:"text/html"},{value:"svg",label:"SVG",ext:"svg",mime:"image/svg+xml"},{value:"react",label:"React",ext:"jsx",mime:"text/javascript"},{value:"swiftui",label:"SwiftUI",ext:"swift",mime:"text/plain"},{value:"flutter",label:"Flutter",ext:"dart",mime:"text/plain"},{value:"tokens",label:"Tokens",ext:"json.txt",mime:"text/plain"},{value:"embed",label:"Website embed",ext:"html",mime:"text/html"},{value:"ai",label:"AI prompt",ext:"txt",mime:"text/plain"}];function generate(format,state,m,{animate=!0,aiTarget="image",slugName="hueloop"}={}){switch(format){case"tailwind":return toTailwind(m);case"svg":return toSVG(m);case"react":return toReact(m,{animate});case"swiftui":return toSwiftUI(m);case"flutter":return toFlutter(m);case"tokens":return toTokens(m);case"embed":return toEmbed(m,slugName);case"ai":return aiPrompt(state,m,aiTarget);default:return toCSS(m,{animate})}}__name(generate,"generate");export{buildModel,sampleGrid,gridFor,toCSS,toTailwind,svgParts,toSVG,toReact,toSwiftUI,toFlutter,toTokens,toEmbed,colorName,aiPrompt,CODE_FORMATS,generate};
