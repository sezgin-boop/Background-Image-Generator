/*g2*/
import{createBeforeAfter}from"../chunks/chunk-22FVTNEK.js";import{createPublishDialog,createUnlock}from"../chunks/chunk-6WXM7S3E.js";import"../chunks/chunk-QYHU6Q4X.js";import{encodeSound,pickAudio,sheetGrip}from"../chunks/chunk-IOQ3AGFQ.js";import{seek}from"../chunks/chunk-3W7Y3VAL.js";import{button,color,createFeedback,custom,note,section,segmented,select,showBoot,slider,spacePlays,subhead,textField,toggle}from"../chunks/chunk-FH5Z6YHG.js";import{PALETTES,PALETTE_GROUPS,createProDialog,paletteCss}from"../chunks/chunk-36CIIIDG.js";import{I420_COLOR_SPACE,encoderRoom,exportRenderer,nextTask,pickEncoderConfig,rgbaToI420,videoBitrate,videoSupport}from"../chunks/chunk-GQ2PW54E.js";import"../chunks/chunk-RYMVMKQF.js";import"../chunks/chunk-43HUMUYW.js";import"../chunks/chunk-ST7SHFH4.js";import"../chunks/chunk-EVVPNUHX.js";import{createAccount,createAccountDialog,createFavorites,themeButton}from"../chunks/chunk-JKPAMHBM.js";import{FREE_EXPORTS_DAY,FREE_IMAGE_SIDE,createPro,offerBanner,rememberTool}from"../chunks/chunk-3RL652SZ.js";import{Renderer}from"../chunks/chunk-PXJGYM4X.js";import"../chunks/chunk-M63H5JBX.js";import{defaultState,getPath,setPath}from"../chunks/chunk-QB6EOVRB.js";import"../chunks/chunk-A6TE37FQ.js";import{downloadBlob,h,icon,slug,toast}from"../chunks/chunk-AA6MO42T.js";import{bakeLuts}from"../chunks/chunk-45FPJNVT.js";import{bakeGradient,toSrgb}from"../chunks/chunk-OD7DAANF.js";import"../chunks/chunk-4BPTK57N.js";import"../chunks/chunk-V76UN3RQ.js";import"../chunks/chunk-BBKQYYNI.js";import{track}from"../chunks/chunk-CNY3QB6J.js";import{__name}from"../chunks/chunk-E2KFFBTD.js";var CAMERAS=[{value:"rec709",label:"Standard (no log)"},{value:"applelog",label:"Apple Log (iPhone)"},{value:"slog3",label:"Sony S-Log3"},{value:"vlog",label:"Panasonic V-Log"},{value:"clog3",label:"Canon C-Log3"},{value:"logc3",label:"ARRI LogC3"},{value:"flog",label:"Fujifilm F-Log"},{value:"dlog",label:"DJI D-Log"}],CAMERA_IDS={rec709:0,applelog:1,slog3:2,vlog:3,clog3:4,logc3:5,flog:6,dlog:7},I=[1,0,0,0,1,0,0,0,1],STOCKS=[{id:"portrait400",name:"Portrait 400",group:"Color negative",xt:[1.02,-.01,-.01,-.01,1.02,-.01,0,-.03,1.03],gamma:[.97,1,1.03],contrast:.12,lift:[.035,.03,.028],gain:[1,.975,.93],sh:[.01,.004,-.004],hi:[.02,.008,-.012],sat:.9,satLo:.85,satHi:.92},{id:"gold200",name:"Gold 200",group:"Color negative",xt:[1.05,-.03,-.02,-.02,1.04,-.02,-.02,-.04,1.06],gamma:[.95,.99,1.08],contrast:.28,lift:[.025,.02,.008],gain:[1.02,.98,.85],sh:[.012,.006,-.01],hi:[.035,.02,-.03],sat:1.12,satLo:.95,satHi:1.05},{id:"vivid100",name:"Vivid 100",group:"Color negative",xt:[1.1,-.06,-.04,-.04,1.08,-.04,-.03,-.07,1.1],gamma:[1,1,1],contrast:.34,lift:[.012,.012,.016],gain:[1,.99,.98],sh:[0,0,.008],hi:[.01,.005,-.005],sat:1.3,satLo:1.05,satHi:1.1},{id:"green400",name:"Green 400",group:"Color negative",xt:[1.02,-.02,0,-.03,1.06,-.03,0,-.05,1.05],gamma:[1.02,.98,1],contrast:.22,lift:[.02,.032,.026],gain:[.97,1,.96],sh:[-.01,.014,.004],hi:[.016,.004,.004],sat:1.04,satLo:.9,satHi:1},{id:"instant",name:"Instant",group:"Color negative",xt:[1,0,0,0,1,0,.02,-.02,1],gamma:[1,1.02,1.05],contrast:.08,lift:[.07,.065,.075],gain:[.96,.94,.88],sh:[-.01,.01,.02],hi:[.03,.02,-.01],sat:.85,satLo:.8,satHi:.9},{id:"cinema500t",name:"Cinema 500T",group:"Cinema",xt:[1.03,-.02,-.01,-.02,1.03,-.01,-.02,-.02,1.04],gamma:[1.02,1,.98],contrast:.24,lift:[.016,.022,.032],gain:[1,.98,.94],sh:[-.018,.006,.028],hi:[.03,.012,-.02],sat:.98,satLo:.9,satHi:.95},{id:"cinema250d",name:"Cinema 250D",group:"Cinema",xt:[1.02,-.01,-.01,-.01,1.02,-.01,-.01,-.02,1.03],gamma:[1,1,1],contrast:.16,lift:[.018,.018,.02],gain:[1,.985,.96],sh:[-.004,.002,.008],hi:[.012,.006,-.006],sat:.95,satLo:.9,satHi:.95},{id:"tealnights",name:"Teal Nights",group:"Cinema",xt:[1.04,-.02,-.02,-.03,1.04,-.01,-.02,-.01,1.03],gamma:[1,.99,.97],contrast:.3,lift:[.01,.026,.034],gain:[1.02,.97,.9],sh:[-.03,.012,.03],hi:[.04,.012,-.03],sat:1.05,satLo:1,satHi:.95},{id:"bleach",name:"Bleach Bypass",group:"Cinema",xt:I,gamma:[1,1,1],contrast:.55,lift:[.01,.01,.012],gain:[.98,.98,.98],sh:[0,0,.004],hi:[0,0,0],sat:.45,satLo:.6,satHi:.5},{id:"slide50",name:"Slide 50",group:"Slide",xt:[1.14,-.09,-.05,-.06,1.13,-.07,-.04,-.1,1.14],gamma:[1.02,1,.98],contrast:.48,lift:[0,0,.006],gain:[1,1,1],sh:[0,-.004,.01],hi:[.008,.006,-.004],sat:1.42,satLo:1.15,satHi:1.1},{id:"chrome64",name:"Chrome 64",group:"Slide",xt:[1.1,-.06,-.04,-.03,1.06,-.03,-.02,-.06,1.08],gamma:[.96,1,1.02],contrast:.42,lift:[.012,.008,.004],gain:[1.02,.99,.95],sh:[.012,.004,-.004],hi:[.012,.008,-.01],sat:1.2,satLo:1,satHi:1.05},{id:"mutedchrome",name:"Muted Chrome",group:"Slide",xt:[1.03,-.02,-.01,-.04,1.06,-.02,-.02,-.03,1.05],gamma:[1,1,1],contrast:.36,lift:[.016,.018,.022],gain:[.99,.98,.96],sh:[-.006,0,.012],hi:[.01,.008,-.002],sat:.75,satLo:.7,satHi:.8},{id:"cross",name:"Cross Process",group:"Creative",xt:[1.06,-.04,-.02,-.02,1.08,-.06,0,-.06,1.06],gamma:[.9,.98,1.25],contrast:.42,lift:[.01,.02,.06],gain:[1.02,1.02,.86],sh:[-.02,0,.05],hi:[.04,.06,-.08],sat:1.28,satLo:1.1,satHi:1.1},{id:"expired98",name:"Expired 98",group:"Creative",xt:[1,.02,-.02,.01,.98,.01,.02,.02,.96],gamma:[.98,1,1.06],contrast:-.08,lift:[.08,.06,.075],gain:[.96,.92,.84],sh:[.018,-.004,.02],hi:[.03,.022,-.03],sat:.8,satLo:.75,satHi:.85},{id:"mono400",name:"Mono 400",group:"Black & white",mono:[.3,.59,.11],gamma:[1,1,1],contrast:.42,lift:[.02,.02,.02],gain:[.98,.98,.98],sh:[0,0,0],hi:[0,0,0],sat:0,satLo:0,satHi:0},{id:"mono100",name:"Mono 100",group:"Black & white",mono:[.25,.6,.15],gamma:[1,1,1],contrast:.24,lift:[.03,.03,.03],gain:[.99,.99,.99],sh:[0,0,0],hi:[0,0,0],sat:0,satLo:0,satHi:0},{id:"mono3200",name:"Mono 3200",group:"Black & white",mono:[.42,.48,.1],gamma:[1,1,1],contrast:.62,lift:[.055,.055,.055],gain:[.97,.97,.97],sh:[0,0,0],hi:[0,0,0],sat:0,satLo:0,satHi:0},{id:"sepia",name:"Sepia Print",group:"Black & white",mono:[.3,.59,.11],gamma:[1,1,1],contrast:.3,lift:[.05,.035,.02],gain:[.98,.93,.82],sh:[.02,.006,-.012],hi:[.03,.016,-.02],sat:0,satLo:0,satHi:0}],stockById=__name(id=>STOCKS.find(s=>s.id===id)||null,"stockById"),PROFILES=[{id:"cine35",name:"35mm cinema",short:"Tungsten stock, soft halation",hint:"A night-balanced cinema stock: fine grain, red halation around lights, highlights that roll off",film:{stock:"cinema500t",grain:.22,grainSize:1,grainRough:.4,grainColor:.2,halation:.5,halRadius:.5,bloom:.25,breath:.15,weave:.15,compression:.6,vignette:.2}},{id:"cine16",name:"16mm",short:"Daylight, bigger grain",hint:"A daylight stock on the smaller gauge: more grain, a little weave and breath",film:{stock:"cinema250d",grain:.4,grainSize:1.6,grainRough:.5,grainColor:.3,halation:.4,halRadius:.5,bloom:.15,breath:.3,weave:.35,damage:.1,compression:.5,vignette:.3}},{id:"super8",name:"Super 8",short:"Home movie, warm and weaving",hint:"Warm home-movie film: coarse grain, gate weave, flicker, dust and dark corners",film:{stock:"gold200",grain:.55,grainSize:2.2,grainRough:.6,grainColor:.4,halation:.45,halRadius:.6,bloom:.2,breath:.5,weave:.6,damage:.35,compression:.4,vignette:.45}},{id:"portrait",name:"Portrait",short:"Soft skin, gentle grain",hint:"A portrait negative: kind to skin, soft contrast, a whisper of grain",film:{stock:"portrait400",grain:.18,grainSize:1,grainRough:.35,grainColor:.2,halation:.25,halRadius:.5,bloom:.2,compression:.5,vignette:.1}},{id:"night",name:"Night city",short:"Teal shadows, glowing lights",hint:"Teal nights with lights that glow and halate",film:{stock:"tealnights",grain:.3,grainSize:1.2,grainRough:.45,grainColor:.25,halation:.7,halRadius:.6,bloom:.4,compression:.4,vignette:.25}},{id:"slide",name:"Slide",short:"Rich color, deep blacks",hint:"Reversal film: rich color, deep contrast and fine grain",film:{stock:"chrome64",grain:.15,grainSize:.8,grainRough:.4,halation:.2,halRadius:.4,compression:.2,vignette:.15}},{id:"expired",name:"Expired",short:"Faded, shifted, dusty",hint:"Film long past its date: shifted colors, colored grain, a little dust",film:{stock:"expired98",grain:.45,grainSize:1.6,grainRough:.5,grainColor:.5,halation:.3,halRadius:.5,bloom:.2,damage:.25,compression:.5,vignette:.35}},{id:"noir",name:"Noir",short:"Black and white, gritty",hint:"Fast black-and-white film: gritty grain and dark corners",film:{stock:"mono400",grain:.4,grainSize:1.4,grainRough:.6,bloom:.2,compression:.3,vignette:.4}}];function parseCube(text2){let size3=0,size1=0,title="",min=[0,0,0],max=[1,1,1],vals=[];for(let raw of text2.split(/\r?\n/)){let line2=raw.trim();if(!line2||line2[0]==="#")continue;let up=line2.toUpperCase();if(up.startsWith("TITLE"))title=line2.replace(/^TITLE\s*/i,"").replace(/^"|"$/g,"");else if(up.startsWith("LUT_3D_SIZE"))size3=parseInt(line2.split(/\s+/)[1],10);else if(up.startsWith("LUT_1D_SIZE"))size1=parseInt(line2.split(/\s+/)[1],10);else if(up.startsWith("DOMAIN_MIN"))min=line2.split(/\s+/).slice(1,4).map(Number);else if(up.startsWith("DOMAIN_MAX"))max=line2.split(/\s+/).slice(1,4).map(Number);else if(/^[-+.\d]/.test(line2)){let p=line2.split(/\s+/);p.length>=3&&vals.push(+p[0],+p[1],+p[2])}}if(size3>=2){if(size3>128)throw new Error("This LUT is too big (more than 128 points a side).");let n=size3*size3*size3;if(vals.length<n*3)throw new Error("This .cube file is cut short.");let data=new Float32Array(n*4);for(let i=0;i<n;i++)data[i*4]=vals[i*3],data[i*4+1]=vals[i*3+1],data[i*4+2]=vals[i*3+2],data[i*4+3]=1;return{size:size3,data,title,domain:[min,max]}}if(size1>=2){if(vals.length<size1*3)throw new Error("This .cube file is cut short.");let s=33,data=new Float32Array(s*s*s*4),at=__name((t,k)=>{let x=Math.min(1,Math.max(0,t))*(size1-1),i0=Math.floor(x),i1=Math.min(size1-1,i0+1),f=x-i0;return vals[i0*3+k]*(1-f)+vals[i1*3+k]*f},"at"),o=0;for(let b=0;b<s;b++)for(let g2=0;g2<s;g2++)for(let r=0;r<s;r++)data[o++]=at(r/(s-1),0),data[o++]=at(g2/(s-1),1),data[o++]=at(b/(s-1),2),data[o++]=1;return{size:s,data,title,domain:[min,max]}}throw new Error("That is not a .cube LUT (no LUT_3D_SIZE or LUT_1D_SIZE).")}__name(parseCube,"parseCube");var DB="hueloop-edit",STORE="luts",LIST_KEY="hueloop:edit:luts";function db(){return new Promise((resolve,reject)=>{let r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE),r.onsuccess=()=>resolve(r.result),r.onerror=()=>reject(r.error)})}__name(db,"db");async function idb(mode,fn){let d=await db();return new Promise((resolve,reject)=>{let tx=d.transaction(STORE,mode),req=fn(tx.objectStore(STORE));tx.oncomplete=()=>resolve(req?.result),tx.onerror=()=>reject(tx.error)})}__name(idb,"idb");function lutList(){try{let v=JSON.parse(localStorage.getItem(LIST_KEY)||"[]");return Array.isArray(v)?v.filter(x=>x&&typeof x.id=="string"):[]}catch{return[]}}__name(lutList,"lutList");function saveList(list){try{localStorage.setItem(LIST_KEY,JSON.stringify(list))}catch{}}__name(saveList,"saveList");var cache=new Map;async function addLut(file){if(file.size>12*1024*1024)throw new Error(`${file.name} is over 12 MB`);let text2=await file.text(),lut=parseCube(text2),id=`lut-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,6)}`,name=(lut.title||file.name.replace(/\.cube$/i,"")).slice(0,40);try{await idb("readwrite",s=>s.put(text2,id))}catch{}cache.set(id,lut);let entry={id,name,size:lut.size};return saveList([entry,...lutList()].slice(0,40)),entry}__name(addLut,"addLut");async function removeLut(id){cache.delete(id),saveList(lutList().filter(x=>x.id!==id));try{await idb("readwrite",s=>s.delete(id))}catch{}}__name(removeLut,"removeLut");async function getLut(id){if(!id)return null;if(cache.has(id))return cache.get(id);try{let text2=await idb("readonly",s=>s.get(id));if(!text2)return null;let lut=parseCube(text2);return cache.set(id,lut),lut}catch{return null}}__name(getLut,"getLut");var cachedLut=__name(id=>cache.get(id)||null,"cachedLut");var VS=`#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`,FS=`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_src;
uniform sampler2D u_map;
uniform sampler3D u_lut;
uniform vec2 u_texel;      // one source pixel in uv
uniform vec2 u_size;       // output pixels
uniform float u_px;        // developed pixels per final output pixel
uniform int u_turn;        // quarter turns clockwise
uniform vec2 u_flip;       // 1: mirrored
uniform vec4 u_light;      // exposure (stops), contrast, highlights, shadows
uniform vec4 u_light2;     // whites, blacks, fade, sharpen
uniform vec4 u_color;      // warmth, tint, saturation, vibrance
uniform vec4 u_color2;     // hue (radians), map amount, compression, -
uniform int u_cam;         // camera profile (0: standard)
uniform vec4 u_lutA;       // amount, size, applied to the camera's log (1), -
uniform vec3 u_lutMin;
uniform vec3 u_lutMax;
uniform float u_st;        // film stock strength (0: none)
uniform mat3 u_stXt;
uniform vec3 u_stGamma;
uniform vec3 u_stLift;
uniform vec3 u_stGain;
uniform vec3 u_stSh;
uniform vec3 u_stHi;
uniform vec4 u_stA;        // contrast, saturation, in the shadows, in the highlights
uniform vec4 u_stMono;     // on, channel weights
uniform sampler2D u_bright; // the bright parts, blurred in its mipmaps (rgb: bloom, a: halation)
uniform vec2 u_bsize;      // its size
uniform vec4 u_hal;        // amount, mip level, -, -
uniform vec3 u_halColor;
uniform vec4 u_bloom;      // amount, mip level, -, -
uniform vec4 u_grain;      // amount, size (output pixels), roughness, color
uniform vec4 u_film;       // breath, gate weave, damage, overscan
uniform vec2 u_time;       // frame number (24 a second), 1 when it moves
uniform vec4 u_leak;       // amount, time (loop phase 0..1), side angle, seed
uniform vec3 u_leakColor;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 toLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}

// The bright parts at one mip level, four taps around the point so the blur stays round.
vec4 brightAt(float lod) {
  vec2 d = exp2(lod) * 0.5 / u_bsize;
  return 0.25 * (textureLod(u_bright, v_uv + vec2(d.x, d.y), lod) + textureLod(u_bright, v_uv + vec2(-d.x, d.y), lod)
    + textureLod(u_bright, v_uv + vec2(d.x, -d.y), lod) + textureLod(u_bright, v_uv - d, lod));
}

vec2 srcUv(vec2 uv) {
  vec2 q = vec2(uv.x, 1.0 - uv.y); // y down, like the picture
  if (u_flip.x > 0.5) q.x = 1.0 - q.x;
  if (u_flip.y > 0.5) q.y = 1.0 - q.y;
  // Quarter turns clockwise: each output point reads the source turned back.
  if (u_turn == 1) q = vec2(q.y, 1.0 - q.x);
  else if (u_turn == 2) q = 1.0 - q;
  else if (u_turn == 3) q = vec2(1.0 - q.y, q.x);
  return q;
}

// ---- Camera log profiles, decoded to scene light (18% grey at 0.18).
float decodeLog(float x) {
  if (u_cam == 1) { // Apple Log
    if (x >= 0.20855) return exp2((x - 0.69336945) / 0.08550479) - 0.00964052;
    return x >= 0.0 ? sqrt(x / 47.28711236) - 0.05641088 : -0.05641088;
  }
  if (u_cam == 2) { // S-Log3
    float v = x * 1023.0;
    return v >= 171.2102946929 ? pow(10.0, (v - 420.0) / 261.5) * 0.19 - 0.01 : (v - 95.0) * 0.01125 / (171.2102946929 - 95.0);
  }
  if (u_cam == 3) return x < 0.181 ? (x - 0.125) / 5.6 : pow(10.0, (x - 0.598206) / 0.241514) - 0.00873; // V-Log
  if (u_cam == 4) { // C-Log3
    if (x < 0.097465473) return -(pow(10.0, (0.12783901 - x) / 0.36726845) - 1.0) / 14.98325;
    if (x <= 0.15277891) return (x - 0.12512219) / 1.9754798;
    return (pow(10.0, (x - 0.12240537) / 0.36726845) - 1.0) / 14.98325;
  }
  if (u_cam == 5) return x > 0.1496582 ? (pow(10.0, (x - 0.385537) / 0.24719) - 0.052272) / 5.555556 : (x - 0.092809) / 5.367655; // LogC3
  if (u_cam == 6) return x >= 0.100537775 ? (pow(10.0, (x - 0.790453) / 0.344676) - 0.009468) / 0.555556 : (x - 0.092864) / 8.735631; // F-Log
  if (u_cam == 7) return x <= 0.14 ? (x - 0.0929) / 6.025 : (pow(10.0, 3.89616 * x - 2.27752) - 0.0108) / 0.9892; // D-Log
  return x;
}
vec3 tonemap(vec3 x) {
  // A filmic curve for scene light, so log footage lands like a finished picture.
  x *= 1.35;
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
vec3 fromCamera(vec3 c) {
  vec3 lin = vec3(decodeLog(c.r), decodeLog(c.g), decodeLog(c.b));
  // Log gamuts are wide: brought to the screen's gamut, colors look this much richer.
  float L = luma(lin);
  lin = max(mix(vec3(L), lin, 1.3), 0.0);
  return toSrgb(tonemap(lin));
}

vec3 applyLut(vec3 c) {
  float n = u_lutA.y;
  vec3 t = clamp((c - u_lutMin) / max(u_lutMax - u_lutMin, vec3(1e-4)), 0.0, 1.0);
  return texture(u_lut, t * ((n - 1.0) / n) + 0.5 / n).rgb;
}

vec3 sCurve(vec3 x, float k) {
  x = clamp(x, 0.0, 1.0);
  if (k >= 0.0) return mix(x, x * x * (3.0 - 2.0 * x), k);
  return mix(x, 0.5 + (x - 0.5) * 0.55, -k);
}
vec3 filmStock(vec3 c) {
  vec3 x;
  if (u_stMono.x > 0.5) x = vec3(dot(c, u_stMono.yzw));
  else x = clamp(u_stXt * c, 0.0, 1.2);
  x = pow(max(x, 0.0), u_stGamma);
  x = sCurve(x, u_stA.x);
  x = u_stLift + (u_stGain - u_stLift) * x;
  float L = luma(x);
  float w = smoothstep(0.05, 0.95, L);
  x += u_stSh * (1.0 - w) * 1.6 + u_stHi * w * 1.4;
  if (u_stMono.x < 0.5) x = mix(vec3(luma(x)), x, u_stA.y * mix(u_stA.z, u_stA.w, w));
  return clamp(x, 0.0, 1.0);
}

void main() {
  float frame = u_time.x;
  vec2 uv = v_uv;
  // Gate weave: the frame drifts a hair in the projector gate, a little each frame.
  if (u_film.y > 0.0 && u_time.y > 0.5) {
    float t = frame / 6.0;
    vec2 wv = vec2(vnoise(vec2(t, 3.1)) - 0.5, vnoise(vec2(7.7, t)) - 0.5) + (vec2(hash1(frame), hash1(frame + 9.0)) - 0.5) * 0.35;
    uv = (uv - 0.5) * (1.0 - u_film.y * 0.012) + 0.5 + wv * u_film.y * 0.006;
  }
  // Overscan: the whole film frame inside its gate, the edges of the film around it.
  float os = u_film.w;
  vec2 gateUv = uv;
  if (os > 0.0) uv = (uv - 0.5) / (1.0 - os * 0.12) + 0.5;
  vec2 suv = srcUv(clamp(uv, 0.0, 1.0));
  vec3 raw = texture(u_src, suv).rgb;
  vec3 c = raw;

  // The camera's log profile (or a LUT made for that log) turns it into a picture.
  bool lutOnLog = u_lutA.x > 0.0 && u_lutA.z > 0.5;
  if (lutOnLog) c = mix(u_cam > 0 ? fromCamera(raw) : raw, applyLut(raw), u_lutA.x);
  else if (u_cam > 0) c = fromCamera(raw);

  // Sharpen: the picture minus a little blur of itself, on lightness only (no color fringes).
  if (u_light2.w != 0.0) {
    vec2 d = u_texel * 1.25;
    vec3 b = (texture(u_src, suv + vec2(d.x, 0.0)).rgb + texture(u_src, suv - vec2(d.x, 0.0)).rgb
      + texture(u_src, suv + vec2(0.0, d.y)).rgb + texture(u_src, suv - vec2(0.0, d.y)).rgb) * 0.25;
    float detail = luma(raw) - luma(b);
    // Below 0 it takes the detail away instead: softer.
    c += clamp(detail * u_light2.w * (u_light2.w > 0.0 ? 2.2 : 1.0), -0.25, 0.25);
  }

  // Exposure, warmth and tint in linear light, as a camera would; film breath flickers it.
  vec3 lin = toLin(clamp(c, 0.0, 1.0)) * exp2(u_light.x);
  if (u_film.x > 0.0 && u_time.y > 0.5) {
    float b = (hash1(frame * 1.31 + 2.0) - 0.5) * 2.0;
    lin *= exp2(b * u_film.x * 0.16) * (1.0 + (vec3(hash1(frame + 0.3), hash1(frame + 0.6), hash1(frame + 0.9)) - 0.5) * u_film.x * 0.06);
  }
  float w = u_color.x;
  float t = u_color.y;
  lin *= vec3(1.0 + w * 0.22, 1.0 + w * 0.03 - t * 0.12, 1.0 - w * 0.22) * vec3(1.0 + t * 0.06, 1.0, 1.0 + t * 0.06);
  // Film compression: highlights roll off softly the way negative film holds them.
  float comp = u_color2.z;
  float knee = mix(0.85, 0.45, comp);
  vec3 over = max(lin - knee, 0.0);
  lin = min(lin, vec3(knee)) + over / (1.0 + over * (0.6 + comp * 3.0));
  if (comp > 0.0) lin = mix(lin, lin * 0.96 + 0.006, comp * 0.6);
  c = toSrgb(lin);
#ifdef BRIGHT
  // The bright pass: what blooms (its color) and what halates (how bright), before the blur.
  float bm = max(c.r, max(c.g, c.b));
  float hl = smoothstep(0.55, 1.0, max(luma(c), bm * 0.9));
  o = vec4(c * smoothstep(0.5, 0.97, bm), hl * hl);
  return;
#endif

  // Tone, on lightness (colors keep their hue): highlights, shadows, whites, blacks, contrast.
  float L = clamp(luma(c), 0.0, 1.0);
  float L2 = L;
  float hiMask = smoothstep(0.35, 0.95, L);
  float shMask = 1.0 - smoothstep(0.05, 0.6, L);
  L2 += u_light.z * 0.28 * hiMask * (u_light.z > 0.0 ? (1.0 - L) * 1.6 : L);
  L2 += u_light.w * 0.32 * shMask * (u_light.w > 0.0 ? (1.0 - L) : L * 1.4);
  float wp = 1.0 - u_light2.x * 0.18;
  float bp = -u_light2.y * 0.08;
  L2 = clamp((L2 - bp) / max(wp - bp, 0.05), 0.0, 1.2);
  float k = u_light.y;
  if (k > 0.0) L2 = mix(L2, L2 * L2 * (3.0 - 2.0 * clamp(L2, 0.0, 1.0)), k);
  else L2 = mix(L2, 0.5 + (L2 - 0.5) * 0.45, -k);
  c = L > 1e-4 ? c * (L2 / L) : vec3(L2);
  float m = max(c.r, max(c.g, c.b));
  if (m > 1.0) c = mix(c / m, vec3(1.0), clamp((m - 1.0) * 0.6, 0.0, 1.0));

  // Hue, saturation and vibrance (vibrance lifts the dull colors most and spares skin a little).
  if (u_color2.x != 0.0) {
    float cs = cos(u_color2.x);
    float sn = sin(u_color2.x);
    vec3 yiq = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312) * c;
    yiq.yz = mat2(cs, sn, -sn, cs) * yiq.yz;
    c = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703) * yiq;
  }
  float Lc = luma(c);
  c = mix(vec3(Lc), c, 1.0 + u_color.z);
  if (u_color.w != 0.0) {
    float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    float skin = smoothstep(0.1, 0.0, abs(c.r - c.g - 0.12)) * step(c.b, c.g) * 0.5;
    c = mix(vec3(Lc), c, 1.0 + u_color.w * (1.0 - sat) * (1.0 - skin) * 1.4);
  }
  c = clamp(c, 0.0, 1.0);

  // The film stock, then your LUT, each as strong as you set it.
  if (u_st > 0.0) c = mix(c, filmStock(c), u_st);
  if (u_lutA.x > 0.0 && !lutOnLog) c = mix(c, applyLut(c), u_lutA.x);

  // Gradient map: lightness read through a palette, from its shadows to its highlights.
  if (u_color2.y > 0.0) {
    vec3 g = texture(u_map, vec2(clamp(luma(c), 0.0, 1.0) * (255.0 / 256.0) + 0.5 / 256.0, 0.5)).rgb;
    c = mix(c, g, u_color2.y);
  }

#ifndef BRIGHT
  // Halation: light that spread in the film's backing, a red glow around the bright parts (less
  // on them). Bloom: the bright parts glowing out into the rest, in their own color.
  float here = smoothstep(0.7, 1.0, luma(c));
  if (u_hal.x > 0.0) {
    float h = brightAt(u_hal.y).a * 0.45 + brightAt(u_hal.y + 1.0).a * 0.35 + brightAt(u_hal.y + 2.0).a * 0.2;
    vec3 add = u_halColor * clamp(h * u_hal.x * 1.5 * (1.0 - here * 0.7), 0.0, 1.0);
    c = 1.0 - (1.0 - c) * (1.0 - add);
  }
  if (u_bloom.x > 0.0) {
    vec3 b = brightAt(u_bloom.y).rgb * 0.4 + brightAt(u_bloom.y + 1.2).rgb * 0.35 + brightAt(u_bloom.y + 2.4).rgb * 0.25;
    c = 1.0 - (1.0 - c) * (1.0 - clamp(b * u_bloom.x * 1.3, 0.0, 1.0));
  }
#endif

  // Fade: a matte film look, the blacks lifted and the whites a little dimmed.
  if (u_light2.z > 0.0) c = c * (1.0 - u_light2.z * 0.2) + u_light2.z * vec3(0.1, 0.095, 0.105);

  // Light leak: warm light bleeding in from one edge, drifting slowly.
  if (u_leak.x > 0.0) {
    vec2 p = gateUv - 0.5;
    p.x *= u_size.x / u_size.y;
    float ang = u_leak.z;
    vec2 dir = vec2(cos(ang), sin(ang));
    float ph = u_leak.y * 6.2831853;
    vec3 add = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float sd = u_leak.w + fi * 1.7;
      vec2 side = vec2(-dir.y, dir.x);
      vec2 cpos = dir * (0.62 + 0.08 * sin(ph + sd)) + side * (0.35 * sin(sd * 2.3) + 0.12 * sin(ph * (fi + 1.0) + sd));
      float r = 0.32 + 0.12 * fi;
      float g = exp(-dot(p - cpos, p - cpos) / (r * r));
      vec3 tint = i == 0 ? u_leakColor : i == 1 ? mix(u_leakColor, vec3(1.0, 0.85, 0.5), 0.6) : mix(u_leakColor, vec3(1.0, 0.25, 0.35), 0.5);
      add += tint * g * (1.0 - fi * 0.25);
    }
    add *= u_leak.x;
    c = 1.0 - (1.0 - c) * (1.0 - clamp(add, 0.0, 1.0));
  }

  // Overscan: outside the gate, the film's own dark, slightly warm base, its edge a little lit.
  if (os > 0.0) {
    vec2 a = vec2(u_size.x / u_size.y, 1.0);
    vec2 pq = (gateUv - 0.5) * a;
    vec2 half_ = (0.5 * (1.0 - os * 0.12)) * a;
    float rad = 0.012 + os * 0.02;
    vec2 qd = abs(pq) - (half_ - rad);
    float sd = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0) - rad;
    float px = 1.0 / u_size.y;
    float inside = 1.0 - smoothstep(-1.2 * px, 1.2 * px, sd);
    vec3 base = vec3(0.045, 0.036, 0.03) + (vnoise(gateUv * u_size / 3.0) - 0.5) * 0.012;
    c = mix(base, c, inside);
    c += vec3(1.0, 0.55, 0.25) * exp(-abs(sd) / (5.0 * px + 0.004)) * 0.12 * os * inside;
  }

  // Film damage: specks of dust and a few fine scratches, new every frame.
  float dmg = u_film.z;
  if (dmg > 0.0) {
    float fr = u_time.y > 0.5 ? frame : 0.0;
    vec2 pp = gateUv * u_size;
    float cell = u_size.y * 0.05;
    vec2 id = floor(pp / cell);
    float r0 = hash(id + fr * 7.31);
    if (r0 < dmg * 0.09) {
      vec2 ctr = (id + vec2(hash(id + fr + 1.3), hash(id + fr + 2.9))) * cell;
      float rr = (0.6 + hash(id + fr + 4.1) * 2.6) * u_px;
      float stretch = 1.0 + hash(id + fr + 6.7) * 2.5;
      vec2 dd = pp - ctr;
      dd.x /= stretch;
      float dot_ = smoothstep(rr, rr * 0.35, length(dd));
      bool light = hash(id + fr + 8.8) < 0.25;
      c = light ? mix(c, vec3(0.92, 0.9, 0.85), dot_ * 0.85) : c * (1.0 - dot_ * 0.88);
    }
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      if (hash1(fr * 3.7 + fi * 11.0) > dmg * 0.55) continue;
      float x = hash1(fr * 1.9 + fi * 5.0) * u_size.x;
      float xw = x + sin(pp.y * 0.01 + fi) * 2.0 * u_px;
      float line = smoothstep(1.3 * u_px, 0.0, abs(pp.x - xw)) * smoothstep(0.2, 0.7, vnoise(vec2(fi * 9.0 + fr, pp.y / (u_size.y * 0.15))));
      c = hash1(fi + fr) < 0.5 ? mix(c, vec3(0.88), line * 0.55) : c * (1.0 - line * 0.5);
    }
  }

  // Grain: clumps of silver, strongest in the middle tones, new every frame.
  if (u_grain.x > 0.0) {
    float fr = u_time.y > 0.5 ? frame : 0.0;
    float sz = max(0.6, u_grain.y * 1.5) * u_px;
    vec2 gp = gl_FragCoord.xy / sz + vec2(fr * 37.1, fr * 17.7);
    float soft = vnoise(gp) * 0.62 + vnoise(gp * 2.07 + 13.1) * 0.38;
    float sharp = hash(floor(gp * 1.5));
    float n = mix(soft, sharp, u_grain.z * 0.7) - 0.5;
    vec3 nc = vec3(n);
    if (u_grain.w > 0.0) {
      vec3 cn = vec3(vnoise(gp + 31.0), vnoise(gp + 57.0), vnoise(gp + 83.0)) - 0.5;
      nc = mix(nc, cn, u_grain.w);
    }
    float Lg = luma(c);
    float resp = 0.25 + 0.95 * sqrt(clamp(4.0 * Lg * (1.0 - Lg), 0.0, 1.0));
    c += nc * u_grain.x * 0.22 * resp;
  }

  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;function mapBytes(colors){let stops=colors.map((color2,i)=>({pos:colors.length>1?i/(colors.length-1):0,color:color2})),lin=bakeGradient(stops,{space:"oklab"},256),out=new Uint8Array(256*4);for(let i=0;i<256;i++){for(let k=0;k<3;k++)out[i*4+k]=Math.round(toSrgb(lin[i*4+k])*255);out[i*4+3]=255}return out}__name(mapBytes,"mapBytes");var UNIFORMS=["u_src","u_map","u_lut","u_texel","u_size","u_px","u_turn","u_flip","u_light","u_light2","u_color","u_color2","u_cam","u_lutA","u_lutMin","u_lutMax","u_st","u_stXt","u_stGamma","u_stLift","u_stGain","u_stSh","u_stHi","u_stA","u_stMono","u_bright","u_bsize","u_hal","u_halColor","u_bloom","u_grain","u_film","u_time","u_leak","u_leakColor"],_Develop=class _Develop{constructor(){this.canvas=document.createElement("canvas");let gl2=this.canvas.getContext("webgl2",{premultipliedAlpha:!1,preserveDrawingBuffer:!0,antialias:!1});if(!gl2)throw new Error("WebGL 2 is not available");this.gl=gl2;let sh=__name((type,src)=>{let s=gl2.createShader(type);if(gl2.shaderSource(s,src),gl2.compileShader(s),!gl2.getShaderParameter(s,gl2.COMPILE_STATUS))throw new Error(gl2.getShaderInfoLog(s));return s},"sh"),program=__name(fs=>{let p=gl2.createProgram();if(gl2.attachShader(p,sh(gl2.VERTEX_SHADER,VS)),gl2.attachShader(p,sh(gl2.FRAGMENT_SHADER,fs)),gl2.bindAttribLocation(p,0,"a_pos"),gl2.linkProgram(p),!gl2.getProgramParameter(p,gl2.LINK_STATUS))throw new Error(gl2.getProgramInfoLog(p));let loc={};for(let n of UNIFORMS)loc[n]=gl2.getUniformLocation(p,n);return{p,loc}},"program");this.main=program(FS),this.brightProg=null,this.program=program;let buf=gl2.createBuffer();gl2.bindBuffer(gl2.ARRAY_BUFFER,buf),gl2.bufferData(gl2.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl2.STATIC_DRAW),this.vao=gl2.createVertexArray(),gl2.bindVertexArray(this.vao),gl2.enableVertexAttribArray(0),gl2.vertexAttribPointer(0,2,gl2.FLOAT,!1,0,0);let tex=__name((target=gl2.TEXTURE_2D)=>{let t=gl2.createTexture();return gl2.bindTexture(target,t),gl2.texParameteri(target,gl2.TEXTURE_WRAP_S,gl2.CLAMP_TO_EDGE),gl2.texParameteri(target,gl2.TEXTURE_WRAP_T,gl2.CLAMP_TO_EDGE),target===gl2.TEXTURE_3D&&gl2.texParameteri(target,gl2.TEXTURE_WRAP_R,gl2.CLAMP_TO_EDGE),gl2.texParameteri(target,gl2.TEXTURE_MAG_FILTER,gl2.LINEAR),gl2.texParameteri(target,gl2.TEXTURE_MIN_FILTER,gl2.LINEAR),t},"tex");this.srcTex=tex(),this.mapTex=tex(),this.lutTex=tex(gl2.TEXTURE_3D),gl2.texImage3D(gl2.TEXTURE_3D,0,gl2.RGBA16F,2,2,2,0,gl2.RGBA,gl2.FLOAT,new Float32Array([0,0,0,1,1,0,0,1,0,1,0,1,1,1,0,1,0,0,1,1,1,0,1,1,0,1,1,1,1,1,1,1])),this.brightTex=tex(),this.brightFb=gl2.createFramebuffer(),this.bw=0,this.bh=0,this.lut=null,this.mapKey="",this.srcKey=null,this.srcW=1,this.srcH=1}static sourceSize(src,turn=0){let w=src.videoWidth||src.naturalWidth||src.width||1,h2=src.videoHeight||src.naturalHeight||src.height||1;return turn%2?{w:h2,h:w}:{w,h:h2}}setSource(src,{force=!1}={}){let gl2=this.gl,isVideo=typeof HTMLVideoElement<"u"&&src instanceof HTMLVideoElement;if(!force&&!isVideo&&this.srcKey===src)return;this.srcKey=src,gl2.bindTexture(gl2.TEXTURE_2D,this.srcTex),gl2.pixelStorei(gl2.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),gl2.pixelStorei(gl2.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl2.BROWSER_DEFAULT_WEBGL),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.RGBA,gl2.RGBA,gl2.UNSIGNED_BYTE,src),gl2.generateMipmap(gl2.TEXTURE_2D),gl2.texParameteri(gl2.TEXTURE_2D,gl2.TEXTURE_MIN_FILTER,gl2.LINEAR_MIPMAP_LINEAR);let s=_Develop.sourceSize(src);this.srcW=s.w,this.srcH=s.h}setMap(colors){let key=(colors||[]).join(",");if(key===this.mapKey||!colors?.length)return;this.mapKey=key;let gl2=this.gl;gl2.bindTexture(gl2.TEXTURE_2D,this.mapTex),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.RGBA,256,1,0,gl2.RGBA,gl2.UNSIGNED_BYTE,mapBytes(colors))}setLut(lut){if(lut===this.lut||(this.lut=lut,!lut))return;let gl2=this.gl;gl2.bindTexture(gl2.TEXTURE_3D,this.lutTex),gl2.texImage3D(gl2.TEXTURE_3D,0,gl2.RGBA16F,lut.size,lut.size,lut.size,0,gl2.RGBA,gl2.FLOAT,lut.data)}render(e,width,height,{phase=0,time=0,still=!0,px=1,lut=null}={}){let gl2=this.gl,c=this.canvas;c.width!==width&&(c.width=width),c.height!==height&&(c.height=height);let{light:l,color:k,looks:f,frame:fr,film:fm}=e,mapOn=f.map&&f.mapColors?.length?f.mapAmount:0;mapOn&&this.setMap(f.mapColors);let lutOn=fm.lut&&lut?fm.lutAmount:0;lutOn&&this.setLut(lut),gl2.bindVertexArray(this.vao),gl2.activeTexture(gl2.TEXTURE0),gl2.bindTexture(gl2.TEXTURE_2D,this.srcTex),gl2.activeTexture(gl2.TEXTURE1),gl2.bindTexture(gl2.TEXTURE_2D,this.mapTex),gl2.activeTexture(gl2.TEXTURE2),gl2.bindTexture(gl2.TEXTURE_3D,this.lutTex),gl2.activeTexture(gl2.TEXTURE3),gl2.bindTexture(gl2.TEXTURE_2D,null),gl2.activeTexture(gl2.TEXTURE0);let set2=__name(L=>{gl2.uniform1i(L.u_src,0),gl2.uniform1i(L.u_map,1),gl2.uniform1i(L.u_lut,2),gl2.uniform2f(L.u_texel,1/this.srcW,1/this.srcH),gl2.uniform2f(L.u_size,width,height),gl2.uniform1f(L.u_px,Math.max(.25,px)),gl2.uniform1i(L.u_turn,(Math.round((fr.turn||0)/90)%4+4)%4),gl2.uniform2f(L.u_flip,fr.flipX?1:0,fr.flipY?1:0),gl2.uniform4f(L.u_light,l.exposure,l.contrast,l.highlights,l.shadows),gl2.uniform4f(L.u_light2,l.whites,l.blacks,f.fade,e.detail.sharpen),gl2.uniform4f(L.u_color,k.warmth,k.tint,k.saturation,k.vibrance),gl2.uniform4f(L.u_color2,k.hue*Math.PI/180,mapOn,fm.compression,0),gl2.uniform1i(L.u_cam,CAMERA_IDS[fm.camera]||0),gl2.uniform4f(L.u_lutA,lutOn,lut?.size||2,fm.lutLog?1:0,0),gl2.uniform3fv(L.u_lutMin,lut?.domain?.[0]||[0,0,0]),gl2.uniform3fv(L.u_lutMax,lut?.domain?.[1]||[1,1,1]);let st=stockById(fm.stock);if(gl2.uniform1f(L.u_st,st?fm.stockAmount:0),st){let x=st.xt||[1,0,0,0,1,0,0,0,1];gl2.uniformMatrix3fv(L.u_stXt,!1,[x[0],x[3],x[6],x[1],x[4],x[7],x[2],x[5],x[8]]),gl2.uniform3fv(L.u_stGamma,st.gamma),gl2.uniform3fv(L.u_stLift,st.lift),gl2.uniform3fv(L.u_stGain,st.gain),gl2.uniform3fv(L.u_stSh,st.sh),gl2.uniform3fv(L.u_stHi,st.hi),gl2.uniform4f(L.u_stA,st.contrast,st.sat,st.satLo,st.satHi),gl2.uniform4f(L.u_stMono,st.mono?1:0,...st.mono||[0,0,0])}let blur=__name(share=>Math.max(0,Math.log2(this.bh*share)),"blur");gl2.uniform4f(L.u_hal,fm.halation,blur(.003+fm.halRadius*.016),0,0),gl2.uniform4f(L.u_bloom,fm.bloom,blur(.006+fm.bloomRadius*.03),0,0),gl2.uniform1i(L.u_bright,3),gl2.uniform2f(L.u_bsize,this.bw||1,this.bh||1),gl2.uniform3fv(L.u_halColor,hexRgb(fm.halColor||"#ff4a1c")),gl2.uniform4f(L.u_grain,fm.grain,fm.grainSize,fm.grainRough,fm.grainColor),gl2.uniform4f(L.u_film,fm.breath,fm.weave,fm.damage,fm.overscan),gl2.uniform2f(L.u_time,Math.floor(time*24+1e-4),still?0:1),gl2.uniform4f(L.u_leak,f.leak,phase,(f.leakAngle??0)*Math.PI/180,1.3+(f.leakSeed||0)*.77),gl2.uniform3fv(L.u_leakColor,hexRgb(f.leakColor||"#ff8a3c"))},"set");if(fm.halation>0||fm.bloom>0){let k2=Math.min(.5,1024/Math.max(width,height)),bw=Math.max(8,Math.round(width*k2)),bh=Math.max(8,Math.round(height*k2));(bw!==this.bw||bh!==this.bh)&&(this.bw=bw,this.bh=bh,gl2.activeTexture(gl2.TEXTURE3),gl2.bindTexture(gl2.TEXTURE_2D,this.brightTex),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.RGBA,bw,bh,0,gl2.RGBA,gl2.UNSIGNED_BYTE,null),gl2.texParameteri(gl2.TEXTURE_2D,gl2.TEXTURE_MIN_FILTER,gl2.LINEAR_MIPMAP_LINEAR),gl2.bindFramebuffer(gl2.FRAMEBUFFER,this.brightFb),gl2.framebufferTexture2D(gl2.FRAMEBUFFER,gl2.COLOR_ATTACHMENT0,gl2.TEXTURE_2D,this.brightTex,0),gl2.bindTexture(gl2.TEXTURE_2D,null),gl2.activeTexture(gl2.TEXTURE0)),this.brightProg||(this.brightProg=this.program(FS.replace("#version 300 es",`#version 300 es
#define BRIGHT`))),gl2.bindFramebuffer(gl2.FRAMEBUFFER,this.brightFb),gl2.viewport(0,0,bw,bh),gl2.useProgram(this.brightProg.p),set2(this.brightProg.loc),gl2.drawArrays(gl2.TRIANGLE_STRIP,0,4),gl2.bindFramebuffer(gl2.FRAMEBUFFER,null),gl2.activeTexture(gl2.TEXTURE3),gl2.bindTexture(gl2.TEXTURE_2D,this.brightTex),gl2.generateMipmap(gl2.TEXTURE_2D),gl2.activeTexture(gl2.TEXTURE0)}return gl2.viewport(0,0,width,height),gl2.useProgram(this.main.p),set2(this.main.loc),gl2.drawArrays(gl2.TRIANGLE_STRIP,0,4),c}};__name(_Develop,"Develop");var Develop=_Develop;function hexRgb(hex){let n=parseInt(String(hex).replace("#",""),16)||0;return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}__name(hexRgb,"hexRgb");var CHARSETS=[{id:"standard",label:"Standard",chars:" .:-=+*#%@"},{id:"classic",label:"Detailed",chars:" .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"},{id:"minimal",label:"Minimal",chars:" .:oO@"},{id:"ink",label:"Ink",chars:" .,;!vlLFE$"},{id:"blocks",label:"Blocks",chars:" \u2591\u2592\u2593\u2588"},{id:"quadrants",label:"Quadrants",chars:" \u2598\u259D\u2580\u2596\u258C\u259E\u259B\u2597\u259A\u2590\u259C\u2584\u2599\u259F\u2588"},{id:"bars",label:"Bars",chars:" \u2581\u2582\u2583\u2584\u2585\u2586\u2587\u2588"},{id:"binary",label:"Binary",chars:"01"},{id:"numeric",label:"Numbers",chars:" 0123456789"},{id:"alpha",label:"Letters",chars:" ABCDEFGHIJKLMNOPQRSTUVWXYZ"},{id:"lower",label:"Lowercase",chars:" abcdefghijklmnopqrstuvwxyz"},{id:"hacker",label:"Hacker",chars:" .:;!|/<>{}[]()$#@%&*+=?^~"},{id:"matrix",label:"Matrix",chars:" \uFF66\uFF71\uFF73\uFF74\uFF75\uFF76\uFF77\uFF79\uFF7A\uFF7B\uFF7C\uFF7D\uFF7E\uFF7F\uFF80\uFF82\uFF83\uFF85\uFF86\uFF87\uFF88\uFF8A\uFF8B\uFF8E\uFF8F\uFF90\uFF91\uFF92\uFF93\uFF94\uFF95\uFF97\uFF98\uFF9C0123456789Z:.=*+-<>|"},{id:"katakana",label:"Katakana",chars:" \u30A2\u30A4\u30A6\u30A8\u30AA\u30AB\u30AD\u30AF\u30B1\u30B3\u30B5\u30B7\u30B9\u30BB\u30BD\u30BF\u30C1\u30C4\u30C6\u30C8\u30CA\u30CB\u30CC\u30CD\u30CE\u30CF\u30D2\u30D5\u30D8\u30DB\u30DE\u30DF\u30E0\u30E1\u30E2\u30E4\u30E6\u30E8\u30E9\u30EA\u30EB\u30EC\u30ED\u30EF\u30F2\u30F3"},{id:"greek",label:"Greek",chars:" \u03B1\u03B2\u03B3\u03B4\u03B5\u03B6\u03B7\u03B8\u03B9\u03BA\u03BB\u03BC\u03BD\u03BE\u03BF\u03C0\u03C1\u03C3\u03C4\u03C5\u03C6\u03C7\u03C8\u03C9\u03A9\u03A3\u0394\u03A6"},{id:"cyrillic",label:"Cyrillic",chars:" \u0430\u0431\u0432\u0433\u0434\u0435\u0436\u0437\u0438\u043A\u043B\u043C\u043D\u043E\u043F\u0440\u0441\u0442\u0443\u0444\u0445\u0446\u0447\u0448\u0449\u044D\u044E\u044F\u0416\u0428\u0429\u0424\u042E"},{id:"math",label:"Math",chars:" \xB7+\u2212\xD7\xF7=\u2260\u2248\u221E\u221A\u2211\u222B\u2202\u2206\u03C0\xB1\u2264\u2265"},{id:"box",label:"Box drawing",chars:" \u2500\u2502\u250C\u2510\u2514\u2518\u251C\u2524\u252C\u2534\u253C\u2550\u2551\u2554\u2557\u255A\u255D\u2560\u2563\u2566\u2569\u256C"},{id:"arrows",label:"Arrows",chars:" \u2190\u2191\u2192\u2193\u2196\u2197\u2198\u2199\u2194\u2195"},{id:"dots",label:"Dots",chars:" \xB7\u2219\u2022\u25CF"},{id:"circles",label:"Circles",chars:" \xB7\u2218\u25CB\u25CE\u25C9\u25CF"},{id:"geometric",label:"Shapes",chars:" \xB7\u25AA\u25AB\u25E6\u25CB\u25C7\u25C6\u25A1\u25A0\u25B2\u25B3"},{id:"stars",label:"Stars",chars:" \xB7\u22C6\u2726\u2727\u2605\u2606\u2736"},{id:"hearts",label:"Hearts",chars:" \u2661\u2665"},{id:"cards",label:"Cards",chars:" \u2664\u2667\u2661\u2662\u2660\u2663\u2665\u2666"},{id:"music",label:"Music",chars:" \u2669\u266A\u266B\u266C"},{id:"moon",label:"Moon phases",chars:"\u{1F311}\u{1F312}\u{1F313}\u{1F314}\u{1F315}",color:!0},{id:"squares",label:"Color squares",chars:"\u2B1B\u{1F7EB}\u{1F7E5}\u{1F7E7}\u{1F7E8}\u{1F7E9}\u{1F7E6}\u{1F7EA}\u2B1C",color:!0,byColor:!0},{id:"emojihearts",label:"Color hearts",chars:"\u{1F5A4}\u{1F90E}\u2764\u{1F9E1}\u{1F49B}\u{1F49A}\u{1F499}\u{1F49C}\u{1F90D}",color:!0,byColor:!0},{id:"custom",label:"Your own",chars:""}],charsetById=__name(id=>CHARSETS.find(c=>c.id===id)||CHARSETS[0],"charsetById"),FONTS=[{value:"mono",label:"Mono",css:'600 SIZEpx ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace'},{value:"bold",label:"Heavy",css:'900 SIZEpx ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace'},{value:"type",label:"Typewriter",css:'700 SIZEpx "Courier New", Courier, "Liberation Mono", monospace'},{value:"sans",label:"Sans",css:'700 SIZEpx system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'},{value:"serif",label:"Serif",css:'700 SIZEpx Georgia, "Times New Roman", "Liberation Serif", serif'}],ART_PALETTES=[{id:"bw",name:"Black & white",group:"mono",colors:["#000000","#ffffff"]},{id:"grey4",name:"Grey, 4 tones",group:"mono",colors:["#000000","#555555","#aaaaaa","#ffffff"]},{id:"grey8",name:"Grey, 8 tones",group:"mono",colors:["#000000","#242424","#494949","#6d6d6d","#929292","#b6b6b6","#dbdbdb","#ffffff"]},{id:"mac",name:"Old Mac",group:"mono",colors:["#1d1d1b","#f2efe6"]},{id:"paperink",name:"Ink & paper",group:"mono",colors:["#16130f","#5c5346","#b9ac93","#f1e9d6"]},{id:"amber",name:"Amber screen",group:"mono",colors:["#000000","#3a1f00","#7a4200","#ffb000","#ffd27a"]},{id:"phosphor",name:"Green screen",group:"mono",colors:["#000000","#003b00","#008f11","#00ff41","#b6ffc8"]},{id:"sepia",name:"Sepia",group:"mono",colors:["#1b120a","#3a2616","#6b4a2b","#a47a4a","#d8b98a","#f4e6c8"]},{id:"cyano",name:"Blueprint blues",group:"mono",colors:["#06163a","#0f2f73","#2f62b8","#8fb8ea","#eef5ff"]},{id:"gameboy",name:"Game Boy",group:"retro",colors:["#0f380f","#306230","#8bac0f","#9bbc0f"]},{id:"cga0",name:"CGA cyan",group:"retro",colors:["#000000","#55ffff","#ff55ff","#ffffff"]},{id:"cga1",name:"CGA red",group:"retro",colors:["#000000","#55ff55","#ff5555","#ffff55"]},{id:"rgb3",name:"Teletext",group:"retro",colors:["#000000","#ff0000","#00ff00","#ffff00","#0000ff","#ff00ff","#00ffff","#ffffff"]},{id:"ega",name:"EGA",group:"retro",colors:["#000000","#0000aa","#00aa00","#00aaaa","#aa0000","#aa00aa","#aa5500","#aaaaaa","#555555","#5555ff","#55ff55","#55ffff","#ff5555","#ff55ff","#ffff55","#ffffff"]},{id:"pico8",name:"PICO-8",group:"retro",colors:["#000000","#1d2b53","#7e2553","#008751","#ab5236","#5f574f","#c2c3c7","#fff1e8","#ff004d","#ffa300","#ffec27","#00e436","#29adff","#83769c","#ff77a8","#ffccaa"]},{id:"c64",name:"C64",group:"retro",colors:["#000000","#ffffff","#68372b","#70a4b2","#6f3d86","#588d43","#352879","#b8c76f","#6f4f25","#433900","#9a6759","#444444","#6c6c6c","#9ad284","#6c5eb5","#959595"]},{id:"zx",name:"ZX Spectrum",group:"retro",colors:["#000000","#0000d7","#d70000","#d700d7","#00d700","#00d7d7","#d7d700","#d7d7d7","#0000ff","#ff0000","#ff00ff","#00ff00","#00ffff","#ffff00","#ffffff"]},{id:"apple2",name:"Apple II",group:"retro",colors:["#000000","#6c2940","#403578","#d93cf0","#135740","#808080","#2697f0","#bfb4f8","#404b07","#d9680f","#eca8bf","#26c30f","#bfca87","#93d6bf","#ffffff"]},{id:"msx",name:"MSX",group:"retro",colors:["#000000","#3eb849","#74d07d","#5955e0","#8076f1","#b95e51","#65dbef","#db6559","#ff897d","#ccc35e","#ded087","#3aa241","#b766b5","#cccccc","#ffffff"]},{id:"nes",name:"NES",group:"retro",colors:["#000000","#fcfcfc","#bcbcbc","#7c7c7c","#a4e4fc","#3cbcfc","#0078f8","#0000fc","#b8b8f8","#6888fc","#0058f8","#f8b8f8","#f878f8","#d800cc","#f8a4c0","#f85898","#e40058","#f0d0b0","#f87858","#f83800","#fce0a8","#fca044","#e45c10","#f8d878","#f8b800","#ac7c00","#d8f878","#b8f818","#00b800","#b8f8b8","#58d854","#00a800","#58f898","#00a844","#00fcfc","#00e8d8","#008888"]},{id:"sweetie",name:"Sweetie 16",group:"art",colors:["#1a1c2c","#5d275d","#b13e53","#ef7d57","#ffcd75","#a7f070","#38b764","#257179","#29366f","#3b5dc9","#41a6f6","#73eff7","#f4f4f4","#94b0c2","#566c86","#333c57"]},{id:"db16",name:"DawnBringer 16",group:"art",colors:["#140c1c","#442434","#30346d","#4e4a4e","#854c30","#346524","#d04648","#757161","#597dce","#d27d2c","#8595a1","#6daa2c","#d2aa99","#6dc2ca","#dad45e","#deeed6"]},{id:"endesga",name:"Endesga 32",group:"art",colors:["#be4a2f","#d77643","#ead4aa","#e4a672","#b86f50","#733e39","#3e2731","#a22633","#e43b44","#f77622","#feae34","#fee761","#63c74d","#3e8948","#265c42","#193c3e","#124e89","#0099db","#2ce8f5","#ffffff","#c0cbdc","#8b9bb4","#5a6988","#3a4466","#262b44","#181425","#ff0044","#68386c","#b55088","#f6757a","#e8b796","#c28569"]},{id:"nord",name:"Nord",group:"art",colors:["#2e3440","#3b4252","#434c5e","#4c566a","#d8dee9","#e5e9f0","#eceff4","#8fbcbb","#88c0d0","#81a1c1","#5e81ac","#bf616a","#d08770","#ebcb8b","#a3be8c","#b48ead"]},{id:"vapor",name:"Vaporwave",group:"art",colors:["#1a1033","#3d1f6b","#7b2cbf","#ff6ad5","#c774e8","#8795e8","#94d0ff","#f9f871"]},{id:"cyber",name:"Cyberpunk",group:"art",colors:["#0d0221","#261447","#6a0dad","#ff2a6d","#05d9e8","#d1f7ff","#f9f002"]},{id:"sunset",name:"Sunset",group:"art",colors:["#1b0a2a","#4b1d52","#932f6d","#e0486b","#ff8a5c","#ffc46b","#fff0b8"]},{id:"ocean",name:"Ocean",group:"art",colors:["#03111f","#0a2f4f","#125e7d","#1f9aa8","#63d1c6","#c8f3e3","#fbfff4"]},{id:"forest",name:"Forest",group:"art",colors:["#0d1a12","#1f3a25","#3d6b3a","#7da453","#c3cf7a","#f2e9b6"]},{id:"candy",name:"Candy",group:"art",colors:["#2b1a3d","#ff5d8f","#ff97b7","#ffd166","#8ce0c9","#6ecbf5","#fffaf0"]},{id:"pastel",name:"Pastel",group:"art",colors:["#3d405b","#f4a7b9","#f6d6ad","#fff3c7","#c6e5c1","#a7d8e8","#cdb4f0","#fffdf7"]},{id:"earth",name:"Earth",group:"art",colors:["#1c120c","#4a2c1a","#8a4b2a","#c97b3c","#e0b070","#8c9a5b","#f2e4c4"]},{id:"noir",name:"Noir",group:"art",colors:["#05060a","#1b1f2b","#3d4458","#7a8296","#c4c9d6","#f5f6fa"]},{id:"riso",name:"Riso inks",group:"print",colors:["#f2ede4","#ff48b0","#0078bf","#ffe800","#1a1a1a"]},{id:"cmyk",name:"CMYK",group:"print",colors:["#ffffff","#00aeef","#ec008c","#fff200","#231f20","#2e3192","#ed1c24","#00a651"]},{id:"popart",name:"Pop art",group:"print",colors:["#0b0b0b","#fffbe6","#ffd400","#ff2e63","#08d9d6","#3a47d5"]},{id:"newsprint",name:"Newsprint",group:"print",colors:["#1c1a17","#6f6a5f","#c9c1ae","#efe8d6"]},{id:"redblue",name:"Red & blue",group:"print",colors:["#f4efe6","#e63946","#1d3557","#111111"]},{id:"bricks",name:"Toy bricks",group:"print",colors:["#1b1b1b","#ffffff","#c91a09","#0055bf","#f2cd37","#237841","#fe8a18","#a0a5a9","#582a12","#e4cd9e","#fc97ac","#36aebf","#81007b","#bbe90b"]}],ART_PALETTE_GROUPS=[{id:"retro",label:"Old computers"},{id:"mono",label:"One color"},{id:"art",label:"Pixel art"},{id:"print",label:"Print"},{id:"auto",label:"From your picture"}];function paletteColors(art,auto){if(art.palette==="custom"&&art.paletteColors?.length>=2)return art.paletteColors;if(art.palette==="auto")return auto?.length>=2?auto:["#000000","#ffffff"];let own=ART_PALETTES.find(p=>p.id===art.palette);if(own)return own.colors;let hl=PALETTES.find(p=>`hl:${p.id}`===art.palette);return hl?hl.colors:ART_PALETTES[0].colors}__name(paletteColors,"paletteColors");function mapColors(art){if(art.mapColors?.length>=2)return art.mapColors;let p=PALETTES.find(x=>x.id===art.map);return p?p.colors:["#000000","#ffffff"]}__name(mapColors,"mapColors");var ANIMS=[{value:"none",label:"Still"},{value:"shimmer",label:"Shimmer"},{value:"wave",label:"Wave"},{value:"rain",label:"Rain"},{value:"pulse",label:"Pulse"},{value:"reveal",label:"Type on"},{value:"sweep",label:"Sweep"},{value:"breathe",label:"Breathe"}],ANIM_IDS=["none","shimmer","wave","rain","pulse","reveal","sweep","breathe"],DITHER_ALGOS=[{value:"bayer2",label:"Bayer 2\xD72"},{value:"bayer4",label:"Bayer 4\xD74"},{value:"bayer8",label:"Bayer 8\xD78"},{value:"bayer16",label:"Bayer 16\xD716"},{value:"cluster",label:"Clustered dot"},{value:"hlines",label:"Horizontal lines"},{value:"vlines",label:"Vertical lines"},{value:"dlines",label:"Diagonal lines"},{value:"cross",label:"Crosshatch"},{value:"radial",label:"Radial"},{value:"spiral",label:"Spiral"},{value:"checker",label:"Checker"},{value:"white",label:"White noise"},{value:"blue",label:"Blue noise"},{value:"fs",label:"Floyd\u2013Steinberg"},{value:"atkinson",label:"Atkinson"},{value:"jjn",label:"Jarvis\u2013Judice\u2013Ninke"},{value:"stucki",label:"Stucki"},{value:"burkes",label:"Burkes"},{value:"sierra",label:"Sierra"},{value:"sierralite",label:"Sierra Lite"},{value:"threshold",label:"No dither"}],DIFFUSION=["fs","atkinson","jjn","stucki","burkes","sierra","sierralite"],BG_MODES=[{value:"paper",label:"Paper"},{value:"picture",label:"Picture"},{value:"dim",label:"Picture, dimmed"},{value:"blur",label:"Picture, blurred"},{value:"clear",label:"Nothing"}],BLENDS=[{value:"normal",label:"Normal"},{value:"screen",label:"Screen"},{value:"lighter",label:"Lighter (add)"},{value:"dodge",label:"Color dodge"},{value:"overlay",label:"Overlay"}],COLOR_MODES=[{value:"source",label:"Picture"},{value:"mono",label:"One ink"},{value:"palette",label:"Palette"},{value:"map",label:"Gradient"}];function artDefaults(){return{style:"",preset:"",size:12,detail:.5,amount:1,angle:0,seed:0,p1:.5,p2:.5,p3:.5,p4:.5,p5:.5,p6:.5,p7:.5,p8:.5,p9:.5,p10:.5,p11:.5,p12:.5,p13:.5,bright:0,contrast:0,invert:!1,sat:1,colorMode:"source",ink:"#ffffff",ink2:"#ff3b6b",paper:"#000000",palette:"pico8",paletteColors:[],autoN:8,map:"ironbow",mapColors:[],bg:"paper",bgAmount:.3,lights:0,lightsSoft:.12,lightsFlip:!1,lift:0,rest:0,restSoft:0,blend:"normal",markOpacity:1,coverage:1,bgSoft:.86,markGlow:0,markSplit:0,chars:"standard",text:"",font:"mono",aspect:.55,match:.5,edges:0,scatter:0,cover:0,algo:"bayer4",spread:1,anim:"none",animSpeed:1,animAmount:.6,area:"all",areaX:.5,areaY:.5,areaAngle:0,areaSize:.45,areaSoft:.3,areaFlip:!1,areaCut:0,areaFog:0,areaFogColor:"#c9d4e6",areaFall:0,areaPara:0,areaLights:"",areaLightSize:.3,areaLightAmount:.8,areaLightColor:"#ffffff",areaPaint:"",areaPts:"",play:!0,freeze:1.3,fxThreshold:0,fxDiffuse:0,fxFragment:0,fxStreak:0,fxStreakLen:.4,fxStreakAngle:0,fxStreakColor:.5,fxBloom:0,fxBloomSize:.5,fxGlow:0,fxChroma:0,fxSplit:0,fxScan:0,fxScanSize:.3,fxCurve:0,fxMask:0,fxVignette:0,fxGrain:0,fxNoise:0,fxGlitch:0,fxJitter:0,fxPixel:0,fxDots:0,fxSharpen:0,fxBlur:0,fxPoster:0,fxFlicker:0,fxRoll:0,fxInterlace:0,fxDust:0,fxHalftone:0,fxFrame:0,fxTint:0,fxTintColor:"#ff8a3c",fxHue:0,fxSat:1,fxBright:0,fxContrast:0,fxInvert:!1,fxMirror:"none"}}__name(artDefaults,"artDefaults");var STYLE_KEYS=Object.keys(artDefaults()).filter(k=>!k.startsWith("fx")&&!k.startsWith("area")&&k!=="style"),AREA_KEYS=Object.keys(artDefaults()).filter(k=>k.startsWith("area")),AREAS=[{value:"all",label:"All over"},{value:"subject",label:"Subject",title:"Only on what is nearest: a person, a pet, a thing (found by AI)"},{value:"background",label:"Background",title:"Only behind the subject (found by AI)"},{value:"select",label:"Selection",title:"Only on what you click on the picture (found by AI)"},{value:"paint",label:"Brush",title:"Only where you paint on the picture"},{value:"side",label:"One side"},{value:"circle",label:"Circle"},{value:"band",label:"Band"}],areaOn=__name(art=>!!art&&(art.area!=="all"&&AREAS.some(a=>a.value===art.area)||art.lights>0||art.markGlow>0||art.markSplit>0||art.areaFog>0||art.areaFall>0),"areaOn"),needsDepth=__name(art=>!!art&&(art.area==="subject"||art.area==="background"||art.areaFog>0||art.areaFall>0||art.areaPara>0||auraFinds(art)),"needsDepth");function auraFinds(art){return!!art&&art.style==="aura"&&!(art.p3>.5)}__name(auraFinds,"auraFinds");var lightPts=__name(art=>art?.areaLights?art.areaLights.split(";").map(p=>p.split(",").map(Number)).filter(p=>p.length===2&&p.every(Number.isFinite)).slice(0,4):[],"lightPts");var areaByDepth=__name(art=>!!art&&(art.area==="subject"||art.area==="background"),"areaByDepth"),FX_KEYS=Object.keys(artDefaults()).filter(k=>k.startsWith("fx"));function fxOn(art){let d=artDefaults();return FX_KEYS.some(k=>!["fxBloomSize","fxScanSize","fxTintColor","fxStreakLen","fxStreakAngle","fxStreakColor"].includes(k)&&art[k]!==d[k])}__name(fxOn,"fxOn");function hydrateArt(raw){let d=artDefaults();if(!raw||typeof raw!="object")return d;for(let k of Object.keys(d)){let v=raw[k];Array.isArray(d[k])?Array.isArray(v)&&(d[k]=v.filter(x=>typeof x=="string"&&/^#[0-9a-f]{6}$/i.test(x)).slice(0,32)):typeof v==typeof d[k]&&(typeof v!="number"||Number.isFinite(v))&&(d[k]=typeof v=="string"?v.slice(0,k==="areaPaint"?8e4:600):v)}let fresh=artDefaults();for(let k of["ink","ink2","paper","fxTintColor","areaFogColor","areaLightColor"])/^#[0-9a-f]{6}$/i.test(d[k])||(d[k]=fresh[k]);return d}__name(hydrateArt,"hydrateArt");var CONTROLS={size:["Size",3,80,.5,"How big each letter, tile or dot is"],detail:["Detail",0,1,.01],amount:["Strength",0,1,.01,"From your picture as it was to the full style"],angle:["Angle",-90,90,1],seed:["Shuffle",0,50,1,"Another arrangement of the same style"],bright:["Brightness",-1,1,.01,"Lighter or darker before the style reads the picture"],contrast:["Contrast",-1,1,.01,"Flatter or punchier before the style reads the picture"],sat:["Color",0,2,.01,"From black and white to richer colors"],aspect:["Letter width",.35,1,.01,"Narrow like typed text, or square"],match:["Shape match",0,1,.01,"Pick each letter by how dark it is, or by how its shape fits the picture there"],edges:["Edge lines",0,1,.01,"Draw the outlines of things with strokes that follow them"],scatter:["Randomness",0,1,.01,"Mix up the letters a little"],cover:["Hide shadows",0,.9,.01,"Leave the darkest parts empty"],spread:["Dither strength",0,2,.01],bgAmount:["Picture behind",0,1,.01],markGlow:["Mark glow",0,1,.01,"A glow round the letters, dots or tiles only, not the picture behind"],markSplit:["Mark color fringe",0,1,.01,"The colors of the marks pulled a little apart"],markOpacity:["Mark opacity",0,1,.01,"How see-through the letters, dots or tiles are"],coverage:["Coverage",.05,1,.01,"How many of the cells get a mark: fewer leaves gaps, at random"],bgSoft:["Softness behind",0,1,.01],lift:["Brighten marks",0,1,.01,"Marks in the picture\u2019s colors, made brighter so they stand out over it"],autoN:["Colors",2,16,1,"How many colors are taken from your picture"],animSpeed:["Speed",.1,4,.05],animAmount:["Amount",0,1,.01]};var EDIT_VERSION=2,FORMATS=[{id:"original",label:"Original",hint:"The photo or video\u2019s own shape"},{id:"story",label:"Story",ratio:[9,16],hint:"Stories, Reels, TikTok, Shorts (9:16)"},{id:"post",label:"Post",ratio:[4,5],hint:"Instagram and Facebook posts (4:5)"},{id:"square",label:"Square",ratio:[1,1],hint:"Square posts (1:1)"},{id:"wide",label:"Wide",ratio:[16,9],hint:"YouTube, slides, desktop (16:9)"},{id:"classic",label:"Classic",ratio:[3,2],hint:"A classic photo print (3:2)"}],TEXTURE_CHOICES=[{value:"none",label:"None"},{value:"film",label:"Old film"},{value:"dusty",label:"Dust"},{value:"scratched",label:"Scratches"},{value:"paper",label:"Paper"},{value:"crumpled",label:"Crumpled"},{value:"canvas",label:"Canvas"},{value:"frost",label:"Frost"}];function editDefaults(){return{v:EDIT_VERSION,format:"original",frame:{fit:"cover",zoom:1,x:.5,y:.5,straighten:0,turn:0,flipX:!1,flipY:!1,fill:"#000000"},light:{exposure:0,contrast:0,highlights:0,shadows:0,whites:0,blacks:0},color:{warmth:0,tint:0,saturation:0,vibrance:0,hue:0},detail:{sharpen:0,blur:0},film:{camera:"rec709",stock:"",stockAmount:1,lut:"",lutAmount:1,lutLog:!1,grain:0,grainSize:1,grainRough:.4,grainColor:0,halation:0,halRadius:.5,halColor:"#ff4a1c",bloom:0,bloomRadius:.55,breath:0,weave:0,damage:0,overscan:0,compression:0,vignette:0},looks:{fade:0,chroma:0,texture:"none",textureAmount:.6,leak:0,leakColor:"#ff8a3c",leakAngle:20,leakSeed:0,crt:0,motion:0,motionAngle:0,map:"",mapColors:[],mapAmount:.6},video:{start:0,end:0,speed:1,volume:1,muted:!1},art:artDefaults()}}__name(editDefaults,"editDefaults");function hydrateEdit(raw){let d=editDefaults();if(!raw||typeof raw!="object")return d;for(let sec of Object.keys(d)){if(sec==="art"){d.art=hydrateArt(raw.art);continue}if(typeof d[sec]!="object"){typeof raw[sec]==typeof d[sec]&&(d[sec]=raw[sec]);continue}let r=raw[sec];if(!(!r||typeof r!="object"))for(let k of Object.keys(d[sec]))Array.isArray(d[sec][k])?Array.isArray(r[k])&&(d[sec][k]=r[k].filter(x=>typeof x=="string").slice(0,12)):typeof r[k]==typeof d[sec][k]&&(typeof r[k]!="number"||Number.isFinite(r[k]))&&(d[sec][k]=r[k])}if(!raw.film&&raw.looks&&typeof raw.looks=="object"){let o=raw.looks,num=__name(v=>typeof v=="number"&&Number.isFinite(v)?v:void 0,"num");d.film.grain=num(o.grain)??d.film.grain,d.film.grainSize=num(o.grainSize)??d.film.grainSize,d.film.halation=num(o.halation)??d.film.halation,d.film.bloom=num(o.glow)??d.film.bloom,d.film.vignette=num(o.vignette)??d.film.vignette}return FORMATS.some(f=>f.id===d.format)||(d.format="original"),d.v=EDIT_VERSION,d}__name(hydrateEdit,"hydrateEdit");function frameAspect(edit,srcW,srcH){let f=FORMATS.find(x=>x.id===edit.format);return f?.ratio?f.ratio[0]/f.ratio[1]:Math.round((edit.frame.turn||0)/90)%2!==0?srcH/srcW:srcW/srcH}__name(frameAspect,"frameAspect");function sizeFor(aspect,long){let w=aspect>=1?long:Math.round(long*aspect),h2=aspect>=1?Math.round(long/aspect):long;return w=Math.max(2,w-w%2),h2=Math.max(2,h2-h2%2),{width:w,height:h2}}__name(sizeFor,"sizeFor");function sizeForShort(aspect,short){return sizeFor(aspect,Math.round(aspect>=1?short*aspect:short/aspect))}__name(sizeForShort,"sizeForShort");function straightenScale(deg,aspect,picAspect){let a=Math.abs(deg*Math.PI/180),c=Math.cos(a),sn=Math.sin(a),Wi=picAspect>aspect?picAspect:aspect,Hi=picAspect>aspect?1:aspect/picAspect;return Math.max(1,(aspect*c+sn)/Wi,(aspect*sn+c)/Hi)}__name(straightenScale,"straightenScale");var BASE=(()=>{let s=defaultState();return s.shape.mode="linear",s.distort={...s.distort,warp:0,liquid:0,flow:0,blur:0,motionBlur:0},s.effects={...s.effects,grain:0,glow:0,vignette:0,soft:0,chroma:0,dither:0,stipple:0,crt:0},s.anim={...s.anim,evolve:0,drift:0,cycle:0,rotate:0,meshMotion:0,hueCycle:0,sway:0},s.elements=[],s.shapes=[],s.patterns=[],s.tracks=[],s})();function renderState(edit,{width,height,picAspect,seconds=8,still=!1}){let s=structuredClone(BASE),fr=edit.frame,lk=edit.looks;s.output=still?"still":"motion",s.canvas={preset:"custom",width,height};let fill=edit.film.overscan>0?"#0b0907":fr.fill;s.gradient.stops=[{pos:0,color:fill,x:.5,y:.5},{pos:1,color:fill,x:.5,y:.5}];let aspect=width/height,fm=edit.film,cover=fr.fit!=="contain"&&!(fm.overscan>0),grow=cover&&fr.straighten?straightenScale(fr.straighten,aspect,picAspect):1;return s.image={...s.image,on:!0,asset:"",name:"",fit:cover?"cover":"contain",x:fr.x,y:fr.y,scale:Math.max(.1,fr.zoom)*grow,rotation:fr.straighten||0,opacity:1,blend:"normal",place:"behind",distort:!1,colorize:0,fill:!1,tint:"#ffffff",recolorFrom:["",""]},s.distort.blur=edit.detail.blur,s.distort.motionBlur=lk.motion,s.distort.motionAngle=lk.motionAngle,Object.assign(s.effects,{grain:0,glow:0,vignette:fm.vignette,vignetteSoft:.65,vignetteShape:"round",chroma:lk.chroma,crt:lk.crt,crtMask:"grille",crtSize:5,crtScan:.4,crtGlow:.5,crtFringe:.25}),s.texture={...s.texture,type:lk.texture,amount:lk.textureAmount,marks:lk.texture==="dusty"||lk.texture==="paper"?"both":"light",flicker:lk.texture==="film"&&!still?12:0},s.anim.duration=Math.max(.5,seconds),s}__name(renderState,"renderState");function developSize(edit,srcW,srcH,long){let t=Develop.sourceSize({width:srcW,height:srcH},edit.frame.turn||0),k=Math.min(1,long/Math.max(t.w,t.h));return{width:Math.max(2,Math.round(t.w*k)),height:Math.max(2,Math.round(t.h*k))}}__name(developSize,"developSize");var lutKey=__name(s=>JSON.stringify([s.gradient.stops,s.shape.curveX,s.shape.curveY,s.shape.tone]),"lutKey");function drawEdit(renderer,develop2,source,edit,{width,height,time=0,seconds=8,still=!1,fresh=!1}){develop2.setSource(source,{force:fresh});let sw=source.videoWidth||source.naturalWidth||source.width||1,sh=source.videoHeight||source.naturalHeight||source.height||1,long=Math.min(4096,Math.max(width,height)*Math.max(1,edit.frame.zoom)*1.15),ds=developSize(edit,sw,sh,long),phase=still?0:(time/Math.max(.5,seconds)%1+1)%1,pa=ds.width/ds.height,fa=width/height,shownH=((edit.frame.fit!=="contain"&&!(edit.film.overscan>0)?pa>fa:pa<fa)?height:width/pa)*Math.max(.1,edit.frame.zoom),px=ds.height/Math.max(1,shownH),pic=develop2.render(edit,ds.width,ds.height,{phase,time,still,px,lut:cachedLut(edit.film.lut)});renderer.setSprite(0,pic);let st=renderState(edit,{width,height,picAspect:ds.width/ds.height,seconds,still}),key=lutKey(st);if(renderer.lutKey!==key){renderer.lutKey=key;let{grad,curves}=bakeLuts(st);renderer.setGradient(grad),renderer.setCurves(curves)}return renderer.render(st,still?.12:phase,{width,height}),st}__name(drawEdit,"drawEdit");var VS2=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,COMMON=`#version 300 es
precision highp float;
precision highp int;
out vec4 o;
uniform sampler2D u_src;   // the finished frame, mipmapped, row 0 at the top
uniform vec2 u_res;        // the output's size in pixels
uniform float u_px;        // output pixels per unit (the short side / 1080)
uniform float u_size;      // the style's element size, in output pixels
uniform vec4 u_p;          // the style's own settings, 1 to 4
uniform vec4 u_r;          // and 5 to 8
uniform vec4 u_q;          // detail, amount, angle (radians), seed
uniform vec4 u_tone;       // brightness, contrast, invert, saturation (before the style reads the picture)
uniform vec2 u_lv;         // the picture's darkest and lightest tones, stretched to black and white first (0, 1: as it is)
uniform vec3 u_ink;
uniform vec3 u_ink2;
uniform vec3 u_paper;
uniform int u_cmode;       // colors: 0 the picture's own, 1 one ink, 2 a palette, 3 a gradient map
uniform sampler2D u_pal;   // the palette, 64 x 1
uniform int u_palN;
uniform sampler2D u_map;   // the gradient map, 256 x 1
uniform vec4 u_time;       // seconds, animation, speed, amount
uniform float u_loop;      // the loop's length in seconds: every motion then closes on itself (0: time just runs on)
uniform vec4 u_mark;       // marks over what is behind: blend (0 normal, 1 screen, 2 lighter, 3 color dodge, 4 overlay), opacity, coverage, backdrop softness
uniform float u_lift;      // marks in the picture's own colors made brighter (0..1)
uniform vec2 u_bg;         // what lies behind: 0 paper, 1 the picture dimmed, 2 the picture blurred, 3 nothing; amount
uniform int u_kind;
#define PI 3.14159265359
#define TAU 6.28318530718
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 71.7)); }
float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return s;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// Motion that loops. In a loop every motion makes a whole number of turns, so the last frame
// leads into the first: a rate (turns a second) is rounded to turns per loop, at least one.
// Outside a loop (u_loop 0) these are just time * rate.
float lrate(float r) {
  if (u_loop <= 0.0 || r == 0.0) return r;
  return sign(r) * max(floor(abs(r) * u_loop + 0.5), 1.0) / u_loop;
}
float lturns(float r) { return u_time.x * lrate(r); }             // turns so far: for fract()
float lang(float w) { return TAU * u_time.x * lrate(w / TAU); }    // radians so far (w: radians a second): for sin()
// A counter that ticks r times a second and starts again with the loop: for hash(\u2026tick).
float lticks(float r) {
  if (u_loop <= 0.0) return floor(u_time.x * r);
  float n = max(floor(abs(r) * u_loop + 0.5), 1.0);
  return mod(floor(u_time.x * n / u_loop), n);
}
// vnoise(vec2(x, time * r)) with its time axis closed into a ring.
float lnoise(float x, float r) {
  if (u_loop <= 0.0) return vnoise(vec2(x, u_time.x * r));
  float n = max(floor(abs(r) * u_loop + 0.5), 1.0);
  vec2 p = vec2(x, u_time.x * n / u_loop);
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float y0 = mod(i.y, n), y1 = mod(i.y + 1.0, n);
  return mix(mix(hash(vec2(i.x, y0)), hash(vec2(i.x + 1.0, y0)), f.x), mix(hash(vec2(i.x, y1)), hash(vec2(i.x + 1.0, y1)), f.x), f.y);
}
vec3 tone(vec3 c) {
  c = clamp((c - u_lv.x) / max(u_lv.y - u_lv.x, 0.05), 0.0, 1.0);
  float k = u_tone.y >= 0.0 ? 1.0 + u_tone.y * 2.0 : 1.0 + u_tone.y * 0.85;
  c = clamp((c - 0.5) * k + 0.5 + u_tone.x * 0.5, 0.0, 1.0);
  c = mix(vec3(luma(c)), c, u_tone.w);
  if (u_tone.z > 0.5) c = 1.0 - c;
  return clamp(c, 0.0, 1.0);
}
vec2 P0() { return vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y); }
vec3 raw(vec2 P) { return texture(u_src, P / u_res).rgb; }
vec3 rawLod(vec2 P, float lod) { return textureLod(u_src, P / u_res, lod).rgb; }
vec3 src(vec2 P) { return tone(texture(u_src, P / u_res).rgb); }
vec3 srcLod(vec2 P, float lod) { return tone(textureLod(u_src, P / u_res, lod).rgb); }
/** The mipmap level that averages about n pixels. */
float lodOf(float n) { return max(0.0, log2(max(n, 1.0))); }
vec3 nearestPal(vec3 c) {
  float best = 1e9;
  vec3 r = c;
  for (int i = 0; i < 64; i++) {
    if (i >= u_palN) break;
    vec3 pc = texelFetch(u_pal, ivec2(i, 0), 0).rgb;
    vec3 d = c - pc;
    float dist = dot(d * d, vec3(0.30, 0.59, 0.11)) + 0.35 * pow(luma(c) - luma(pc), 2.0);
    if (dist < best) { best = dist; r = pc; }
  }
  return r;
}
/** The two palette colors nearest to c (for dithering between them): a nearest, b second. */
void nearestTwo(vec3 c, out vec3 a, out vec3 b, out float t) {
  float d1 = 1e9, d2 = 1e9;
  a = c; b = c;
  for (int i = 0; i < 64; i++) {
    if (i >= u_palN) break;
    vec3 pc = texelFetch(u_pal, ivec2(i, 0), 0).rgb;
    vec3 d = c - pc;
    float dist = dot(d * d, vec3(0.30, 0.59, 0.11)) + 0.35 * pow(luma(c) - luma(pc), 2.0);
    if (dist < d1) { d2 = d1; b = a; d1 = dist; a = pc; }
    else if (dist < d2) { d2 = dist; b = pc; }
  }
  float s1 = sqrt(d1), s2 = sqrt(d2);
  t = s1 / max(s1 + s2, 1e-5);
}
/** The color a mark is drawn in: the picture's own there, the ink, the palette's nearest, or the map's. */
vec3 inkOf(vec3 c, float v) {
  if (u_cmode == 1) return u_ink;
  if (u_cmode == 2) return nearestPal(c);
  if (u_cmode == 3) return texture(u_map, vec2(clamp(v, 0.002, 0.998), 0.5)).rgb;
  return mix(c, c / max(max(c.r, max(c.g, c.b)), 0.2), clamp(u_lift, 0.0, 1.0));
}
/** What lies behind the marks. */
vec4 backdrop(vec2 P) {
  int m = int(u_bg.x + 0.5);
  if (m == 1) return vec4(raw(P) * u_bg.y, 1.0);
  if (m == 2) return vec4(rawLod(P, 1.0 + 7.0 * u_mark.w) * u_bg.y, 1.0);
  if (m == 3) return vec4(u_paper, 0.0);
  return vec4(u_paper, 1.0);
}
/** Marks (coverage a, color ink) over the backdrop. */
vec2 g_id;
vec4 over(vec4 bg, vec3 ink, float a) {
  a = clamp(a, 0.0, 1.0) * u_mark.y;
  // Coverage: some of the cells left empty, at random (g_id is the cell).
  if (u_mark.z < 0.999) a *= step(hash(g_id * 1.37 + u_q.w * 3.7 + 11.0), u_mark.z);
  int bm = int(u_mark.x + 0.5);
  vec3 c = ink;
  // The mark laid on like light: it only ever makes what is behind lighter.
  if (bm == 1) c = 1.0 - (1.0 - bg.rgb) * (1.0 - ink);
  else if (bm == 2) c = bg.rgb + ink;
  else if (bm == 3) c = min(bg.rgb / max(1.0 - ink * 0.92, vec3(0.06)), vec3(1.6));
  else if (bm == 4) c = mix(2.0 * bg.rgb * ink, 1.0 - 2.0 * (1.0 - bg.rgb) * (1.0 - ink), step(0.5, bg.rgb));
  return vec4(mix(bg.rgb, c, a), max(bg.a, a));
}
/**
 * Animation: how a cell's light (v) changes over time. cell and grid are in cells.
 * 1 shimmer, 2 wave, 3 rain, 4 pulse, 5 reveal, 6 sweep, 7 breathe.
 */
float animV(vec2 cell, vec2 grid, float v) {
  int a = int(u_time.y + 0.5);
  if (a == 0) return v;
  float sp = u_time.z;
  float k = u_time.w;
  if (a == 1) {
    float tick = lticks(8.0 * sp);
    float r = hash(cell + tick * 13.7 + 5.0);
    return clamp(v + (r - 0.5) * 0.7 * k * step(hash(cell * 1.7 + tick), 0.35 + 0.5 * k), 0.0, 1.0);
  }
  if (a == 2) return clamp(v + 0.3 * k * sin(cell.x * 0.35 + cell.y * 0.22 - lang(3.0 * sp)), 0.0, 1.0);
  if (a == 3) {
    float h = hash(vec2(cell.x, 3.0));
    float spd = 0.25 + 0.6 * h;
    float trail = grid.y * (0.25 + 0.5 * hash(vec2(cell.x, 9.0)));
    float head = fract(h * 7.0 + lturns(spd * 0.35 * sp)) * (grid.y + trail);
    float d = head - cell.y;
    float b = d < 0.0 ? 0.0 : exp(-d / max(trail * 0.4, 1.0));
    float lead = smoothstep(1.5, 0.0, abs(d));
    return clamp(mix(v, v * (0.12 + 1.5 * b) + 0.9 * lead, k), 0.0, 1.0);
  }
  if (a == 4) return clamp(v * (1.0 + 0.5 * k * sin(lang(4.0 * sp) - length(cell - grid * 0.5) * 0.3)), 0.0, 1.0);
  if (a == 5) {
    float prog = fract(lturns(0.18 * sp)) * 1.25;
    float idx = (cell.y * grid.x + cell.x) / max(grid.x * grid.y, 1.0);
    return v * smoothstep(0.0, 0.02, prog - idx);
  }
  if (a == 6) {
    float y = fract(lturns(0.2 * sp)) * (grid.y + 12.0) - 6.0;
    return clamp(v + k * 0.8 * exp(-pow((cell.y - y) / 3.0, 2.0)), 0.0, 1.0);
  }
  return clamp(v * (1.0 + 0.25 * k * sin(lang(2.0 * sp))), 0.0, 1.0);
}
`,GRID=`
uniform vec2 u_grid;       // cells across and down
uniform vec2 u_cell;       // a cell's size in pixels
uniform vec2 u_off;        // the page's top-left corner, in pixels
uniform sampler2D u_desc;  // per glyph: six parts of its shape, then its density
uniform int u_n;           // glyphs in the ramp
uniform vec4 u_g;          // match, edges, scatter, cover
uniform int u_edgeBase;    // the first of the four edge strokes (upright, rising, level, falling), or -1
uniform sampler2D u_text;  // your own words, a glyph per letter
uniform int u_textN;
void main() {
  vec2 cell = vec2(floor(gl_FragCoord.x), u_grid.y - 1.0 - floor(gl_FragCoord.y));
  vec2 org = cell * u_cell - u_off;
  float lod = lodOf(min(u_cell.x * 0.5, u_cell.y / 3.0));
  float t[6];
  float m = 0.0;
  for (int j = 0; j < 3; j++) for (int i = 0; i < 2; i++) {
    vec2 P = org + vec2((float(i) + 0.5) * 0.5, (float(j) + 0.5) / 3.0) * u_cell;
    float l = luma(srcLod(clamp(P, vec2(0.5), u_res - 0.5), lod));
    t[j * 2 + i] = l;
    m += l;
  }
  m /= 6.0;
  float m2 = animV(cell, u_grid, m);
  float tick = int(u_time.y + 0.5) == 1 || int(u_time.y + 0.5) == 3 ? lticks(8.0 * u_time.z) : 0.0;
  float rnd = hash(cell + u_q.w * 7.31 + tick * 3.1);
  float mm = clamp(m2 + (rnd - 0.5) * u_g.z, 0.0, 1.0);
  float shift = mm - m;
  float alpha = u_g.w > 0.0 ? smoothstep(u_g.w - 0.03, u_g.w + 0.03, m2) : 1.0;
  int best = 0;
  float flag = 0.0;
  if (u_textN > 0) {
    int idx = int(mod(cell.y * u_grid.x + cell.x, float(u_textN)));
    best = int(texelFetch(u_text, ivec2(idx, 0), 0).r * 255.0 + 0.5);
  } else {
    float bc = 1e9;
    float match = u_g.x;
    vec3 cc = srcLod(clamp(org + u_cell * 0.5, vec2(0.5), u_res - 0.5), lodOf(max(u_cell.x, u_cell.y)));
    for (int g = 0; g < 160; g++) {
      if (g >= u_n) break;
      if (match < 0.0) {
        // Glyphs with colors of their own (emoji): the one whose color is nearest the cell's.
        vec3 d = texelFetch(u_desc, ivec2(g, 2), 0).rgb - cc;
        float cd = dot(d * d, vec3(0.30, 0.59, 0.11));
        if (cd < bc) { bc = cd; best = g; }
        continue;
      }
      vec4 a = texelFetch(u_desc, ivec2(g, 0), 0);
      vec4 b = texelFetch(u_desc, ivec2(g, 1), 0);
      float dd = b.z - mm;
      float cost = (1.0 - match) * dd * dd * 6.0;
      float e0 = a.x - (t[0] + shift), e1 = a.y - (t[1] + shift), e2 = a.z - (t[2] + shift);
      float e3 = a.w - (t[3] + shift), e4 = b.x - (t[4] + shift), e5 = b.y - (t[5] + shift);
      cost += match * (e0 * e0 + e1 * e1 + e2 * e2 + e3 * e3 + e4 * e4 + e5 * e5);
      if (cost < bc) { bc = cost; best = g; }
    }
    // Edges: where the light changes sharply across the cell, a stroke that runs along the edge.
    if (u_g.y > 0.0 && u_edgeBase >= 0) {
      vec2 c = org + u_cell * 0.5;
      float l2 = lodOf(min(u_cell.x, u_cell.y) * 0.7);
      vec2 d = u_cell * 0.9;
      float tl = luma(srcLod(c + vec2(-d.x, -d.y), l2)), tc = luma(srcLod(c + vec2(0.0, -d.y), l2)), tr = luma(srcLod(c + vec2(d.x, -d.y), l2));
      float ml = luma(srcLod(c + vec2(-d.x, 0.0), l2)), mr = luma(srcLod(c + vec2(d.x, 0.0), l2));
      float bl = luma(srcLod(c + vec2(-d.x, d.y), l2)), bcn = luma(srcLod(c + vec2(0.0, d.y), l2)), br = luma(srcLod(c + vec2(d.x, d.y), l2));
      float gx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
      float gy = (bl + 2.0 * bcn + br) - (tl + 2.0 * tc + tr);
      float mag = length(vec2(gx, gy));
      if (mag > mix(1.1, 0.16, u_g.y)) {
        // The edge runs across the gradient. Screen y is down, so a rising edge reads as "/".
        float ang = atan(-gx, gy);
        float k = mod(floor(ang / (PI / 4.0) + 0.5), 4.0);
        // k: 0 level, 1 falling, 2 upright, 3 rising; the strokes are stored upright, rising, level, falling.
        best = u_edgeBase + (k < 0.5 ? 2 : k < 1.5 ? 3 : k < 2.5 ? 0 : 1);
        flag = 1.0;
        alpha = 1.0;
      }
    }
  }
  o = vec4(float(best) / 255.0, m2, flag, alpha);
}`,GLYPH=`
uniform sampler2D u_gridTex;
uniform sampler2D u_atlas;
uniform vec2 u_grid;
uniform vec2 u_cell;
uniform vec2 u_off;
uniform vec3 u_atlasInfo;  // glyphs per row, rows, 1 when the glyphs carry their own colors (emoji)
uniform int u_textN;
void main() {
  vec2 P = P0();
  vec2 gp = (P + u_off) / u_cell;
  vec2 cell = floor(gp);
  vec2 f = gp - cell;
  vec4 D = texelFetch(u_gridTex, ivec2(int(cell.x), int(u_grid.y - 1.0 - cell.y)), 0);
  int gi = int(D.r * 255.0 + 0.5);
  float v = D.g;
  vec2 ctr = (cell + 0.5) * u_cell - u_off;
  vec3 cc = srcLod(clamp(ctr, vec2(0.5), u_res - 0.5), lodOf(max(u_cell.x, u_cell.y)));
  // The glyph, scaled about the middle of its cell (u_p.x); your own words grow with the light.
  float sc = max(u_p.x, 0.05) * (u_textN > 0 ? mix(1.0, 0.35 + 0.9 * v, clamp(u_q.x, 0.0, 1.0)) : 1.0);
  vec2 g = (f - 0.5) / sc + 0.5;
  float inside = step(0.0, g.x) * step(g.x, 1.0) * step(0.0, g.y) * step(g.y, 1.0);
  float cols = u_atlasInfo.x, rows = u_atlasInfo.y;
  vec2 tile = vec2(mod(float(gi), cols), floor(float(gi) / cols));
  // (Read with the slope of the unbroken grid position: at a cell's edge the tile jumps, and a plain
  // read takes that jump for a huge slope and reads the smallest copy of the whole sheet there, a
  // faint line round every cell.)
  vec2 gdx = dFdx(gp) / sc / vec2(cols, rows), gdy = dFdy(gp) / sc / vec2(cols, rows);
  vec4 A = textureGrad(u_atlas, (tile + clamp(g, 0.02, 0.98)) / vec2(cols, rows), gdx, gdy);
  float a = A.a * inside * D.a;
  if (u_textN > 0) a *= mix(1.0, smoothstep(0.02, 0.9, v), clamp(u_q.x, 0.0, 1.0));
  g_id = cell;
  vec3 ink = inkOf(cc, v);
  // The picture's own colors, lifted so dark cells still read (u_p.y); one ink, shaded by the light (u_p.w).
  if (u_cmode == 0 || u_cmode == 2) ink = mix(ink, ink / max(max(ink.r, max(ink.g, ink.b)), 0.2), clamp(u_p.y, 0.0, 1.0));
  if (u_cmode == 1 || u_cmode == 3) ink *= mix(1.0, 0.25 + 1.1 * v, clamp(u_p.w, 0.0, 1.0));
  if (u_atlasInfo.z > 0.5) ink = A.a > 0.0 ? A.rgb / A.a : ink;
  vec4 bg = backdrop(P);
  // A tile under each glyph (u_p.z): a key cap in the cell's color, its letter in the ink.
  if (u_p.z > 0.0) {
    vec2 q = abs(f - 0.5) * u_cell;
    vec2 half_ = u_cell * 0.5 - max(1.0, 0.07 * min(u_cell.x, u_cell.y));
    float rad = 0.18 * min(u_cell.x, u_cell.y);
    float sd = length(max(q - half_ + rad, 0.0)) - rad;
    float key = smoothstep(0.75, -0.75, sd) * D.a;
    vec3 cap = (u_cmode == 1 ? u_ink2 : cc) * (0.72 + 0.4 * (0.5 - f.y)) * mix(1.0, 0.55 + 0.6 * v, 0.6);
    bg = vec4(mix(bg.rgb, cap, key * clamp(u_p.z, 0.0, 1.0)), max(bg.a, key * clamp(u_p.z, 0.0, 1.0)));
    if (u_cmode != 1) ink = mix(ink, luma(cap) > 0.45 ? vec3(0.05) : vec3(0.97), clamp(u_p.z, 0.0, 1.0));
  }
  o = over(bg, ink, a);
  o = vec4(mix(raw(P), o.rgb, u_q.y), mix(1.0, o.a, u_q.y));
}`,COPY=`
void main() {
  o = vec4(raw(P0()), 1.0);
}`,AREA=`
uniform sampler2D u_m;
uniform vec4 u_area;
uniform vec4 u_area2;
uniform sampler2D u_depth;  // how near each part is (Subject, Background): larger is nearer
uniform vec4 u_area3;       // the cut, its softness, the depth map's width and height
uniform float u_rest;       // the picture where the style doesn't show, this much darker
uniform float u_restSoft;   // and this much out of focus (0 sharp, 1 a deep blur)
uniform sampler2D u_depth2; // how near each part is, for fog and falloff (larger is nearer)
uniform vec4 u_dfx;         // fog, falloff, 1 when there is a depth map, _
uniform vec3 u_fogc;
uniform vec2 u_mk;          // glow on the marks alone, their colors pulled apart
/** What lies behind the marks, read soft: the paper, or the picture as it is dimmed behind them. */
vec3 baseAt(vec2 P, float lod) {
  int bm = int(u_bg.x + 0.5);
  return bm == 1 || bm == 2 ? rawLod(P, lod) * u_bg.y : u_paper;
}
uniform vec4 u_area4;       // only on the lights: threshold (0: everywhere), soft edge, flipped (shadows), how smooth (lod)
float nearAt(vec2 uv) { return smoothstep(u_area3.x - u_area3.y, u_area3.x + u_area3.y, texture(u_depth, uv).r); }
void main() {
  vec2 P = P0();
  float U = min(u_res.x, u_res.y);
  vec3 c0 = u_restSoft > 0.0 ? mix(raw(P), rawLod(P, 1.5 + 6.5 * u_restSoft), smoothstep(0.0, 0.25, u_restSoft)) : raw(P);
  float m = 1.0;
  float picked = 0.0;
  if (u_area.x > 3.5) {
    // Subject (4), Background (5) or a selection (6): the mask, read around this pixel and weighted
    // by how alike the picture's colors are, so the edge follows the picture's own edges (the mask
    // is smaller and softer than the picture).
    vec2 uv = P / u_res;
    vec2 tx = 1.0 / max(u_area3.zw, vec2(1.0));
    float sum = 0.0, ws = 0.0;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
      vec2 o2 = vec2(float(i), float(j)) * tx * 0.9;
      vec3 c = texture(u_src, uv + o2).rgb - c0;
      float w = exp(-dot(c, c) * 30.0 - float(i * i + j * j) * 0.22);
      sum += nearAt(uv + o2) * w;
      ws += w;
    }
    m = sum / max(ws, 1e-4);
    picked = m;
    // Background, and a selection flipped (u_area2.z): the other side of the mask.
    if (u_area.x > 4.5 && u_area.x < 5.5) m = 1.0 - m;
    if (u_area.x > 5.5 && u_area2.z > 0.5) m = 1.0 - m;
  } else if (u_area.x > 0.5) {
    vec2 q = (P - vec2(u_area.y, u_area.z) * u_res) / U;
    vec2 dir = vec2(cos(u_area.w), sin(u_area.w));
    float soft = 0.004 + u_area2.y * 0.6;
    if (u_area.x < 1.5) m = smoothstep(-soft * 0.5, soft * 0.5, dot(q, dir));
    else if (u_area.x < 2.5) {
      float R = 0.03 + u_area2.x * 1.1;
      m = 1.0 - smoothstep(R - soft * 0.5, R + soft * 0.5, length(q));
    } else {
      float hw = 0.01 + u_area2.x * 0.7;
      m = 1.0 - smoothstep(hw - soft * 0.5, hw + soft * 0.5, abs(dot(q, vec2(-dir.y, dir.x))));
    }
    if (u_area2.z > 0.5) m = 1.0 - m;
  }
  // Falloff: the style fades with distance.
  if (u_dfx.z > 0.5 && u_dfx.y > 0.0) m *= mix(1.0, smoothstep(0.05, 0.85, texture(u_depth2, P / u_res).r), u_dfx.y);
  // Only on the lights (or the shadows): where the picture, read a little soft so marks aren't cut
  // through, is lighter than the threshold.
  if (u_area4.x > 0.0) {
    vec3 lc = rawLod(P, u_area4.w);
    float l = 0.5 * luma(lc) + 0.5 * max(lc.r, max(lc.g, lc.b));
    float lm = smoothstep(u_area4.x - u_area4.y, u_area4.x + u_area4.y, l);
    m *= u_area4.z > 0.5 ? 1.0 - lm : lm;
  }
  vec2 uvm = gl_FragCoord.xy / u_res;
  vec4 st = texture(u_m, uvm);
  // The marks' colors pulled apart sideways.
  if (u_mk.y > 0.0) {
    vec2 sd = vec2(u_mk.y * 0.005, 0.0);
    st.r = texture(u_m, uvm + sd).r;
    st.b = texture(u_m, uvm - sd).b;
  }
  // A glow round the marks alone: what they add over what is behind them, read soft, laid back on.
  if (u_mk.x > 0.0) {
    vec3 g = max(textureLod(u_m, uvm, 2.5).rgb - baseAt(P, 2.5), 0.0) * 0.5
      + max(textureLod(u_m, uvm, 4.0).rgb - baseAt(P, 4.0), 0.0) * 0.32
      + max(textureLod(u_m, uvm, 5.5).rgb - baseAt(P, 5.5), 0.0) * 0.18;
    st.rgb += g * u_mk.x * 2.2;
  }
  o = mix(vec4(c0 * (1.0 - u_rest), 1.0), st, m);
  // Fog: what is far fades into a color.
  if (u_dfx.z > 0.5 && u_dfx.x > 0.0) o.rgb = mix(o.rgb, u_fogc, clamp(u_dfx.x * 1.2 * pow(1.0 - texture(u_depth2, P / u_res).r, 1.4), 0.0, 1.0));
  // While selecting (u_area2.w): what is picked, tinted, with a light line round it.
  if (u_area2.w > 0.5) {
    float edge = 1.0 - smoothstep(0.0, 0.5, abs(picked - 0.5) * 2.0 + 0.02);
    o.rgb = mix(o.rgb, vec3(0.62, 0.42, 1.0), 0.38 * picked);
    o.rgb = mix(o.rgb, vec3(1.0), edge * 0.9);
    o.a = 1.0;
  }
}`,PRE=`#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D u_src0;
uniform vec2 u_res;
uniform vec4 u_streak;
uniform vec4 u_lights[4];  // lights placed on the picture: x, y (0..1, from the top left), 1 when on, _
uniform vec2 u_lite;       // their size, their brightness
uniform vec3 u_litec;
uniform sampler2D u_depth2;
uniform vec4 u_para;       // parallax: amount, the sway across (radians), 1 when there is a depth map, the sway down (radians)
uniform vec2 u_from;       // how light a part must be to send out a streak: from, to (in the picture's own range)
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 lights(vec2 uv, float lod) {
  vec3 s = textureLod(u_src0, clamp(uv, vec2(0.001), vec2(0.999)), lod).rgb;
  return s * smoothstep(u_from.x, u_from.y, 0.5 * luma(s) + 0.5 * max(s.r, max(s.g, s.b)));
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float U = min(u_res.x, u_res.y);
  // Parallax: near things sway more than far ones, as if the picture had depth.
  if (u_para.x > 0.0 && u_para.z > 0.5) {
    float dn = texture(u_depth2, uv).r - 0.45;
    uv += dn * u_para.x * 0.035 * vec2(sin(u_para.y), 0.6 * cos(u_para.w));
  }
  vec3 c = texture(u_src0, clamp(uv, vec2(0.001), vec2(0.999))).rgb;
  vec2 px = uv * u_res;
  if (u_streak.x > 0.0) {
    vec2 dir = vec2(cos(u_streak.z), sin(u_streak.z));
    float len = (0.03 + 0.45 * u_streak.y) * U;
    vec2 perp = vec2(-dir.y, dir.x) * (0.004 * U) * u_streak.w;
    float lod = 1.0 + 2.0 * u_streak.y;
    vec3 acc = vec3(0.0);
    float ws = 0.0;
    float jit = hash(gl_FragCoord.xy);
    for (int i = 0; i < 28; i++) {
      float f = (float(i) + jit) / 28.0;
      // The light that reaches here left from behind (against the direction), fading as it goes.
      vec2 q = (px - dir * len * f) / u_res;
      float w = pow(1.0 - f, 1.6);
      vec3 l = vec3(lights(q + perp / u_res, lod).r, lights(q, lod).g, lights(q - perp / u_res, lod).b);
      acc += l * w;
      ws += w;
    }
    acc /= ws;
    // Laid over like light: mostly where it is darker than the streak (so what is light already stays as it is).
    vec3 sk = clamp(acc * (1.0 + 1.5 * u_streak.x) * u_streak.x * 1.7, 0.0, 1.0);
    c = mix(max(c, sk), 1.0 - (1.0 - c) * (1.0 - sk), 0.3);
  }
  // Lights placed on the picture: each lifts what is round it, and adds a little of its own color.
  for (int i = 0; i < 4; i++) {
    if (u_lights[i].z < 0.5) continue;
    float d = length(px - u_lights[i].xy * u_res) / U;
    float r = 0.04 + u_lite.x * 0.7;
    float f = exp(-d * d / (r * r * 0.5));
    c += u_litec * f * u_lite.y * (0.22 + c * 1.5);
  }
  o = vec4(c, 1.0);
}`,POST=`#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D u_a;
uniform vec2 u_res;
uniform float u_px;
uniform float u_t;
uniform float u_loop;      // the loop's length in seconds (0: time just runs on)
uniform vec4 u_fx[9];
uniform vec4 u_fx2;        // threshold, diffuse, fragment, _
// [0] bloom, bloom size, chroma, rgb split   [1] scan lines, scan size, curve, mask
// [2] vignette, grain, noise, glitch         [3] jitter, pixelate, dot grid, sharpen
// [4] blur, posterize, flicker, roll         [5] interlace, dust, tint amount, hue
// [6] saturation, brightness, contrast, invert   [7] tint r g b, mirror   [8] glow, halftone, frame, _
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec4 pick(vec2 uv, float lod) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0, 0.0, 0.0, 1.0);
  return textureLod(u_a, uv, lod);
}
vec3 hueTurn(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  float ca = cos(a), sa = sin(a);
  return c * ca + cross(k, c) * sa + k * dot(k, c) * (1.0 - ca);
}
float lrate(float r) {
  if (u_loop <= 0.0 || r == 0.0) return r;
  return sign(r) * max(floor(abs(r) * u_loop + 0.5), 1.0) / u_loop;
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float t = u_t;
  // Mirror.
  int mir = int(u_fx[7].w + 0.5);
  if (mir == 1 || mir == 3) uv.x = uv.x > 0.5 ? 1.0 - uv.x : uv.x;
  if (mir == 2 || mir == 3) uv.y = uv.y < 0.5 ? 1.0 - uv.y : uv.y;
  // A curved picture tube.
  float curve = u_fx[1].z;
  float edge = 1.0;
  // Below 0 it bulges out instead, like a fisheye (and stays inside the picture).
  if (curve != 0.0) {
    vec2 c = uv * 2.0 - 1.0;
    c *= 1.0 + curve * 0.22 * dot(c.yx * c.yx, vec2(1.0)) * vec2(1.0, 1.0);
    c /= 1.0 + max(curve, 0.0) * 0.1;
    uv = c * 0.5 + 0.5;
    vec2 e = smoothstep(vec2(0.0), vec2(0.012), uv) * smoothstep(vec2(0.0), vec2(0.012), 1.0 - uv);
    edge = e.x * e.y;
  }
  // The picture rolling, jittering and tearing.
  // (In a loop the band rolls a whole number of times, so the last frame leads into the first.)
  if (u_fx[4].w > 0.0) uv.y = fract(uv.y + t * lrate(0.12 * u_fx[4].w) + 0.015 * u_fx[4].w * sin(6.28318530718 * t * lrate(3.0 / 6.28318530718)));
  float row = floor(uv.y * u_res.y / max(2.0 * u_px, 1.0));
  if (u_fx[3].x > 0.0) uv.x += (hash(vec2(row, floor(t * 24.0))) - 0.5) * 0.008 * u_fx[3].x;
  float glt = u_fx[2].w;
  if (glt > 0.0) {
    float tick = floor(t * 9.0);
    float band = floor(uv.y * (6.0 + 22.0 * hash1(tick)));
    float on = step(1.0 - 0.3 * glt, hash(vec2(band, tick)));
    uv.x += on * (hash(vec2(band, tick + 3.0)) - 0.5) * 0.16 * glt;
    float blk = step(1.0 - 0.06 * glt, hash(floor(uv * vec2(9.0, 14.0)) + tick));
    uv += blk * (vec2(hash(vec2(tick, 1.0)), hash(vec2(tick, 2.0))) - 0.5) * 0.08 * glt;
  }
  // Big square pixels.
  if (u_fx[3].y > 0.0) {
    float n = max(2.0, floor(u_fx[3].y * 40.0 * u_px));
    uv = (floor(uv * u_res / n) + 0.5) * n / u_res;
  }
  // Diffuse: every pixel takes a neighbor's place, at random (ground glass).
  if (u_fx2.y > 0.0) uv += (vec2(hash(gl_FragCoord.xy), hash(gl_FragCoord.xy + 17.3)) - 0.5) * u_fx2.y * 0.03;
  float lod = u_fx[4].x > 0.0 ? u_fx[4].x * 6.0 : 0.0;
  // Color fringes (from the middle outward) and the three colors pulled apart sideways.
  vec2 dirC = (uv - 0.5) * u_fx[0].z * 0.03;
  vec2 dirS = vec2(u_fx[0].w * 0.012 * (1.0 + 0.6 * glt * hash1(floor(t * 9.0))), 0.0);
  vec4 A = pick(uv, lod);
  vec3 c = A.rgb;
  if (u_fx[0].z != 0.0 || u_fx[0].w != 0.0) {
    c.r = pick(uv + dirC + dirS, lod).r;
    c.b = pick(uv - dirC - dirS, lod).b;
  }
  // Fragment: four copies of the picture, a little apart, laid together.
  if (u_fx2.z > 0.0) {
    vec2 fd = vec2(u_fx2.z * 0.014) * vec2(1.0, u_res.x / u_res.y);
    c = (pick(uv + fd, lod).rgb + pick(uv - fd, lod).rgb + pick(uv + vec2(fd.x, -fd.y), lod).rgb + pick(uv + vec2(-fd.x, fd.y), lod).rgb) * 0.25;
  }
  // Sharpen.
  if (u_fx[3].w > 0.0) c += (c - pick(uv, 1.6).rgb) * u_fx[3].w * 1.6;
  // Bloom: the bright parts glowing into the rest. Glow: everything glows a little.
  // Below 0: bright parts toned down, and crisper details (more contrast in the small things).
  float bloom = u_fx[0].x, glow = u_fx[8].x;
  if (bloom > 0.0 || glow > 0.0) {
    float sz = 2.0 + 4.5 * u_fx[0].y;
    vec3 b1 = pick(uv, sz).rgb, b2 = pick(uv, sz + 1.3).rgb, b3 = pick(uv, sz + 2.6).rgb;
    vec3 bl = (b1 * 0.5 + b2 * 0.3 + b3 * 0.2);
    c += bl * smoothstep(0.25, 0.9, luma(bl) * 1.6) * max(bloom, 0.0) * 1.3;
    c += pick(uv, 2.2).rgb * max(glow, 0.0) * 0.7;
  }
  if (bloom < 0.0) c *= 1.0 - smoothstep(0.45, 1.0, luma(c)) * -bloom * 0.45;
  if (glow < 0.0) c += clamp((c - pick(uv, 3.5).rgb) * -glow * 0.9, -0.3, 0.3);
  // Threshold: black or white, nothing between.
  if (u_fx2.x > 0.0) c = vec3(smoothstep(u_fx2.x - 0.012, u_fx2.x + 0.012, luma(c)));
  // Fewer steps of each color.
  if (u_fx[4].y > 0.0) {
    float n = mix(24.0, 2.0, u_fx[4].y);
    c = floor(c * n + 0.5) / n;
  }
  // Light and color.
  c = (c - 0.5) * (1.0 + u_fx[6].z) + 0.5 + u_fx[6].y * 0.5;
  c = mix(vec3(luma(c)), c, u_fx[6].x);
  if (u_fx[5].w != 0.0) c = hueTurn(c, u_fx[5].w);
  if (u_fx[5].z > 0.0) c = mix(c, c * u_fx[7].rgb * 1.6 + u_fx[7].rgb * 0.08, u_fx[5].z);
  if (u_fx[6].w > 0.5) c = 1.0 - c;
  c = max(c, 0.0);
  vec2 px = gl_FragCoord.xy;
  // A print screen of dots over it.
  if (u_fx[8].y > 0.0) {
    float n = max(3.0, 7.0 * u_px);
    vec2 q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * px / n;
    float d = length(fract(q) - 0.5);
    float r = 0.72 * sqrt(clamp(1.0 - luma(c), 0.0, 1.0));
    c = mix(c, c * smoothstep(r - 0.12, r + 0.12, d) + c * 0.25, u_fx[8].y);
  }
  // Scan lines, the tube's color mask, a dot grid, interlacing.
  if (u_fx[1].x > 0.0) {
    float n = max(2.0, (1.5 + 6.0 * u_fx[1].y) * u_px);
    float s = 0.5 + 0.5 * cos(uv.y * u_res.y / n * 6.28318);
    c *= mix(1.0, 0.25 + 0.95 * s, u_fx[1].x);
  }
  if (u_fx[1].w > 0.0) {
    float n = max(3.0, 3.0 * u_px);
    float k = mod(floor(px.x / (n / 3.0)), 3.0);
    vec3 m = k < 0.5 ? vec3(1.0, 0.25, 0.25) : k < 1.5 ? vec3(0.25, 1.0, 0.25) : vec3(0.25, 0.25, 1.0);
    c *= mix(vec3(1.0), m * 1.9, u_fx[1].w * 0.7);
  }
  if (u_fx[3].z > 0.0) {
    float n = max(3.0, 5.0 * u_px);
    vec2 g = abs(fract(px / n) - 0.5);
    c *= mix(1.0, smoothstep(0.5, 0.34, max(g.x, g.y)), u_fx[3].z);
  }
  if (u_fx[5].x > 0.0) {
    float odd = mod(floor(px.y / max(1.0, 2.0 * u_px)) + floor(t * 30.0), 2.0);
    c *= mix(1.0, 0.45 + 0.55 * odd, u_fx[5].x);
  }
  c *= edge;
  // Dark corners.
  // Corners: dark, or (below 0) light.
  if (u_fx[2].x != 0.0) {
    vec2 q = uv - 0.5;
    float v = smoothstep(0.85, 0.2, length(q * vec2(1.0, 1.0)));
    if (u_fx[2].x > 0.0) c *= mix(1.0, v, u_fx[2].x);
    else c = mix(c, vec3(1.0), (1.0 - v) * -u_fx[2].x * 0.85);
  }
  // Grain, sharp noise, dust and a flicker.
  float fr = floor(t * 24.0);
  if (u_fx[2].y > 0.0) {
    vec2 gp = px / max(1.3 * u_px, 1.0) + fr * vec2(37.1, 17.7);
    float n = hash(floor(gp)) * 0.6 + hash(floor(gp * 0.5) + 9.0) * 0.4 - 0.5;
    c += n * u_fx[2].y * 0.3 * (0.35 + sqrt(clamp(4.0 * luma(c) * (1.0 - luma(c)), 0.0, 1.0)));
  }
  if (u_fx[2].z > 0.0) c = mix(c, vec3(hash(px + fr * 91.7)), u_fx[2].z * 0.55);
  if (u_fx[5].y > 0.0) {
    float cell = u_res.y * 0.045;
    vec2 id = floor(px / cell);
    if (hash(id + fr * 3.1) < u_fx[5].y * 0.1) {
      vec2 ctr = (id + vec2(hash(id + fr + 1.3), hash(id + fr + 2.9))) * cell;
      float rr = (0.7 + hash(id + fr + 4.1) * 2.4) * u_px;
      float d = smoothstep(rr, rr * 0.3, length((px - ctr) * vec2(1.0, 0.6 + hash(id + 7.0))));
      c = hash(id + fr + 8.8) < 0.3 ? mix(c, vec3(0.93), d * 0.85) : c * (1.0 - d * 0.85);
    }
  }
  if (u_fx[4].z > 0.0) c *= 1.0 - u_fx[4].z * 0.3 * hash1(fr);
  // A plain frame round the picture.
  if (u_fx[8].z > 0.0) {
    float w = u_fx[8].z * 0.06 * min(u_res.x, u_res.y);
    vec2 e = min(px, u_res - px);
    float inside = smoothstep(w - 1.0, w + 1.0, min(e.x, e.y));
    c = mix(u_fx[7].rgb * 0.0 + vec3(0.96, 0.95, 0.92), c, inside);
    A.a = max(A.a, 1.0 - inside);
  }
  o = vec4(clamp(c, 0.0, 1.0), A.a);
}`;var SMALL=`
void main() {
  vec2 uv = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_res;
  o = vec4(tone(textureLod(u_src, uv, u_p.x).rgb), 1.0);
}`,CELLS=`
vec2 g_f; vec2 g_ctr; float g_edge;
vec2 turnIn(vec2 P) { return rot(u_q.z) * (P - u_res * 0.5) + u_res * 0.5; }
vec2 turnOut(vec2 P) { return rot(-u_q.z) * (P - u_res * 0.5) + u_res * 0.5; }
/** Square cells (w wide, h high), every other row pushed across by shift cells. */
void cellSq(vec2 P, vec2 sz, float shift) {
  vec2 q = turnIn(P) / sz;
  float row = floor(q.y);
  q.x += shift * mod(row, 2.0);
  g_id = floor(q);
  g_f = q - g_id - 0.5;
  g_ctr = turnOut((g_id + 0.5 - vec2(shift * mod(row, 2.0), 0.0)) * sz);
  g_edge = 0.5 - max(abs(g_f.x), abs(g_f.y));
}
/** Hexagons (flat sides left and right), s across. g_f is in hexagons: 0.5 at a side. */
void cellHex(vec2 P, float s) {
  vec2 q = turnIn(P) / s;
  vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(q, r) - h;
  vec2 b = mod(q - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  vec2 ctr = q - gv;
  g_id = floor(ctr * 2.0 + 0.5);
  g_f = gv;
  g_ctr = turnOut(ctr * s);
  vec2 ag = abs(gv);
  g_edge = 0.5 - max(ag.x, dot(ag, normalize(r)));
}
/** Triangles, s a side. */
void cellTri(vec2 P, float s) {
  vec2 q = turnIn(P) / s;
  q.y /= 0.8660254;
  q.x -= q.y * 0.5;
  vec2 id = floor(q);
  vec2 f = q - id;
  float up = step(f.x + f.y, 1.0);
  vec2 c = up > 0.5 ? vec2(1.0 / 3.0) : vec2(2.0 / 3.0);
  g_id = id * 2.0 + vec2(1.0 - up, 0.0);
  vec2 cq = id + c;
  cq.x += cq.y * 0.5;
  cq.y *= 0.8660254;
  g_ctr = turnOut(cq * s);
  g_f = f - c;
  float e = up > 0.5 ? min(min(f.x, f.y), 1.0 - f.x - f.y) : min(min(1.0 - f.x, 1.0 - f.y), f.x + f.y - 1.0);
  g_edge = e * 0.75;
}
/** Uneven cells round scattered points (jit 0 a grid, 1 fully scattered), about s across. */
void cellVor(vec2 P, float s, float jit) {
  vec2 q = turnIn(P) / s;
  vec2 n = floor(q);
  float d1 = 1e9, d2 = 1e9;
  vec2 best = n, bp = q;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = n + vec2(float(i), float(j));
    vec2 pt = c + 0.5 + (hash2(c + u_q.w * 3.7) - 0.5) * jit;
    float d = distance(q, pt);
    if (d < d1) { d2 = d1; d1 = d; best = c; bp = pt; }
    else if (d < d2) d2 = d;
  }
  g_id = best;
  g_f = q - bp;
  g_ctr = turnOut(bp * s);
  g_edge = (d2 - d1) * 0.5;
}
float sdBox(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
float bayer4(vec2 c) {
  ivec2 i = ivec2(mod(c, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[i.y * 4 + i.x]) + 0.5) / 16.0;
}
/** The cell's color (the picture averaged over about n pixels) and its light, moved by any animation. */
vec3 cellColor(float n, vec2 grid, out float v) {
  vec3 c = srcLod(clamp(g_ctr, vec2(0.5), u_res - 0.5), lodOf(n));
  float l = luma(c);
  v = animV(g_id, grid, l);
  return l > 1e-4 ? c * (v / l) : c;
}
`,CELL=CELLS+`
void main() {
  vec2 P = P0();
  float s = max(u_size, 2.0);
  int k = u_kind;
  vec2 grid = ceil(u_res / s);
  if (k == 3 || k == 5 || k == 13 && u_p.z > 0.5) cellHex(P, s);
  else if (k == 4) cellTri(P, s * 1.5);
  else if (k == 6 || k == 7) cellVor(P, s * 1.4, clamp(u_p.x, 0.0, 1.0));
  else if (k == 12 || k == 17) cellSq(P, vec2(k == 17 ? s * 2.0 : s, s), 0.5);
  else if (k == 18) cellSq(P, vec2(s, s * 0.5), 0.5);
  else cellSq(P, vec2(s), 0.0);
  float v;
  vec3 cc = cellColor(k == 17 ? s * 1.4 : s, grid, v);
  vec3 ink = inkOf(cc, v);
  vec4 bg = backdrop(P);
  float aa = 1.0 / s;
  vec3 col = ink;
  float a = 1.0;
  vec2 f = g_f;
  float rnd = hash(g_id + u_q.w * 9.1);
  if (k == 0) {
    // Pixels: flat squares; with a palette, neighbors are mixed by a fine checker (u_p.x).
    if (u_cmode == 2 && u_p.x > 0.0) {
      vec3 c1, c2; float t;
      nearestTwo(cc, c1, c2, t);
      col = t * 2.0 * u_p.x > bayer4(g_id) ? c2 : c1;
    }
    // A hairline between them (u_p.y).
    a = 1.0 - smoothstep(u_p.y * 0.12, 0.0, g_edge) * step(0.001, u_p.y);
  } else if (k == 1) {
    // Mosaic: tiles with a gap (u_p.x), a bevel lit from the top-left (u_p.y), round corners (u_p.z).
    float gap = u_p.x * 0.25;
    float d = sdBox(f, vec2(0.5 - gap), u_p.z * 0.45);
    a = smoothstep(aa, -aa, d);
    float bev = smoothstep(0.0, 0.16, -d);
    col = ink * (1.0 + u_p.y * ((1.0 - bev) * (-(f.x + f.y)) * 1.6 + 0.12 * (rnd - 0.5)));
  } else if (k == 2) {
    // Toy bricks: a square plate with a round stud, lit from the top-left.
    float d = sdBox(f, vec2(0.485), 0.03);
    a = smoothstep(aa, -aa, d);
    float r = length(f);
    float stud = smoothstep(0.31 + aa, 0.31 - aa, r);
    vec2 n = normalize(f + 1e-5);
    float rim = smoothstep(0.31 - 0.08, 0.31, r) * stud;
    float lightS = dot(n, vec2(-0.7071, -0.7071));
    col = ink * (0.94 + 0.1 * (-(f.x + f.y)));
    col = mix(col, ink * (1.0 + u_p.x * 0.5 * lightS), rim);
    col *= 1.0 - u_p.y * 0.35 * smoothstep(0.31 + 0.1, 0.31, r) * (1.0 - stud) * smoothstep(-0.3, 0.6, -lightS);
    col = mix(col, ink * 1.12, stud * (1.0 - rim) * 0.5);
  } else if (k == 3 || k == 4) {
    // Hexagons or triangles: flat, with a gap (u_p.x) and a little light of their own (u_p.y).
    a = smoothstep(u_p.x * 0.2 - aa, u_p.x * 0.2 + aa, g_edge);
    col = ink * (1.0 + u_p.y * 0.5 * (rnd - 0.5) + u_p.y * 0.3 * (-(f.y)));
  } else if (k == 5) {
    // Cubes: each hexagon is a cube seen from a corner, its three faces lit differently.
    float ang = atan(f.y, f.x);
    float face = ang < -PI / 6.0 && ang > -5.0 * PI / 6.0 ? 0.0 : (ang >= -PI / 6.0 && ang < PI / 2.0 ? 1.0 : 2.0);
    float sh = face < 0.5 ? 1.0 + 0.45 * u_p.x : face < 1.5 ? 1.0 - 0.45 * u_p.y : 1.0 - 0.15 * u_p.y;
    col = ink * sh;
    vec2 e1 = vec2(0.8660254, 0.5), e2 = vec2(-0.8660254, 0.5), e3 = vec2(0.0, -1.0);
    float seam = min(min(abs(dot(f, vec2(-e1.y, e1.x))) + step(dot(f, e1), 0.0), abs(dot(f, vec2(-e2.y, e2.x))) + step(dot(f, e2), 0.0)), abs(f.x) + step(dot(f, e3), 0.0));
    float line = smoothstep(u_p.z * 0.06 + aa, u_p.z * 0.06, min(seam, g_edge)) * step(0.001, u_p.z);
    col = mix(col, ink * 0.25, line);
  } else if (k == 6) {
    // Stained glass: uneven panes, each a little lighter in the middle, held by dark lead.
    float lead = smoothstep(u_p.y * 0.09 + aa, u_p.y * 0.09, g_edge);
    col = ink * (0.85 + 0.45 * smoothstep(0.0, 0.35, g_edge) + 0.2 * (rnd - 0.5)) * (1.0 + u_p.z * 0.5 * fbm(P / s * 1.5));
    col = mix(col, u_paper, lead);
  } else if (k == 7) {
    // Crystals: flat uneven facets, each lit a little differently.
    col = ink * (1.0 + u_p.y * 0.6 * (rnd - 0.5) + u_p.y * 0.4 * dot(normalize(f + 1e-5), vec2(-0.7, -0.7)) * length(f));
    a = 1.0 - smoothstep(u_p.z * 0.05 + aa, u_p.z * 0.05, g_edge) * step(0.001, u_p.z);
  } else if (k == 8) {
    // LED dots: a round light per cell with a halo.
    float r = length(f);
    float core = smoothstep(u_p.x * 0.5 + aa, u_p.x * 0.5 - aa, r);
    float halo = exp(-r * r / 0.09) * u_p.y;
    vec3 lit = ink * (0.25 + 1.2 * v);
    col = lit * (core + halo * 0.6) + vec3(0.03) * core;
    a = 1.0;
    bg = vec4(u_paper, bg.a);
    col = bg.rgb + col;
  } else if (k == 9 || k == 10) {
    // LED RGB / LCD: three sub-pixels per cell, each as bright as its color in the picture.
    float sub = floor((f.x + 0.5) * 3.0);
    float fx = fract((f.x + 0.5) * 3.0) - 0.5;
    vec3 m = sub < 0.5 ? vec3(1.0, 0.0, 0.0) : sub < 1.5 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
    float gapx = k == 9 ? 0.34 : 0.42;
    float bar = k == 9 ? smoothstep(gapx + 0.06, gapx - 0.06, abs(fx)) * smoothstep(0.44 + aa, 0.44 - aa, length(vec2(fx * 0.5, f.y)) * 1.05) : smoothstep(gapx + 0.05, gapx - 0.05, abs(fx)) * smoothstep(0.46 + aa * 2.0, 0.46 - aa * 2.0, abs(f.y));
    vec3 lit = ink * m * (k == 9 ? 2.6 : 2.2);
    col = u_paper + lit * bar + ink * u_p.y * 0.35 * exp(-dot(f, f) / 0.2);
    col = mix(col, ink, 1.0 - clamp(u_p.x, 0.0, 1.0));
  } else if (k == 11) {
    // Cross-stitch: two threads crossed in each square of the cloth.
    float w = 0.1 + 0.14 * u_p.x;
    float d1 = abs(f.x - f.y) * 0.7071, d2 = abs(f.x + f.y) * 0.7071;
    float inC = step(max(abs(f.x), abs(f.y)), 0.46);
    float t1 = smoothstep(w + aa, w - aa, d1) * inC, t2 = smoothstep(w + aa, w - aa, d2) * inC;
    vec3 th1 = ink * (0.78 + 0.3 * smoothstep(w, 0.0, d1)), th2 = ink * (0.95 + 0.3 * smoothstep(w, 0.0, d2));
    vec3 cloth = u_paper * (0.92 + 0.08 * step(0.42, max(abs(f.x), abs(f.y))) ) * (1.0 - 0.25 * u_p.y * smoothstep(0.1, 0.0, length(abs(f) - 0.5)));
    col = mix(mix(cloth, th1, t1), th2, t2);
    bg = vec4(cloth, max(bg.a, 1.0));
  } else if (k == 12) {
    // Knit: a V of yarn in every stitch.
    float w = 0.16 + 0.1 * u_p.x;
    float d = abs(abs(f.x) * 1.1 - (f.y + 0.5) * 0.55 - 0.02);
    float yarn = smoothstep(w + aa, w - aa, d);
    col = ink * (0.72 + 0.4 * smoothstep(w, 0.0, d)) * (0.9 + 0.2 * fbm(P * 0.7));
    a = mix(1.0, yarn, 0.0);
    col = mix(ink * 0.55, col, yarn);
  } else if (k == 13) {
    // Beads: a ring with a hole, lit from the top-left.
    float r = length(f);
    float ring = smoothstep(0.47 + aa, 0.47 - aa, r) * smoothstep(u_p.x * 0.3 - aa, u_p.x * 0.3 + aa, r);
    float lt = dot(normalize(f + 1e-5), vec2(-0.7071, -0.7071));
    col = ink * (0.9 + 0.35 * u_p.y * lt * smoothstep(0.1, 0.45, r));
    a = ring;
  } else if (k == 14) {
    // Balls: a shaded sphere per cell with a highlight.
    float r = length(f) / 0.47;
    float in_ = smoothstep(1.0 + aa * 2.0, 1.0 - aa * 2.0, r);
    vec3 n = vec3(f / 0.47, sqrt(max(0.0, 1.0 - r * r)));
    float dif = clamp(dot(n, normalize(vec3(-0.5, -0.6, 0.65))), 0.0, 1.0);
    float spec = pow(clamp(dot(reflect(vec3(0.0, 0.0, -1.0), n), normalize(vec3(-0.5, -0.6, 0.65))), 0.0, 1.0), 24.0);
    col = ink * (0.35 + 0.85 * dif) + vec3(1.0) * spec * u_p.x;
    a = in_;
  } else if (k == 15) {
    // Mirror ball: small mirrors, each catching the light its own way, some of them flashing.
    float d = sdBox(f, vec2(0.46), 0.04);
    a = smoothstep(aa, -aa, d);
    float tw = 0.5 + 0.5 * sin(lang(2.0 + 6.0 * rnd) + rnd * 40.0);
    float flash = step(1.0 - 0.12 * u_p.x, hash(g_id * 1.7 + 3.0)) * mix(1.0, tw, step(0.5, u_time.y + step(0.001, u_time.x)));
    col = ink * (1.0 - u_p.z * 0.8 + u_p.z * 1.6 * rnd) * (0.8 + 0.5 * (-(f.x + f.y))) + vec3(1.0) * flash * u_p.y * (0.4 + 0.6 * smoothstep(0.5, 0.0, length(f + 0.12)));
  } else if (k == 16) {
    // Bubbles: clear spheres that bend the picture behind them and catch a highlight.
    float r = length(f) / 0.48;
    float in_ = smoothstep(1.0 + aa * 2.0, 1.0 - aa * 2.0, r);
    vec2 bend = f * (1.0 - sqrt(max(0.0, 1.0 - r * r))) * s * (0.5 + 2.0 * u_p.x);
    vec3 thru = src(clamp(P - bend * 1.6, vec2(0.5), u_res - 0.5));
    float rim = smoothstep(0.55, 1.0, r);
    float spec = smoothstep(0.16, 0.05, length(f / 0.48 - vec2(-0.38, -0.42)));
    col = thru * (1.0 - 0.35 * rim) + vec3(1.0) * (spec * 0.8 + rim * 0.18) * u_p.y;
    a = in_;
    bg = vec4(mix(u_paper, src(P), 1.0 - clamp(u_p.z, 0.0, 1.0)), 1.0);
  } else if (k == 17) {
    // Bricks: a wall of them, mortar between.
    float d = sdBox(f * vec2(2.0, 1.0), vec2(1.0 - u_p.x * 0.12, 0.5 - u_p.x * 0.12), 0.03);
    a = smoothstep(aa, -aa, d);
    col = ink * (0.85 + 0.3 * rnd * u_p.y + 0.18 * u_p.y * (fbm(P / s * 6.0) - 0.5));
  } else if (k == 18) {
    // Scales: half circles lapping over the row below.
    float r = length(vec2(f.x, f.y + 0.5) * vec2(1.0, 0.5) * 2.0);
    float rim = smoothstep(0.86, 1.0, r);
    col = ink * (0.78 + 0.35 * (1.0 - r)) * (1.0 - 0.45 * rim * u_p.x);
  } else if (k == 19) {
    // Specimen: a swatch in a boxed frame, like a sheet of color samples.
    float d = sdBox(f, vec2(0.34), 0.02);
    float box = smoothstep(aa, -aa, d);
    float frame = smoothstep(aa * 1.5, 0.0, abs(sdBox(f, vec2(0.44), 0.0)) - 0.006);
    col = mix(u_paper, ink, box);
    col = mix(col, mix(u_paper, vec3(luma(u_paper) > 0.5 ? 0.0 : 1.0), 0.45), frame * u_p.x);
    a = 1.0;
  } else if (k == 20) {
    // Forms: each cell one simple shape (circle, quarter, half, square, triangle), by chance.
    float pick = floor(hash(g_id + u_q.w * 5.3) * 5.0);
    float turn = floor(hash(g_id * 1.3 + 7.0) * 4.0) * PI * 0.5;
    vec2 g = rot(turn) * f;
    float d = pick < 0.5 ? length(g) - 0.42 : pick < 1.5 ? length(g - vec2(-0.5, -0.5)) - 0.92 : pick < 2.5 ? max(length(g) - 0.46, g.y) : pick < 3.5 ? sdBox(g, vec2(0.36), 0.0) : max(g.x + g.y - 0.1, max(-g.x - 0.45, -g.y - 0.45));
    float sh = smoothstep(aa, -aa, d);
    vec3 other = u_cmode == 0 ? cc * 0.55 : u_paper;
    col = mix(other, ink, sh);
    a = step(max(abs(f.x), abs(f.y)), 0.5 - u_p.x * 0.08);
  } else {
    // Weave: bands crossing over and under each other.
    float over_ = mod(g_id.x + g_id.y, 2.0);
    vec2 g = over_ > 0.5 ? f : f.yx;
    float band = smoothstep(0.5 - u_p.x * 0.2, 0.5 - u_p.x * 0.2 - aa * 2.0, abs(g.y));
    col = ink * (0.72 + 0.4 * (1.0 - abs(g.y) * 2.0)) * (0.82 + 0.3 * smoothstep(0.5, 0.2, abs(g.x)));
    col = mix(ink * 0.4, col, band);
  }
  o = over(bg, clamp(col, 0.0, 1.5), a);
  o = vec4(mix(raw(P), min(o.rgb, 1.0), u_q.y), mix(1.0, o.a, u_q.y));
}`,SHAPE=CELLS+`
float sdStar(vec2 p, float r) {
  const vec2 k1 = vec2(0.809016994, -0.587785252), k2 = vec2(-0.809016994, -0.587785252);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = vec2(-0.309016994, 0.951056516) * 0.45 * 2.2 - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - 0.35355339;
  return sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)), dot(p - 0.5 * max(p.x + p.y, 0.0), p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
vec3 pure(vec3 c) { return u_cmode == 0 ? mix(c, c / max(max(c.r, max(c.g, c.b)), 0.18), 0.85) : c; }
void main() {
  vec2 P = P0();
  float s = max(u_size, 2.0);
  int k = u_kind;
  vec2 grid = ceil(u_res / s);
  vec4 bg = backdrop(P);
  float aa = 1.0 / s + u_q.x * 0.12;
  if (k == 13) {
    // Pointillism: overlapping dabs of paint, each the picture's color where it lands.
    vec2 q = turnIn(P) / s;
    vec2 n = floor(q);
    float top = -1.0;
    vec3 col = bg.rgb;
    float a = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = n + vec2(float(i), float(j));
      vec2 pt = c + 0.5 + (hash2(c + u_q.w * 3.7) - 0.5) * 0.9;
      float rr = (0.45 + 0.5 * hash(c + 5.0)) * u_p.x;
      float d = length(q - pt) - rr;
      float pr = hash(c + 11.0);
      if (d < 0.0 && pr > top) {
        top = pr;
        vec2 pp = turnOut(pt * s);
        vec3 pc = srcLod(clamp(pp, vec2(0.5), u_res - 0.5), lodOf(s * 0.7));
        pc *= 1.0 + u_p.z * 0.5 * (hash(c + 21.0) - 0.5);
        col = inkOf(pc, luma(pc)) * (1.0 + 0.12 * smoothstep(0.0, -rr, d));
        a = smoothstep(0.0, -aa, d);
      }
    }
    o = over(bg, col, a);
    o = vec4(mix(raw(P), o.rgb, u_q.y), mix(1.0, o.a, u_q.y));
    return;
  }
  if (k == 16) cellHex(P, s);
  else cellSq(P, vec2(s), k == 18 ? 0.5 : 0.0);
  float v;
  vec3 cc = cellColor(s, grid, v);
  vec3 ink = pure(inkOf(cc, v));
  vec2 f = g_f;
  float lo = clamp(u_p.y, 0.0, 1.0);
  float t = mix(lo, 1.0, v);
  float big = u_p.x;
  float d = 1.0;
  if (k == 0 || k == 16) d = length(f) - 0.5 * big * sqrt(t);
  else if (k == 1) d = max(abs(f.x), abs(f.y)) - 0.5 * big * sqrt(t);
  else if (k == 2) d = (abs(f.x) + abs(f.y)) * 0.7071 - 0.5 * big * sqrt(t) * 0.75;
  else if (k == 3 || k == 4) {
    vec2 g = k == 4 ? rot(PI * 0.25) * f : f;
    float arm = 0.46 * big, w = (0.03 + 0.2 * t) * big;
    d = min(max(abs(g.x) - arm, abs(g.y) - w), max(abs(g.y) - arm, abs(g.x) - w));
  } else if (k == 5) d = abs(length(f) - 0.33 * big) - (0.02 + 0.15 * t) * big;
  else if (k == 6) d = sdStar(f, 0.5 * big * sqrt(t));
  else if (k == 7) { float sc = max(0.5 * big * sqrt(t) * 1.7, 1e-3); d = sdHeart(vec2(f.x, -f.y) / sc + vec2(0.0, 0.55)) * sc; }
  else if (k == 8) { float r = 0.5 * big * sqrt(t); vec2 g = f; g.y += r * 0.25; d = max(abs(g.x) * 0.866 + g.y * 0.5, -g.y) - r * 0.5; }
  else if (k == 9 || k == 11) {
    // Lines: one per cell, as wide as the light, running on from cell to cell.
    float across = k == 9 ? f.x : f.y;
    d = abs(across) - 0.5 * big * t;
  } else if (k == 10) d = abs(f.x + f.y) * 0.7071 - (0.03 + 0.3 * t) * big * 0.7;
  else if (k == 12) {
    // Braille: eight dots a cell, each raised where the picture is light enough there.
    vec2 g = (f + 0.5) * vec2(1.0, 1.0);
    vec2 pad = vec2(0.14, 0.08);
    vec2 u = (g - pad) / (1.0 - 2.0 * pad);
    vec2 sub = floor(u * vec2(2.0, 4.0));
    vec2 sf = fract(u * vec2(2.0, 4.0)) - 0.5;
    float inC = step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0);
    vec2 dotP = turnOut((g_id + (pad + (sub + 0.5) / vec2(2.0, 4.0) * (1.0 - 2.0 * pad))) * s);
    float lv = luma(srcLod(clamp(dotP, vec2(0.5), u_res - 0.5), lodOf(s * 0.3)));
    lv = animV(g_id, grid, lv);
    float on = step(bayer4(g_id * vec2(2.0, 4.0) + sub) * mix(1.0, 0.0, 0.0), lv * (1.0 + u_p.z) - u_p.z * 0.5 + (lo - 0.0) * 0.0);
    float rr = 0.36 * big;
    d = mix(1.0, (length(sf * vec2(1.0, 1.0)) - rr) * 0.25, on * inC);
    ink = pure(inkOf(cc, lv));
  } else if (k == 14) {
    // Truchet: two quarter circles a cell, turned by chance, drawn as heavy as the light.
    vec2 g = hash(g_id + u_q.w * 4.3) < 0.5 ? f : vec2(-f.x, f.y);
    float w = (0.03 + 0.2 * t) * big;
    d = min(abs(length(g - vec2(-0.5, -0.5)) - 0.5), abs(length(g - vec2(0.5, 0.5)) - 0.5)) - w;
  } else if (k == 15) {
    // Targets: rings round the middle of each cell, more of them filled where it is light.
    float n = max(1.0, floor(u_p.z + 0.5));
    float r = length(f) * 2.0;
    float ring = abs(fract(r * n + 0.5) - 0.5) / n;
    d = max(ring - 0.5 * t / n * big, r - 1.0) * 0.5;
  } else if (k == 17) {
    // Strokes: a short line in each cell, lying along the edges of things.
    float e = s * 0.9, l2 = lodOf(s * 0.8);
    float gx = luma(srcLod(g_ctr + vec2(e, 0.0), l2)) - luma(srcLod(g_ctr - vec2(e, 0.0), l2));
    float gy = luma(srcLod(g_ctr + vec2(0.0, e), l2)) - luma(srcLod(g_ctr - vec2(0.0, e), l2));
    float ang = length(vec2(gx, gy)) > 0.01 ? atan(gy, gx) + PI * 0.5 : PI * 0.25 + (hash(g_id) - 0.5) * u_p.z;
    vec2 dir = vec2(cos(ang), sin(ang)) * 0.46 * big;
    d = sdSeg(f, -dir, dir) - (0.025 + 0.16 * t);
  } else {
    // Pills: round-ended bars in staggered rows, as long as the light.
    float half_ = 0.46 * big * t;
    d = sdSeg(f, vec2(-half_, 0.0), vec2(half_, 0.0)) - 0.2 * big;
  }
  float a = smoothstep(aa, -aa, d);
  // A dot gets a little shading of its own when asked (u_p.w): a bead of ink, not a flat disc.
  vec3 col = ink * (1.0 + u_p.w * 0.6 * clamp(-d * 3.0, 0.0, 1.0) * (-(f.x + f.y)));
  o = over(bg, col, a);
  o = vec4(mix(raw(P), o.rgb, u_q.y), mix(1.0, o.a, u_q.y));
}`,LINE=`
float screenDot(vec2 P, float ang, float s, int ch) {
  vec2 q = rot(ang) * (P - u_res * 0.5) / s;
  vec2 id = floor(q) + 0.5;
  vec2 c = rot(-ang) * (id * s) + u_res * 0.5;
  vec3 col = srcLod(clamp(c, vec2(0.5), u_res - 0.5), lodOf(s));
  float kk = 1.0 - max(col.r, max(col.g, col.b));
  float amt = ch == 3 ? kk : (1.0 - col[ch] - kk) / max(1.0 - kk, 1e-3);
  float r = 0.5 * u_p.x * sqrt(clamp(amt, 0.0, 1.0)) * 1.25;
  return smoothstep(1.0 / s + u_q.x * 0.1, -1.0 / s - u_q.x * 0.1, length(q - id) - r);
}
float lineT(vec2 P, vec2 n, float s, out float u, out vec3 col) {
  u = dot(P - u_res * 0.5, n) / s;
  vec2 Pc = P - (fract(u) - 0.5) * s * n;
  col = srcLod(clamp(Pc, vec2(0.5), u_res - 0.5), lodOf(s * 0.6));
  return luma(col);
}
void main() {
  vec2 P = P0();
  float s = max(u_size, 2.0);
  int k = u_kind;
  vec4 bg = backdrop(P);
  float aa = 1.0 / s + u_q.x * 0.1;
  float ang = u_q.z;
  vec2 n = vec2(-sin(ang), cos(ang));
  vec2 along = vec2(cos(ang), sin(ang));
  vec3 here = src(P);
  float a = 0.0;
  vec3 ink = u_ink;
  if (k == 0) {
    // CMYK: four screens of dots at the printer's angles, cyan, magenta, yellow and black on paper.
    vec3 c = u_paper;
    c *= mix(vec3(1.0), vec3(0.0, 0.68, 0.94), screenDot(P, ang + 0.2618, s, 0));
    c *= mix(vec3(1.0), vec3(0.93, 0.0, 0.55), screenDot(P, ang + 1.309, s, 1));
    c *= mix(vec3(1.0), vec3(1.0, 0.95, 0.0), screenDot(P, ang, s, 2));
    c *= mix(vec3(1.0), vec3(0.12), screenDot(P, ang + 0.7854, s, 3) * u_p.y);
    o = vec4(mix(raw(P), c, u_q.y), 1.0);
    return;
  }
  float u; vec3 lc;
  if (k == 1) {
    float t = lineT(P, n, s, u, lc);
    a = smoothstep(aa, -aa, abs(fract(u) - 0.5) - 0.5 * u_p.x * t);
    ink = inkOf(lc, t);
  } else if (k == 2) {
    // Crosshatch: a set of lines for each step of darkness, each at its own angle.
    float t = luma(srcLod(P, lodOf(s * 0.5)));
    float w = 0.06 + 0.16 * u_p.x;
    int levels = int(clamp(u_p.y, 1.0, 4.0) + 0.5);
    for (int i = 0; i < 4; i++) {
      if (i >= levels) break;
      float th = 1.0 - (float(i) + 1.0) / (float(levels) + 1.0);
      float aL = ang + float(i) * (i == 1 ? PI * 0.5 : PI * 0.25) + (i == 3 ? PI * 0.5 : 0.0);
      float uu = dot(P - u_res * 0.5, vec2(-sin(aL), cos(aL))) / s + float(i) * 0.37;
      float ln = smoothstep(aa, -aa, abs(fract(uu) - 0.5) - w);
      a = max(a, ln * smoothstep(th + 0.08, th - 0.08, 1.0 - t));
    }
    ink = inkOf(here, t);
  } else if (k == 3) {
    // Engraving: lines that swell with the light and wave a little, like a banknote.
    float wob = u_p.y * 0.6 * sin(dot(P, along) / s * (0.4 + u_p.z) + fbm(P / s * 0.35) * 4.0 * u_p.w);
    vec2 Pw = P + n * wob * s;
    float t = lineT(Pw, n, s, u, lc);
    a = smoothstep(aa, -aa, abs(fract(u) - 0.5) - 0.5 * u_p.x * t);
    ink = inkOf(lc, t);
  } else if (k == 4) {
    // Ridge lines: each line is lifted where the picture is light, and hides the lines behind it.
    vec2 Pr = rot(ang) * (P - u_res * 0.5) + u_res * 0.5;
    float row = floor(Pr.y / s);
    float lift = u_p.y * s * 4.0;
    float w = max(0.7, u_p.x * s * 0.16);
    // From the nearest line (lowest on the page) back: on a line it is drawn; below one, hidden.
    for (int i = 5; i >= -1; i--) {
      float y0 = (row + float(i) + 0.5) * s;
      vec2 Ps = rot(-ang) * (vec2(Pr.x, y0) - u_res * 0.5) + u_res * 0.5;
      float t = luma(srcLod(clamp(Ps, vec2(0.5), u_res - 0.5), lodOf(s * 0.5)));
      float dd = Pr.y - (y0 - t * lift);
      if (abs(dd) < w) { a = smoothstep(w, max(w - 1.2, 0.0), abs(dd)); break; }
      if (dd > 0.0 && u_p.z > 0.5) break;
    }
    ink = inkOf(here, luma(here));
  } else if (k == 5 || k == 6 || k == 7) {
    vec2 c = (vec2(u_p.z, u_p.w) - 0.5) * u_res + u_res * 0.5;
    vec2 d = P - c;
    float r = length(d), th = atan(d.y, d.x);
    // A spiral, rings, or rays: one long line, as wide as the light under it.
    float uu = k == 5 ? r / s - th / TAU : k == 6 ? r / s : th / TAU * floor(TAU * 60.0 / s * (0.4 + u_p.y)) ;
    float t = luma(srcLod(P, lodOf(s * 0.5)));
    float thin = k == 7 ? clamp(r / (min(u_res.x, u_res.y) * 0.5), 0.15, 1.0) : 1.0;
    a = smoothstep(aa / thin, -aa / thin, abs(fract(uu) - 0.5) - 0.5 * u_p.x * t);
    ink = inkOf(here, t);
  } else if (k == 8) {
    // Waves: every line a wave that swings wider where the picture is light.
    vec2 Pr = rot(ang) * (P - u_res * 0.5) + u_res * 0.5;
    float row = floor(Pr.y / s);
    float w = max(0.6, u_p.x * s * 0.14);
    for (int i = -1; i <= 1; i++) {
      float y0 = (row + float(i) + 0.5) * s;
      vec2 Ps = rot(-ang) * (vec2(Pr.x, y0) - u_res * 0.5) + u_res * 0.5;
      float t = luma(srcLod(clamp(Ps, vec2(0.5), u_res - 0.5), lodOf(s * 0.5)));
      float amp = t * s * 0.5 * u_p.y;
      float fr = TAU / (s * (0.25 + 1.5 * u_p.z));
      float yl = y0 + amp * sin(Pr.x * fr);
      // The line's distance, allowing for how steep the wave is there.
      float slope = amp * fr * cos(Pr.x * fr);
      float dd = abs(Pr.y - yl) / sqrt(1.0 + slope * slope);
      a = max(a, smoothstep(w + 0.6, max(w - 0.6, 0.0), dd));
    }
    ink = inkOf(here, luma(here));
  } else if (k == 9) {
    // Stipple: fine dots scattered evenly, more of them where it is light.
    vec2 q = rot(ang) * P / (s * 0.5);
    vec2 id = floor(q);
    float t = luma(srcLod(P, lodOf(s * 0.5)));
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = id + vec2(float(i), float(j));
      float th = hash(c + u_q.w * 3.1);
      vec2 pt = c + 0.5 + (hash2(c + 9.0) - 0.5) * 0.9;
      vec2 pp = rot(-ang) * (pt * s * 0.5);
      float tt = luma(srcLod(clamp(pp, vec2(0.5), u_res - 0.5), lodOf(s * 0.5)));
      float on = step(th, tt * (0.25 + 0.9 * u_p.y));
      a = max(a, on * smoothstep(aa * 2.0, -aa * 2.0, length(q - pt) - 0.5 * u_p.x * (0.6 + 0.5 * hash(c + 3.0))));
    }
    ink = inkOf(here, t);
  } else if (k == 10) {
    // Mezzotint: grain, kept where the picture is lighter than the grain.
    float g = max(1.0, s * 0.25);
    vec2 q = floor(P / g);
    float nz = mix(hash(q + u_q.w), vnoise(P / g * 0.5 + 7.0), u_p.y * 0.6);
    float t = luma(srcLod(P, lodOf(g)));
    a = smoothstep(-0.02 - u_q.x * 0.3, 0.02 + u_q.x * 0.3, t * (0.5 + u_p.x) - nz);
    ink = inkOf(here, t);
  } else if (k == 11) {
    // Contour lines: the picture's light as heights on a map.
    float lod = lodOf(s * (0.3 + u_p.z));
    float t = luma(srcLod(P, lod));
    float levels = 4.0 + 20.0 * u_p.y;
    float fz = t * levels;
    float gx = luma(srcLod(P + vec2(1.5, 0.0), lod)) - luma(srcLod(P - vec2(1.5, 0.0), lod));
    float gy = luma(srcLod(P + vec2(0.0, 1.5), lod)) - luma(srcLod(P - vec2(0.0, 1.5), lod));
    float grad = max(length(vec2(gx, gy)) / 3.0 * levels, 1e-4);
    float dist = abs(fract(fz + 0.5) - 0.5) / grad;
    a = smoothstep(u_p.x * 2.4 * u_px + 1.0, u_p.x * 2.4 * u_px, dist);
    ink = inkOf(here, t);
    if (u_p.w > 0.0) bg = vec4(mix(bg.rgb, inkOf(here, floor(fz) / levels) , u_p.w), bg.a);
  } else if (k == 12) {
    // Two inks: the darks in one, the middles in the other, each a screen of its own, printed a hair apart.
    vec2 sh = vec2(cos(u_q.w), sin(u_q.w)) * u_p.z * s * 0.6;
    float t1; vec3 c1;
    float u1; t1 = lineT(P, n, s, u1, c1);
    vec2 q2 = rot(ang + 1.047) * (P + sh - u_res * 0.5) / s;
    vec2 id2 = floor(q2) + 0.5;
    vec2 cP = rot(-ang - 1.047) * (id2 * s) + u_res * 0.5 - sh;
    float t2 = luma(srcLod(clamp(cP, vec2(0.5), u_res - 0.5), lodOf(s)));
    float a1 = smoothstep(aa, -aa, abs(fract(u1) - 0.5) - 0.5 * u_p.x * smoothstep(0.75, 0.1, t1));
    float a2 = smoothstep(aa, -aa, length(q2 - id2) - 0.62 * u_p.y * sqrt(clamp(1.0 - abs(t2 - 0.55) * 2.2, 0.0, 1.0)));
    float gr = 1.0 - u_p.w * 0.5 * (hash(floor(P / max(1.0, u_px * 1.5))) );
    vec3 c = u_paper;
    c = mix(c, c * u_ink2, a2 * gr);
    c = mix(c, c * u_ink, a1 * gr);
    o = vec4(mix(raw(P), c, u_q.y), 1.0);
    return;
  } else {
    // Woodcut: bold cut lines that swell into solid black, with a rough, hand-cut edge.
    float rough = (fbm(P / s * 0.9) - 0.5) * u_p.y * 0.9;
    float t = lineT(P + n * rough * s, n, s, u, lc);
    float cut = smoothstep(0.62, 0.2, t + rough * 0.3);
    float w = 0.5 * clamp(u_p.x * (1.0 - t) * 1.5, 0.0, 1.05);
    a = max(smoothstep(aa, -aa, abs(fract(u) - 0.5) - w), cut * step(t, 0.28 + rough * 0.2));
    ink = inkOf(lc, 1.0 - t);
  }
  o = over(bg, ink, a);
  o = vec4(mix(raw(P), o.rgb, u_q.y), mix(1.0, o.a, u_q.y));
}`,EDGES=`
vec2 slope(vec2 P, float n) {
  float lod = lodOf(n);
  float d = max(1.0, n);
  float tl = luma(srcLod(P + vec2(-d, -d), lod)), tc = luma(srcLod(P + vec2(0.0, -d), lod)), tr = luma(srcLod(P + vec2(d, -d), lod));
  float ml = luma(srcLod(P + vec2(-d, 0.0), lod)), mr = luma(srcLod(P + vec2(d, 0.0), lod));
  float bl = luma(srcLod(P + vec2(-d, d), lod)), bc = luma(srcLod(P + vec2(0.0, d), lod)), br = luma(srcLod(P + vec2(d, d), lod));
  return vec2((tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl), (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr));
}
`,EDGE=EDGES+`
void main() {
  vec2 P = P0();
  int k = u_kind;
  float n = max(1.0, u_size * 0.25);
  vec3 c = src(P);
  float t = luma(c);
  vec2 g = slope(P, n);
  float e = length(g);
  vec3 col = c;
  float al = 1.0;
  vec4 bg = backdrop(P);
  float line = smoothstep(0.12, 0.5, e * (0.6 + 2.4 * u_p.x));
  if (k == 0) {
    // Pencil: grey lines along the edges, slanted hatching in the darks, the tooth of the paper.
    float h1 = abs(fract(dot(P, vec2(0.7071, -0.7071)) / max(2.5 * u_px, 2.0) / 1.6) - 0.5);
    float h2 = abs(fract(dot(P, vec2(0.7071, 0.7071)) / max(2.5 * u_px, 2.0) / 1.6) - 0.5);
    float hatch = smoothstep(0.25, 0.0, h1) * smoothstep(0.62, 0.3, t) + smoothstep(0.25, 0.0, h2) * smoothstep(0.36, 0.12, t);
    float tooth = 0.75 + 0.5 * fbm(P / max(u_px, 0.5) * 0.9);
    float dark = clamp(line * 0.95 + hatch * u_p.y * 0.6, 0.0, 1.0) * mix(1.0, tooth, u_p.z);
    col = mix(bg.rgb, inkOf(c, 1.0 - t), dark);
    al = max(bg.a, dark);
  } else if (k == 1 || k == 14) {
    // Ink: black lines, and the darkest parts filled in. Line drawing: the lines alone.
    float fill = k == 1 ? smoothstep(u_p.y * 0.6 + 0.03, u_p.y * 0.6 - 0.03, t) : 0.0;
    float dark = max(smoothstep(0.35, 0.6, line), fill);
    col = mix(bg.rgb, inkOf(c, 1.0 - t), dark);
    al = max(bg.a, dark);
  } else if (k == 2 || k == 11) {
    // Comic: flat colors in a few steps, black outlines, dots in the shadows. Cartoon: no dots.
    vec3 sm = srcLod(P, lodOf(u_size * 0.4));
    float lv = max(2.0, floor(u_p.y + 0.5));
    // Steps of light, with the color kept, so skin stays skin instead of breaking into odd hues.
    float sl = luma(sm);
    float ql = (floor(sl * lv) + 0.5) / lv;
    vec3 flat_ = clamp(sm * (ql / max(sl, 0.04)), 0.0, 1.0);
    flat_ = u_cmode == 0 ? flat_ : inkOf(flat_, ql);
    if (k == 2) {
      float ds = max(4.0, u_size * 0.55);
      vec2 q = rot(0.7854) * P / ds;
      float dots = smoothstep(0.0, 0.08, length(fract(q) - 0.5) - 0.42 * sqrt(clamp(1.0 - luma(sm) * 1.6, 0.0, 1.0)));
      flat_ *= mix(1.0, 0.55 + 0.45 * dots, u_p.z);
    }
    col = mix(flat_, vec3(0.04), smoothstep(0.3, 0.6, line));
  } else if (k == 3) {
    // Neon: the edges as glowing tubes on the dark.
    vec2 g2 = slope(P, n * 3.0);
    float glow = smoothstep(0.05, 0.9, length(g2) * (0.6 + 2.4 * u_p.x));
    vec3 hue = u_cmode == 0 ? c / max(max(c.r, max(c.g, c.b)), 0.2) : inkOf(c, clamp(e * 2.0, 0.0, 1.0));
    col = bg.rgb + hue * (smoothstep(0.2, 0.7, line) * 1.3 + glow * u_p.y * 0.9) + vec3(1.0) * smoothstep(0.6, 1.0, line) * 0.5;
    al = 1.0;
  } else if (k == 4) {
    // Blueprint: white lines on blue, over a drawing grid.
    float gs = max(12.0, u_size * 3.0);
    vec2 gq = abs(fract(P / gs) - 0.5);
    vec2 gq5 = abs(fract(P / (gs * 5.0)) - 0.5);
    float grid = smoothstep(0.5 - 0.6 / gs, 0.5, max(gq.x, gq.y)) * 0.35 + smoothstep(0.5 - 0.25 / gs, 0.5, max(gq5.x, gq5.y)) * 0.5;
    col = u_paper * (0.9 + 0.2 * fbm(P / max(u_px, 0.5) * 0.02) ) + u_ink * (grid * u_p.y * 0.5 + smoothstep(0.25, 0.6, line) + u_p.z * 0.35 * t);
  } else if (k == 5) {
    // Emboss: pressed into the surface, lit from one side.
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z));
    float d = dot(g, dir) * (0.5 + 2.5 * u_p.x);
    vec3 base = mix(vec3(0.5), c, u_p.y);
    col = clamp(base + d, 0.0, 1.0);
  } else if (k == 6) {
    // Chrome: the picture's light as the shape of polished metal, mirroring a sky and a floor.
    float sm = luma(srcLod(P, lodOf(u_size * (0.3 + 1.5 * u_p.y))));
    float y = 0.5 + 0.5 * sin((sm * (1.2 + 3.0 * u_p.x) + 0.1) * TAU);
    vec3 sky = mix(vec3(0.97, 0.98, 1.0), vec3(0.2, 0.36, 0.72), smoothstep(0.5, 1.0, y));
    vec3 floor_ = mix(vec3(0.74, 0.64, 0.54), vec3(0.04, 0.035, 0.05), smoothstep(0.5, 0.05, y));
    col = mix(floor_, sky, smoothstep(0.46, 0.54, y));
    vec2 gg = slope(P, n * 2.0);
    col += smoothstep(0.25, 0.9, length(gg) * 2.0) * 0.25;
    col = mix(col, col * (c / max(luma(c), 0.1)), u_p.z);
  } else if (k == 7 || k == 8) {
    // Linocut: two colors with a rough, hand-cut edge. Stamp: the same, clean.
    float rough = k == 7 ? (fbm(P / max(u_size * 0.6, 2.0)) - 0.5) * u_p.z * 0.5 : 0.0;
    float sm = luma(srcLod(P, lodOf(u_size * 0.15 * (1.0 + 3.0 * u_q.x))));
    float on = smoothstep(u_p.y - 0.02, u_p.y + 0.02, sm + rough + line * (k == 7 ? -0.15 : 0.0) * u_p.x);
    col = mix(u_ink, bg.rgb, on);
    al = max(bg.a, 1.0 - on);
  } else if (k == 9) {
    // Photocopy: black and white, burnt out, with the toner's specks and streaks.
    float sm = luma(srcLod(P, lodOf(u_size * 0.1)));
    float v = smoothstep(u_p.y - 0.18, u_p.y + 0.18, sm - line * 0.25 * u_p.x);
    float speck = step(1.0 - 0.02 * u_p.z, hash(floor(P / max(u_px * 1.5, 1.0)) + u_q.w));
    float streak = 0.06 * u_p.z * (vnoise(vec2(P.x / max(u_px, 0.5) * 0.05, 3.0)) - 0.5);
    v = clamp(v + streak - speck * 0.8 + (hash(P + 3.0) - 0.5) * 0.12 * u_p.z, 0.0, 1.0);
    col = mix(u_ink, u_paper, v);
  } else if (k == 10) {
    // Chalk: dusty lines on a board.
    float dust = fbm(P / max(u_px, 0.5) * 0.35);
    float ch = smoothstep(0.2, 0.6, line) * (0.55 + 0.6 * dust) + u_p.y * 0.25 * t * dust;
    col = u_paper * (0.9 + 0.2 * fbm(P / max(u_px, 0.5) * 0.02)) + u_ink * ch + u_ink * 0.04 * u_p.z * dust;
  } else if (k == 12) {
    // Charcoal: soft, smudged darks and rough lines on toothy paper.
    float sm = luma(srcLod(P, lodOf(u_size * 0.5)));
    float tooth = fbm(P / max(u_px, 0.5) * 0.8);
    float dark = clamp((1.0 - sm) * (0.4 + u_p.y) * (0.55 + 0.9 * tooth) + line * 0.8, 0.0, 1.0);
    dark = smoothstep(0.15, 0.95, dark);
    col = mix(bg.rgb, u_ink, dark * (0.8 + 0.2 * u_p.z));
    al = max(bg.a, dark);
  } else {
    // X-ray: the picture turned inside out, cold, its edges glowing.
    float v = pow(1.0 - t, 1.0 + u_p.y) + line * 0.5;
    col = mix(u_paper, u_ink, clamp(v, 0.0, 1.0));
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), mix(1.0, al, u_q.y));
}`,TONE=`
uniform vec4 u_aura;       // Aura: the shape's middle (across, down, 0..1) and how far it spreads each way
uniform vec4 u_aura2;      // Aura: how far apart in light the shape and its ground are; 1 when the shape is a mask (u_shape); the mask's size
uniform vec4 u_aura3;      // Aura: how far the light spills outside the shape, how softly that ends, how deep it burns inside, how it moves (0 sways, 1 orbits, 2 pulses, 3 sweeps)
uniform vec4 u_aura4;      // Aura: how many sparks leave the lit edge
uniform sampler2D u_shape; // Aura: the subject as a mask (1 inside), found for the picture
// The mask under a blur about r pixels wide, as lumSoft reads the picture.
float shapeSoft(vec2 P, float r) {
  float k = u_aura2.z / u_res.x;
  float lod = max(0.0, log2(max(r * k, 1.0) * 0.5));
  vec2 o = vec2(max(r, 1.0) * 0.5) / u_res;
  vec2 uv = P / u_res;
  return (textureLod(u_shape, uv, lod).r * 2.0 + textureLod(u_shape, uv + o, lod).r + textureLod(u_shape, uv - o, lod).r
    + textureLod(u_shape, uv + vec2(o.x, -o.y), lod).r + textureLod(u_shape, uv + vec2(-o.x, o.y), lod).r) / 6.0;
}
// The picture's light under a blur about r pixels wide: five taps of a small copy, which is smooth
// where one tap of it shows its squares.
float lumSoft(vec2 P, float r) {
  float lod = lodOf(max(r, 1.0) * 0.5);
  vec2 o = vec2(max(r, 1.0) * 0.5);
  vec2 lo = vec2(0.5), hi = u_res - 0.5;
  return (luma(srcLod(clamp(P, lo, hi), lod)) * 2.0 + luma(srcLod(clamp(P + o, lo, hi), lod)) + luma(srcLod(clamp(P - o, lo, hi), lod))
    + luma(srcLod(clamp(P + vec2(o.x, -o.y), lo, hi), lod)) + luma(srcLod(clamp(P + vec2(-o.x, o.y), lo, hi), lod))) / 6.0;
}
vec3 hsv(float h, float s, float v) { vec3 k = abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0; return v * mix(vec3(1.0), clamp(k, 0.0, 1.0), s); }
// Light code: the distance from p to a segment, and to one of seven characters (+ = * / 2 t .)
// drawn as strokes in a cell 0..1 across and down.
float segD(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float glyphD(vec2 p, int g) {
  if (g == 0) return min(segD(p, vec2(0.5, 0.2), vec2(0.5, 0.8)), segD(p, vec2(0.2, 0.5), vec2(0.8, 0.5)));
  if (g == 1) return min(segD(p, vec2(0.2, 0.38), vec2(0.8, 0.38)), segD(p, vec2(0.2, 0.62), vec2(0.8, 0.62)));
  if (g == 2) return min(segD(p, vec2(0.5, 0.22), vec2(0.5, 0.78)), min(segD(p, vec2(0.24, 0.36), vec2(0.76, 0.64)), segD(p, vec2(0.24, 0.64), vec2(0.76, 0.36))));
  if (g == 3) return segD(p, vec2(0.3, 0.84), vec2(0.7, 0.16));
  if (g == 4) return min(min(min(segD(p, vec2(0.24, 0.3), vec2(0.38, 0.18)), segD(p, vec2(0.38, 0.18), vec2(0.62, 0.18))), min(segD(p, vec2(0.62, 0.18), vec2(0.76, 0.3)), segD(p, vec2(0.76, 0.3), vec2(0.76, 0.42)))), min(segD(p, vec2(0.76, 0.42), vec2(0.24, 0.82)), segD(p, vec2(0.24, 0.82), vec2(0.78, 0.82))));
  if (g == 5) return min(min(segD(p, vec2(0.44, 0.14), vec2(0.44, 0.72)), segD(p, vec2(0.44, 0.72), vec2(0.56, 0.82))), min(segD(p, vec2(0.56, 0.82), vec2(0.76, 0.82)), segD(p, vec2(0.2, 0.34), vec2(0.72, 0.34))));
  return length(p - vec2(0.5, 0.78)) - 0.04;
}
void main() {
  vec2 P = P0();
  int k = u_kind;
  vec3 c = src(P);
  float t = luma(c);
  vec3 col = c;
  if (k == 0) {
    float n = max(2.0, floor(u_p.x + 0.5));
    vec3 sm = mix(c, srcLod(P, lodOf(u_size * 0.3)), u_p.y);
    col = floor(sm * (n - 1.0) + 0.5) / (n - 1.0);
    col = u_cmode == 0 ? col : inkOf(col, floor(luma(sm) * (n - 1.0) + 0.5) / (n - 1.0));
  } else if (k == 1) {
    // Duotone and tritone: where the change from shadow to light falls (u_r.x).
    col = mix(u_paper, u_ink, smoothstep(0.0, 1.0, (t - u_r.x) * (1.0 + u_p.x * 3.0) + 0.5));
  } else if (k == 2) {
    float v = clamp((t - u_r.x) * (1.0 + u_p.x * 2.0) + 0.5, 0.0, 1.0);
    col = v < 0.5 ? mix(u_paper, u_ink2, v * 2.0) : mix(u_ink2, u_ink, v * 2.0 - 1.0);
  } else if (k == 3) {
    float v = clamp((t - 0.5) * (1.0 + u_p.x * 2.0) + 0.5 + u_p.y, 0.0, 1.0);
    if (u_p.z > 0.0) { float n = mix(24.0, 3.0, u_p.z); v = floor(v * n + 0.5) / n; }
    col = texture(u_map, vec2(clamp(v, 0.002, 0.998), 0.5)).rgb;
  } else if (k == 4) {
    // Night vision: green phosphor, grain, scan lines and a round lens.
    float fr = lticks(24.0);
    float v = pow(t, 0.8) * (1.0 + u_p.x) + (hash(P + fr * 17.0) - 0.5) * 0.25 * u_p.y;
    v *= 0.85 + 0.15 * sin(P.y / max(u_px * 1.5, 1.0) * PI);
    vec2 q = (P - u_res * 0.5) / (min(u_res.x, u_res.y) * 0.5);
    v *= smoothstep(1.25, 0.55, length(q)) * mix(1.0, smoothstep(1.02, 0.98, length(q)), u_p.z);
    col = u_ink * v + mix(u_ink, vec3(1.0), 0.6) * pow(clamp(v, 0.0, 1.0), 4.0) * 0.5;
  } else if (k == 5) {
    float th = u_p.x;
    col = mix(c, 1.0 - c, step(vec3(th), c));
    col = mix(vec3(luma(col)), col, 1.0 + u_p.y);
  } else if (k == 6) {
    // Infrared film: leaves turn white and pink, skies go dark.
    vec3 ir = vec3(c.g * 1.4 + c.r * 0.2, c.r * 0.6 + c.b * 0.3, c.b * 0.9 + (1.0 - c.g) * 0.2);
    ir.r += smoothstep(0.1, 0.5, c.g - max(c.r, c.b) * 0.8) * 0.6;
    col = mix(c, ir, clamp(u_p.x, 0.0, 1.0));
    col = mix(col, vec3(luma(col)) * vec3(1.05, 0.92, 0.98), u_p.y);
  } else if (k == 7 || k == 8) {
    // Cyanotype: Prussian blue on cream paper. Old print: a brown tone, faded, with dark corners.
    float tooth = fbm(P / max(u_px, 0.5) * 0.5);
    float v = clamp((t - u_r.x) * (1.0 + u_p.x) + 0.5 + (tooth - 0.5) * 0.12 * u_p.y, 0.0, 1.0);
    col = mix(u_ink, u_paper, smoothstep(0.0, 1.0, v));
    col *= 0.94 + 0.12 * fbm(P / max(u_px, 0.5) * 0.03);
    if (k == 8) { vec2 q = P / u_res - 0.5; col *= 1.0 - u_p.z * 1.4 * dot(q, q); col = mix(col, vec3(luma(col)) + (u_paper - 0.5) * 0.25, 0.25); }
  } else if (k == 9) {
    // Pop art: the picture repeated in panels, each in two loud colors of its own.
    float n = max(1.0, floor(u_p.x + 0.5));
    vec2 q = P / u_res * n;
    vec2 id = floor(q);
    vec3 cc = src(fract(q) * u_res);
    float v = smoothstep(u_p.y - 0.06, u_p.y + 0.06, luma(cc));
    float v2 = smoothstep(u_p.y + 0.18, u_p.y + 0.3, luma(cc));
    float h = hash(id + u_q.w * 3.3);
    vec3 a = hsv(h, 0.85, 0.95), b = hsv(h + 0.45 + 0.2 * hash(id + 5.0), 0.9, 0.22), d = hsv(h + 0.18, 0.5, 1.0);
    col = mix(mix(b, a, v), d, v2 * u_p.z);
  } else if (k == 10) {
    // Oil film: rainbow bands that follow the light, like petrol on water.
    float lodv = lodOf(u_size * 0.5);
    float tv = luma(srcLod(P, lodv));
    float ph = tv * (2.0 + 10.0 * u_p.x) + fbm(P / (u_size * 4.0 + 8.0)) * 2.0 * u_p.z + lturns(0.05 * u_time.z) * step(0.5, u_time.y);
    vec3 film = hsv(ph, 0.75, 1.0);
    col = mix(c, c * 0.35 + film * (0.35 + 0.65 * t), u_p.y);
  } else if (k == 11) {
    // Heat tint: straw, bronze, violet and blue, as on heated steel.
    float v = clamp(t * (0.8 + u_p.x), 0.0, 1.0);
    vec3 a = vec3(0.86, 0.72, 0.36), b = vec3(0.55, 0.25, 0.5), d = vec3(0.15, 0.3, 0.75), f = vec3(0.75, 0.85, 0.95);
    col = v < 0.33 ? mix(d, b, v * 3.0) : v < 0.66 ? mix(b, a, v * 3.0 - 1.0) : mix(a, f, v * 3.0 - 2.0);
    float brush = 0.92 + 0.16 * vnoise(vec2(P.x / max(u_px, 0.5) * 0.02, P.y / max(u_px, 0.5) * 1.2));
    col *= mix(1.0, brush, u_p.y) * (0.55 + 0.6 * t);
  } else if (k == 12) {
    // Cross process: greens and yellows pushed, blues crushed, hard contrast.
    col = vec3(smoothstep(0.0, 1.0, c.r) * 1.05, smoothstep(-0.05, 0.95, c.g) * 1.08, mix(c.b, 0.25 + c.b * 0.5, 0.75));
    col = mix(c, col, clamp(u_p.x, 0.0, 1.0));
    col = (col - 0.5) * (1.0 + u_p.y * 0.6) + 0.5;
  } else if (k == 13) {
    // Bleach bypass: silver left in the film. Muted color, deep blacks.
    vec3 mixed = mix(c, vec3(t), 0.6 * u_p.x) ;
    col = mix(mixed, mixed * mixed * (3.0 - 2.0 * mixed), u_p.y);
    col = mix(col, col * vec3(0.96, 1.0, 1.04), 0.5);
  } else if (k == 14) {
    // Two-strip color: only red-orange and blue-green, as in the first color films.
    float warm = c.r, cold = (c.g + c.b) * 0.5;
    col = vec3(warm, mix(warm, cold, 0.6), cold);
    col = mix(c, col, clamp(u_p.x, 0.0, 1.0));
    col = mix(vec3(luma(col)), col, 1.0 + u_p.y * 0.6);
  } else if (k == 15) {
    col = nearestPal(mix(c, srcLod(P, lodOf(u_size * 0.3)), u_p.y));
  } else if (k == 17) {
    // Aura: the subject as a soft, out-of-focus dark shape on a plain ground, with a light behind
    // it that melts its edge. The light is not drawn as a thing of its own: where it reaches
    // (a soft field set at the shape's edge on the side "Light from" names; u_aura is the shape's
    // middle and spread), the shape heats up from its edge inward, and the heat is shown as color:
    // nearly white where the edge meets the ground, then the light's own color, then (u_r.z) round
    // the color wheel toward violet and blue, down into the shape's dark. Away from the light the
    // shape is plain and sharper. The shape is the picture's dark parts (or its light ones, u_p.z).
    float U = min(u_res.x, u_res.y);
    float sgn = u_p.z > 0.5 ? -1.0 : 1.0;
    float th = u_r.x;
    float span = max(u_aura2.x, 0.08);
    // How deep inside the shape this point is under a blur r wide: above 0 inside, below outside,
    // in units of the difference between the shape and its ground.
    #define IN_AT(r) (u_aura2.y > 0.5 ? (shapeSoft(P, (r)) - 0.5) * 2.0 : sgn * (th - lumSoft(P, (r))) * 2.0 / span)
    // Toward the bottom everything goes further out of focus and thins to a shadow (u_q.x).
    float low = u_q.x * smoothstep(1.0 - 0.9 * u_q.x - 0.05, 1.0, P.y / u_res.y);
    float soft = u_p.w;
    // How far inside the shape this point is (below 0: how far outside), in pixels, read from the
    // shape under four blurs: each tells the distance to the edge up to its own width.
    float e1 = U * (0.004 + 0.045 * soft) * (1.0 + 7.0 * low);
    float r2 = U * 0.03, r3 = U * 0.075, r4 = U * 0.17;
    float a1 = clamp(IN_AT(e1), -1.0, 1.0) * e1;
    float a2 = clamp(IN_AT(r2), -1.0, 1.0) * r2;
    float a3 = clamp(IN_AT(r3), -1.0, 1.0) * r3;
    float a4 = clamp(IN_AT(r4), -1.0, 1.0) * r4;
    float r1 = U * 0.008, r5 = U * 0.36;
    float a0 = clamp(IN_AT(r1), -1.0, 1.0) * r1;
    float a5 = clamp(IN_AT(r5), -1.0, 1.0) * r5;
    float din = max(max(a0, a2), max(a3, a4)), dout = max(max(max(-a0, -a2), max(-a3, -a4)), -a5);
    float sd = din > dout ? din : -dout;
    float body = smoothstep(-0.9, 0.9, a1 / e1);
    // (With the photo inside it the edge sits a little in, so none of what was behind it shows.)
    body = mix(body, smoothstep(U * 0.007, U * 0.018, sd), u_r.w);
    // Where the light reaches: a wide, soft field at the shape's edge on the side it comes from.
    // It sways along the edge, breathes, and is never quite even.
    float sp = max(u_time.z, 0.0);
    // How it moves (u_aura3.w): it sways along the edge, travels once round the shape, stays and
    // swells and fades, or swings wide from one side to the other. Whole turns per loop, all four.
    int mo = int(u_aura3.w + 0.5);
    float sway = sin(lang(0.5 * sp));
    float ang = u_q.z + (mo == 1 ? lang(0.5 * sp) : mo == 3 ? 1.25 * sway : mo == 2 ? 0.0 : 0.3 * sway);
    vec2 L = vec2(cos(ang), sin(ang));
    vec2 mid = u_aura.xy * u_res;
    vec2 reach = u_aura.zw * u_res * 1.7;
    vec2 at = mid + L * reach * 0.95;
    float Rl = max(max(reach.x, reach.y) * 0.5, U * 0.12) * (0.55 + 1.1 * u_p.x) * (1.0 + 0.06 * sin(lang(1.1 * sp)));
    vec2 dd = (P - at) / Rl;
    vec2 drift = 0.35 * vec2(cos(lang(0.5 * sp)), sin(lang(0.5 * sp)));
    float wob = fbm(P / U * 2.1 + u_q.w * 3.1 + drift);
    float wob2 = fbm(P / U * 3.0 + 7.7 + u_q.w * 1.7 - drift);
    float lit = exp(-dot(dd, dd) * 0.75) * (0.78 + 0.5 * wob);
    if (mo == 2) lit *= 0.22 + 0.78 * (0.5 - 0.5 * cos(lang(0.8 * sp)));
    // (None of it where the shape has faded away below.)
    lit = clamp(lit * u_p.y * (1.0 - low / max(u_q.x, 0.001) * step(0.001, u_q.x)), 0.0, 1.0);
    // Fine lines, as on a screen, break up the places where one color turns into the next (u_r.y).
    float ln = sin(P.y * 6.2832 / max(2.0, u_size * 0.28));
    // Heat: all of the light outside the edge, falling to none some way inside the shape; the
    // stronger the light, the further in it burns.
    // A thin band along most of the lit edge; at the light's heart it burns deep into the shape.
    float heart = smoothstep(0.55, 0.98, lit);
    // (As deep as the shape is large; a thin part, an arm or a strand, keeps a thin band.)
    float thick = smoothstep(-0.35, 0.5, a4 / r4);
    float deepest = clamp(0.7 * min(reach.x, reach.y), U * 0.06, U * 0.34);
    float pen = U * (0.005 + 0.022 * lit) + deepest * u_aura3.z * heart * heart * (0.25 + 1.3 * wob2) * mix(0.15, 1.0, thick);
    // (With a glow outside, the heat is level from the edge outward, so no bright line draws the
    // outline; without one it peaks just outside the edge.)
    float glowOn = smoothstep(0.0, 0.12, u_aura3.x);
    float fall = clamp((max(sd, -0.5 * pen * (1.0 - glowOn)) + 0.5 * pen) / (1.5 * pen), 0.0, 1.0);
    float T = min(1.0, lit * 1.35) * (1.0 - pow(fall, 1.9));
    // Outside the shape the light spills on (u_aura3.x: how far), cooling a little as it goes.
    // (How far out a point is, for this, is read from the three widest blurs together: smooth,
    // with no steps where one blur hands over to the next.)
    float far = max(0.0, -(a3 + a4 + a5) / 3.0);
    float reachOut = U * (0.004 + 0.3 * u_aura3.x * (0.3 + 0.7 * lit) * (0.7 + 0.6 * wob2));
    float q = clamp(far / reachOut, 0.0, 1.0);
    float Traw = T * mix(1.0, 0.45, q * q * (3.0 - 2.0 * q));
    // Out there it never cools to the dark colors: it keeps the light's own and thins instead.
    float outside = smoothstep(0.0, U * 0.004, -sd);
    T = mix(Traw, max(Traw, 0.5), outside);
    // (Where it dies into the shape it breaks into lines and grain, not a clean edge.)
    float grit = hash(floor(P / max(1.0, u_px * 1.5))) - 0.5;
    T = clamp(T + (ln * 0.09 + grit * 0.07) * u_r.y * 2.0 * smoothstep(0.0, 0.12, T) * (1.0 - T), 0.0, 1.0);
    // Its colors, hot to cold. The cold end goes round the wheel the short way toward violet.
    vec3 light = u_ink2;
    float mx = max(light.r, max(light.g, light.b)), mn = min(light.r, min(light.g, light.b));
    float dl = mx - mn;
    float lh = dl < 0.001 ? 0.0 : (mx == light.r ? fract((light.g - light.b) / dl / 6.0) : (mx == light.g ? ((light.b - light.r) / dl + 2.0) / 6.0 : ((light.r - light.g) / dl + 4.0) / 6.0));
    float ls = mx <= 0.0 ? 0.0 : dl / mx;
    float aim = (lh > 0.5 && lh < 0.8) ? 0.9 : 0.68;
    float dh = (fract(aim - lh + 0.5) - 0.5) * u_r.z;
    vec3 base = mix(u_ink, c, u_r.w);
    vec3 c1 = hsv(lh + dh, min(1.0, ls * 1.05 + 0.1), mx * 0.5);
    vec3 c2 = hsv(lh + dh * 0.68, min(1.0, ls * 1.05), mx * 0.74);
    vec3 c3 = hsv(lh + dh * 0.34, min(1.0, ls * 1.04), mx * 0.94);
    vec3 c4 = light;
    // (The hot end goes the other way round the wheel: orange toward yellow, blue toward cyan.)
    float hotw = dh < 0.0 ? 1.0 : -1.0;
    vec3 c5 = hsv(lh + hotw * 0.065 * u_r.z, ls * 0.9, max(mx, 0.97));
    vec3 c6 = mix(hsv(lh + hotw * 0.09 * u_r.z, ls * 0.45, 1.0), vec3(1.0, 0.99, 0.96), 0.45);
    vec3 heat = mix(base, mix(base, c1, 0.5), smoothstep(0.0, 0.1, T));
    heat = mix(heat, c1, smoothstep(0.08, 0.2, T));
    heat = mix(heat, c2, smoothstep(0.18, 0.32, T));
    heat = mix(heat, c3, smoothstep(0.3, 0.46, T));
    heat = mix(heat, c4, smoothstep(0.44, 0.62, T));
    heat = mix(heat, c5, smoothstep(0.62, 0.85, T));
    heat = mix(heat, c6, smoothstep(0.87, 1.0, T));
    // The ground: a touch darker toward the corners, and hazy with light close to the lit edge.
    vec2 vg = (P - u_res * 0.5) / U;
    vec3 ground = u_paper * (1.0 - 0.07 * smoothstep(0.25, 0.95, length(vg)));
    float dark = 1.0 - smoothstep(0.15, 0.5, luma(u_paper));
    vec3 hazec = mix(vec3(1.0, 0.99, 0.97), c5, 0.2 + 0.65 * dark);
    float around = smoothstep(-U * 0.17, -U * 0.01, sd);
    // (Its far side is tinted with the light's opposite color: orange gives a breath of blue.)
    vec3 cool = hsv(lh + 0.5, 0.45, 1.0);
    hazec = mix(hazec, cool, u_r.z * 0.45 * (1.0 - dark) * smoothstep(-U * 0.02, -U * 0.09, sd));
    ground = mix(ground, hazec, clamp(lit * lit * around * (0.7 + 0.1 * dark), 0.0, 1.0) * (1.0 - low / max(u_q.x, 0.001) * step(0.001, u_q.x)));
    // The shape over it: melting outward where the light is, itself away from it.
    float outw = U * (0.006 + 0.018 * lit + 0.05 * heart);
    float melt = smoothstep(-outw, min(0.35 * pen, U * 0.02), sd);
    float a = mix(body, melt, smoothstep(0.04, 0.45, lit) * (1.0 - 0.7 * u_r.w));
    // The spill: all there at the edge where the light is, gone at its reach; its feather
    // (u_aura3.y) is how much of the way out it spends fading.
    float fromq = 1.0 - (0.12 + 0.88 * u_aura3.y);
    float spill = smoothstep(0.03, 0.4, lit) * glowOn * (1.0 - smoothstep(fromq, 1.0, q)) * (1.0 - low / max(u_q.x, 0.001) * step(0.001, u_q.x));
    spill *= mix(1.0, pow(1.0 - q, 1.5), u_aura3.y) * mix(1.0, smoothstep(0.12, 0.5, Traw), outside);
    a = max(a, spill);
    a = clamp(a + ln * 0.22 * u_r.y * a * (1.0 - a) * 4.0, 0.0, 1.0);
    a *= 1.0 - 0.82 * smoothstep(0.0, max(u_q.x, 0.001), low);
    col = mix(ground, heat, a);
    // Sparks (u_aura4.x): small lights that leave the lit edge and drift outward from the shape's
    // middle, cooling as they go. They sit in rings round the middle that move out a whole number
    // of rings per loop, each ring's sparks the same again that many rings on, so the loop closes.
    if (u_aura4.x > 0.001) {
      float gs = U * 0.02;
      float rate = 4.8 * max(sp, 0.1);
      float per = u_loop > 0.0 ? max(floor(rate * u_loop + 0.5), 1.0) : 64.0;
      float shift = u_loop > 0.0 ? u_time.x * per / u_loop : u_time.x * rate;
      vec2 rel = P - mid;
      float rr = length(rel) / gs - shift;
      float lanes = 96.0;
      float th = (atan(rel.y, rel.x) / TAU + 0.5) * lanes;
      float glint = 0.0, halo = 0.0;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 id = vec2(mod(floor(th) + float(i), lanes), mod(floor(rr) + float(j), per));
        float h = hash(id * 1.37 + u_q.w * 9.1 + 3.3);
        if (h > u_aura4.x * 0.42) continue;
        float h2 = hash(id + 17.7), h3 = hash(id.yx + 5.1);
        float tc = (floor(th) + float(i) + 0.2 + 0.6 * h2) / lanes * TAU - 3.14159265;
        float rc = (floor(rr) + float(j) + 0.2 + 0.6 * h3 + shift) * gs;
        float d = length(P - (mid + rc * vec2(cos(tc), sin(tc))));
        float size = gs * (0.1 + 0.17 * h2);
        float blink = 0.55 + 0.45 * sin(lang(2.0 * sp) * (1.0 + floor(h3 * 3.0)) + h * TAU);
        glint += smoothstep(size, size * 0.35, d) * blink;
        halo += exp(-d * d / (size * size * 9.0)) * blink;
      }
      // Only out past the lit edge, strongest close to it, gone at their reach.
      float where = smoothstep(0.06, 0.45, lit) * outside * (1.0 - smoothstep(0.0, U * 0.17, far)) * (1.0 - low / max(u_q.x, 0.001) * step(0.001, u_q.x));
      // (White over the glow; past it, pale on a dark ground and the light's deeper color on a light one.)
      vec3 sparkc = mix(mix(c3, mix(c6, c4, smoothstep(0.0, U * 0.12, far)), dark), vec3(1.0, 0.99, 0.95), smoothstep(0.25, 0.75, a));
      col = mix(col, sparkc, clamp((glint + 0.3 * halo) * where, 0.0, 1.0));
    }
    #undef IN_AT
  } else if (k == 18) {
    // Dither wave, after a reference the owner picked (a card changing state when its button is
    // pressed): from one point (u_r.xy) a soft cloud of color grows across the picture, once per
    // turn, drawn as an ordered dither on a fine grid of small squares (an LED screen): orange and
    // red at its edge, then magenta, violet and blue inside (u_p.x: how much of that, against the
    // picture's own colors), fading out behind, with stray squares ahead of it. Under it the
    // picture breaks into the same squares and its colors pull apart; behind it the picture is whole
    // again. Reveals (u_p.z): only the ground (u_paper) ahead, the picture behind.
    float U = min(u_res.x, u_res.y);
    float sp = max(u_time.z, 0.05);
    float cyc = fract(lturns(0.2 * sp));
    float wv = clamp(cyc / 0.66, 0.0, 1.0);
    float started = smoothstep(0.0, 0.06, wv);
    vec2 org = u_r.xy * u_res;
    float Dm = max(max(length(org), length(org - vec2(u_res.x, 0.0))), max(length(org - vec2(0.0, u_res.y)), length(org - u_res)));
    float W = Dm * (0.3 + 0.5 * u_p.y);
    float R = (1.0 - pow(1.0 - wv, 2.0)) * (Dm * 1.1 + W * 1.25);
    float cellp = max(4.0, u_size * 0.85);
    vec2 cid = floor(P / cellp);
    vec2 cc = (cid + 0.5) * cellp;
    vec2 f = fract(P / cellp) - 0.5;
    // A blotchy edge, not a perfect circle.
    vec2 rel = cc - org;
    float an = atan(rel.y, rel.x);
    float d = length(rel) * (1.0 + 0.07 * sin(an * 2.0 + u_q.w * 5.0) + 0.05 * sin(an * 3.0 + 1.7 + u_q.w * 3.0) + 0.04 * sin(an * 5.0 + 4.1));
    float u = (R - d) / W;
    float L = u < 0.0 ? 0.28 * pow(smoothstep(-0.4, 0.0, u), 2.0) : smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.4, 1.12, u)) + 0.04 * (1.0 - smoothstep(0.9, 1.2, u));
    L *= started;
    // Ordered (Bayer 4x4) dither: a square is lit where the light is above its cell's threshold.
    vec2 bq = mod(cid, 4.0);
    float bi = bq.y * 4.0 + bq.x;
    float th = (bi == 0.0 ? 0.0 : bi == 1.0 ? 8.0 : bi == 2.0 ? 2.0 : bi == 3.0 ? 10.0 : bi == 4.0 ? 12.0 : bi == 5.0 ? 4.0 : bi == 6.0 ? 14.0 : bi == 7.0 ? 6.0
      : bi == 8.0 ? 3.0 : bi == 9.0 ? 11.0 : bi == 10.0 ? 1.0 : bi == 11.0 ? 9.0 : bi == 12.0 ? 15.0 : bi == 13.0 ? 7.0 : bi == 14.0 ? 13.0 : 5.0);
    th = (th + 0.5) / 16.0;
    float lit = step(th, L);
    float sqm = smoothstep(0.34, 0.3, max(abs(f.x), abs(f.y)));
    // Its colors from the front inward: orange, red, magenta, violet, blue; each square nudged.
    float uc = clamp(u, 0.0, 1.0);
    float n1 = hash(cid + 3.1), n2 = hash(cid.yx + 17.3);
    float hue = uc < 0.18 ? mix(0.083, -0.014, uc / 0.18) : uc < 0.4 ? mix(-0.014, -0.106, (uc - 0.18) / 0.22) : uc < 0.65 ? mix(-0.106, -0.233, (uc - 0.4) / 0.25) : mix(-0.233, -0.35, (uc - 0.65) / 0.35);
    vec3 sc = hsv(fract(hue + (n1 - 0.5) * 0.05), n1 > 0.96 ? 0.4 : 0.78, 1.0) * (0.75 + 0.4 * n2);
    vec3 pc = srcLod(cc, lodOf(cellp));
    sc = mix(pc * 1.25, sc, u_p.x);
    // The picture: pixelated to the squares and split while the cloud is over it, whole behind.
    float over = (smoothstep(-0.3, 0.05, u) * (1.0 - smoothstep(0.7, 1.15, u))) * started;
    vec2 rad = normalize(P - org + 1e-4);
    float sh = over * cellp * 1.4;
    vec2 Q = mix(P, cc, step(0.35, over));
    vec3 pic = vec3(src(clamp(Q + rad * sh, vec2(0.5), u_res - 0.5)).r, src(Q).g, src(clamp(Q - rad * sh, vec2(0.5), u_res - 0.5)).b);
    bool reveal = u_p.z > 0.5;
    vec3 base = reveal && u < 0.9 ? mix(u_paper, pic, smoothstep(0.5, 0.9, u)) : pic;
    // (Under the cloud the picture sits back a little, so the squares read.)
    base = mix(base, base * 0.35 + u_paper * 0.3, over * 0.85);
    col = mix(base, sc, clamp(lit * sqm * (0.55 + 0.7 * min(1.0, L * 1.2)) * (0.8 + 0.4 * n2), 0.0, 1.0));
  } else if (k == 19) {
    // Light code, after a website hero the owner shared (a video): the picture far out of focus
    // and sunk into a ground color (u_ink), and a colored light that drifts and breathes over it
    // (round the point u_r.xy, size u_p.x, strength u_p.y): orange at its edge, yellow and lime
    // inside, a pale cyan where it is strongest. Only inside that light the picture turns into
    // thin characters (+ = * / 2 t .) that change all the time (u_r.z: how often), sized u_size;
    // the light's own core brightens them. Fine sparkling dust over all of it (u_r.w).
    float U = min(u_res.x, u_res.y);
    float sp = max(u_time.z, 0.0);
    // The picture: soft (detail: how far out of focus), sunk into the ground color.
    vec3 soft = srcLod(P, 3.0 + 4.5 * u_q.x);
    vec3 grd = mix(soft * mix(vec3(1.0), u_ink * 2.4, 0.45), u_ink, 0.2) * (0.45 + 0.75 * u_p.w);
    // The light: a few soft lobes round a point, carried along by a slow flow that turns once per loop.
    vec2 ctr = u_r.xy * u_res;
    vec2 flow = vec2(cos(lang(0.45 * sp)), sin(lang(0.45 * sp)));
    vec2 q = (P - ctr) / (U * (0.12 + 0.3 * u_p.x));
    float n1 = fbm(q * 0.75 + flow * 0.5 + u_q.w * 3.0);
    float n2 = fbm(q * 1.1 - flow * 0.7 + 7.0 + u_q.w);
    vec2 qw = q + (vec2(n1, n2) - 0.5) * 0.9;
    float lobe = exp(-dot(qw * vec2(0.75, 1.15), qw * vec2(0.75, 1.15)) * 1.3);
    float lobe2 = exp(-dot(qw - vec2(0.55, -0.45) - 0.2 * flow, qw - vec2(0.55, -0.45) - 0.2 * flow) * 2.6);
    // (It brightens where the picture is lighter: light seems to fall on the subject.)
    float sub = smoothstep(0.05, 0.6, luma(srcLod(P, 4.0)));
    float L = clamp((lobe * 0.9 + lobe2 * 0.55) * (0.7 + 0.45 * n1) * (0.75 + 0.5 * sub) * u_p.y * (0.9 + 0.1 * sin(lang(1.0 * sp))), 0.0, 1.4);
    // Its colors by strength: orange, yellow, lime, a pale cyan; a little bluer toward its right.
    vec3 lc = mix(vec3(0.85, 0.22, 0.18), vec3(1.0, 0.55, 0.18), smoothstep(0.05, 0.3, L));
    lc = mix(lc, vec3(1.0, 0.85, 0.3), smoothstep(0.3, 0.55, L));
    lc = mix(lc, vec3(0.72, 1.0, 0.38), smoothstep(0.55, 0.85, L));
    lc = mix(lc, vec3(0.8, 1.0, 0.95), smoothstep(0.9, 1.25, L));
    lc = mix(lc, vec3(0.45, 0.75, 1.0), smoothstep(0.2, 1.2, qw.x) * 0.45);
    float glow = smoothstep(0.02, 0.95, L);
    col = mix(grd, grd + lc * 0.8, glow * 0.95);
    col = mix(col, lc * 1.05, smoothstep(0.55, 1.2, L) * 0.35);
    // The characters: one per cell where the light is, each changing at its own moments.
    float ch = max(4.0, u_size);
    vec2 cell = vec2(ch * 0.62, ch);
    vec2 cid = floor(P / cell);
    vec2 cf = fract(P / cell);
    vec2 cc = (cid + 0.5) * cell;
    vec2 qc = (cc - ctr) / (U * (0.12 + 0.3 * u_p.x));
    float m1 = fbm(qc * 0.75 + flow * 0.5 + u_q.w * 3.0), m2 = fbm(qc * 1.1 - flow * 0.7 + 7.0 + u_q.w);
    vec2 qcw = qc + (vec2(m1, m2) - 0.5) * 0.9;
    float Lc = clamp((exp(-dot(qcw * vec2(0.75, 1.15), qcw * vec2(0.75, 1.15)) * 1.3) * 0.9 + exp(-dot(qcw - vec2(0.55, -0.45) - 0.2 * flow, qcw - vec2(0.55, -0.45) - 0.2 * flow) * 2.6) * 0.55) * (0.7 + 0.45 * m1) * (0.75 + 0.5 * smoothstep(0.05, 0.6, luma(srcLod(cc, 4.0)))) * u_p.y, 0.0, 1.4);
    float tick = lticks((2.0 + 14.0 * u_r.z) * max(sp, 0.1) * (0.6 + 0.8 * hash(cid + 0.37)));
    float hg = hash(cid + tick * 1.731 + u_q.w);
    // (More, and brighter, where the light is stronger; a few stray ones round its edge.)
    float on = step(hash(cid * 1.13 + tick * 0.21 + 5.0), smoothstep(u_p.z * 0.7, u_p.z * 0.7 + 0.35, Lc) * 0.92);
    on *= step(0.04, Lc);
    int gi = hg < 0.22 ? 2 : hg < 0.42 ? 4 : hg < 0.58 ? 1 : hg < 0.72 ? 0 : hg < 0.84 ? 5 : hg < 0.93 ? 3 : 6;
    float dg = glyphD(cf, gi) * cell.y;
    float stroke = max(0.6, ch * 0.04);
    float ga = smoothstep(stroke + 0.8, stroke - 0.2, dg) * on;
    vec3 gc = mix(vec3(0.85, 0.92, 1.0), mix(lc, vec3(1.0), 0.55), smoothstep(0.2, 0.8, Lc)) * (0.55 + 0.6 * smoothstep(0.1, 0.9, Lc));
    col = mix(col, max(col, gc), ga);
    // Dust: fine specks that blink, most in the light.
    vec2 did = floor(P / max(1.0, u_px * 2.0));
    float dh = hash(did + 17.0);
    float blink = step(0.5, hash(did + lticks(6.0 * max(sp, 0.1)) * 0.73));
    float dust = step(1.0 - (0.008 + 0.04 * glow) * u_r.w * 2.0, dh) * blink;
    col += dust * mix(vec3(0.55, 0.65, 0.8), lc, glow) * (0.35 + 0.65 * glow);
  } else {
    col = 1.0 - c;
    col = mix(col, col * vec3(0.9, 0.75, 0.6) + vec3(0.0, 0.05, 0.1), u_p.x);
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,GLITCH=`
vec3 at(vec2 P) { return src(clamp(P, vec2(0.5), u_res - 0.5)); }
void main() {
  vec2 P = P0();
  int k = u_kind;
  float sp = max(u_time.z, 0.0);
  float tick = lticks(10.0 * sp) + u_q.w * 7.0;
  float U = min(u_res.x, u_res.y);
  vec3 col;
  if (k == 0) {
    vec2 d = vec2(cos(u_q.z), sin(u_q.z)) * u_p.x * U * 0.04 * (1.0 + u_p.y * (hash1(tick) - 0.5) * 2.0);
    col = vec3(at(P + d).r, at(P).g, at(P - d).b);
  } else if (k == 1) {
    float bands = 4.0 + 40.0 * u_p.y;
    float band = floor(P.y / U * bands + hash1(tick) * 3.0);
    float on = step(1.0 - (0.15 + 0.5 * u_p.z), hash(vec2(band, tick)));
    float dx = on * (hash(vec2(band, tick + 3.0)) - 0.5) * U * 0.5 * u_p.x;
    vec2 d = vec2(U * 0.01 * u_p.x * on, 0.0);
    col = vec3(at(P + vec2(dx, 0.0) + d).r, at(P + vec2(dx, 0.0)).g, at(P + vec2(dx, 0.0) - d).b);
  } else if (k == 2) {
    // VHS: soft color that bleeds sideways, a wobble, a band of tracking noise, tape grain.
    float y = P.y / u_res.y;
    float wob = (lnoise(y * 40.0, 6.0 * sp) - 0.5) * U * 0.006 * u_p.x;
    float trackY = fract(lturns(0.13 * sp) + 0.2);
    float track = smoothstep(0.06, 0.0, abs(y - trackY)) * u_p.z;
    wob += track * (hash(vec2(floor(P.y / 2.0), tick)) - 0.5) * U * 0.08;
    vec2 Q = P + vec2(wob, 0.0);
    float lod = 1.0 + 1.5 * u_p.y;
    vec3 soft = srcLod(clamp(Q, vec2(0.5), u_res - 0.5), lod);
    float lum = luma(srcLod(clamp(Q, vec2(0.5), u_res - 0.5), 0.6));
    vec3 chroma = vec3(srcLod(clamp(Q + vec2(U * 0.006 * u_p.y, 0.0), vec2(0.5), u_res - 0.5), lod + 1.0).r, soft.g, srcLod(clamp(Q - vec2(U * 0.006 * u_p.y, 0.0), vec2(0.5), u_res - 0.5), lod + 1.0).b);
    col = chroma - luma(chroma) + lum;
    col = mix(vec3(luma(col)), col, 1.15);
    col += (hash(P + tick * 13.0) - 0.5) * 0.09 + track * (hash(vec2(floor(P.x / 3.0), floor(P.y / 2.0)) + tick) - 0.3) * 0.6;
    col *= 0.9 + 0.1 * sin(P.y / max(u_px * 1.6, 1.0) * PI);
    col = col * 0.95 + 0.03;
  } else if (k == 3) {
    // A picture tube: curved glass, scan lines, the color mask and its glow.
    vec2 uv = P / u_res * 2.0 - 1.0;
    uv *= 1.0 + u_p.z * 0.2 * dot(uv.yx * uv.yx, vec2(1.0));
    uv /= 1.0 + u_p.z * 0.1;
    vec2 Q = (uv * 0.5 + 0.5) * u_res;
    vec2 ed = smoothstep(vec2(1.0), vec2(0.985), abs(uv));
    float pitch = max(2.0, u_size * 0.5);
    vec3 c0 = srcLod(clamp(Q, vec2(0.5), u_res - 0.5), lodOf(pitch * 0.5));
    float scan = 0.5 + 0.5 * cos(Q.y / pitch * TAU);
    float m = mod(floor(Q.x / (pitch / 3.0 * 1.0)), 3.0);
    vec3 mask = m < 0.5 ? vec3(1.0, 0.3, 0.3) : m < 1.5 ? vec3(0.3, 1.0, 0.3) : vec3(0.3, 0.3, 1.0);
    col = c0 * mix(1.0, 0.3 + 0.95 * scan, u_p.x) * mix(vec3(1.0), mask * 1.75, u_p.y * 0.8);
    col += srcLod(clamp(Q, vec2(0.5), u_res - 0.5), 4.0) * 0.18;
    col *= ed.x * ed.y * (0.97 + 0.03 * sin(lang(50.0 * sp)));
  } else if (k == 4) {
    // Interlace: every other line arrives late.
    float row = floor(P.y / max(1.0, u_size * 0.25));
    float odd = mod(row, 2.0);
    float dx = (odd - 0.5) * U * 0.03 * u_p.x * (0.6 + 0.4 * sin(lang(3.0 * sp) + P.y * 0.01));
    col = at(P + vec2(dx, 0.0)) * mix(1.0, 0.55 + 0.45 * odd, u_p.y);
  } else if (k == 5) {
    // Datamosh: blocks that kept moving after the picture cut, smearing the old frame along.
    float bs = max(4.0, u_size * 2.0);
    vec2 id = floor(P / bs);
    vec3 here = srcLod((id + 0.5) * bs, lodOf(bs));
    float on = step(1.0 - u_p.y, hash(id * 0.37 + lticks(3.0 * sp) + u_q.w));
    vec2 mv = (vec2(hash(id + tick * 0.0 + 1.0), hash(id + 2.0)) - 0.5) * 2.0;
    mv = normalize(mv + vec2(0.001)) * (0.3 + luma(here)) * U * 0.12 * u_p.x * (0.5 + 0.5 * sin(lang(1.7 * sp) + hash(id) * 6.0));
    vec3 moved = at(P + mv * on);
    col = mix(at(P), mix(moved, srcLod(clamp(P + mv, vec2(0.5), u_res - 0.5), lodOf(bs * 0.5)), 0.5 * u_p.z), on);
  } else if (k == 6) {
    // Pixel sort: runs of pixels within a band of light are dragged out into streaks.
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z));
    float lo = u_p.y, hi = u_p.y + 0.25 + 0.5 * u_p.z;
    vec3 c0 = at(P);
    float l0 = luma(c0);
    col = c0;
    if (l0 > lo && l0 < hi) {
      float len = u_p.x * U * 0.35 * (0.4 + 0.6 * hash(vec2(floor(dot(P, vec2(-dir.y, dir.x)) / 2.0), 7.0)));
      vec3 best = c0;
      float bl = l0;
      for (int i = 1; i <= 16; i++) {
        vec2 Q = P - dir * len * float(i) / 16.0;
        vec3 s = at(Q);
        float l = luma(s);
        if (l < lo || l > hi) break;
        if (l > bl) { bl = l; best = s; }
      }
      col = best;
    }
  } else if (k == 7) {
    // Static: the picture lost in snow.
    float n = hash(floor(P / max(1.0, u_px * 1.5)) + tick * 17.0);
    float band = smoothstep(0.3, 0.0, abs(fract(P.y / u_res.y - lturns(0.3 * sp)) - 0.5)) * u_p.y;
    col = mix(at(P + vec2((hash(vec2(floor(P.y / 3.0), tick)) - 0.5) * U * 0.03 * u_p.z, 0.0)), vec3(n), clamp(u_p.x * (0.6 + band), 0.0, 1.0));
  } else if (k == 8) {
    // Hologram: one cold color, fine lines, a flicker, the image slipping sideways now and then.
    float slip = step(0.93, hash(vec2(floor(P.y / (U * 0.03)), tick))) * (hash(vec2(tick, 5.0)) - 0.5) * U * 0.06 * u_p.z;
    vec2 Q = P + vec2(slip, 0.0);
    float l = luma(at(Q));
    float lines = 0.6 + 0.4 * sin(P.y / max(u_px * 2.0, 1.0) * PI + lang(8.0 * sp));
    float e = length(vec2(luma(at(Q + vec2(2.0, 0.0))) - luma(at(Q - vec2(2.0, 0.0))), luma(at(Q + vec2(0.0, 2.0))) - luma(at(Q - vec2(0.0, 2.0)))));
    col = u_ink * (l * 0.9 + e * 2.0 * u_p.y) * lines * (0.9 + 0.1 * sin(lang(40.0 * sp)));
    col += vec3(at(Q + vec2(U * 0.004, 0.0)).r, 0.0, at(Q - vec2(U * 0.004, 0.0)).b) * 0.2 * u_p.x;
    col = u_paper + col;
  } else if (k == 9) {
    // Bit crush: big pixels and a handful of steps per color.
    float bs = max(2.0, u_size);
    vec3 c0 = srcLod((floor(P / bs) + 0.5) * bs, lodOf(bs));
    float n = max(2.0, floor(u_p.x + 0.5));
    float th = (hash(floor(P / bs) + tick * step(0.5, u_p.z)) - 0.5) * u_p.y;
    col = floor(c0 * (n - 1.0) + 0.5 + th) / (n - 1.0);
  } else if (k == 10) {
    // Red and cyan 3D: the two eyes' pictures a little apart, more so where it is light.
    float depth = luma(srcLod(P, lodOf(u_size)));
    float dx = U * 0.02 * u_p.x * (0.4 + u_p.y * (depth - 0.5) * 2.0);
    vec3 L = at(P + vec2(dx, 0.0)), R = at(P - vec2(dx, 0.0));
    col = vec3(luma(L) * 1.05, R.g, R.b);
    col = mix(col, vec3(L.r, R.g, R.b), u_p.z);
  } else if (k == 11) {
    // Bad TV: the picture rolls, bends and ghosts.
    float y = fract(P.y / u_res.y + lturns(0.07 * u_p.y * sp));
    float bend = sin(y * 14.0 + lang(3.0 * sp)) * U * 0.01 * u_p.x + (lnoise(y * 6.0, 2.0 * sp) - 0.5) * U * 0.04 * u_p.x;
    vec2 Q = vec2(P.x + bend, y * u_res.y);
    col = at(Q) * 0.8 + at(Q + vec2(U * 0.03 * u_p.z, 0.0)) * 0.22;
    col *= 0.88 + 0.12 * sin(P.y / max(u_px * 1.6, 1.0) * PI);
    col *= 1.0 - smoothstep(0.02, 0.0, abs(y - 0.999)) * 0.8;
    col += (hash(P + tick) - 0.5) * 0.06;
  } else if (k == 12) {
    // Broken blocks: squares of the picture misplaced, washed to one color, or shifted in hue.
    float bs = max(8.0, u_size * 3.0);
    vec2 id = floor(P / bs);
    float r = hash(id + lticks(2.0 * sp) * 3.1 + u_q.w);
    col = at(P);
    if (r < u_p.x * 0.5) {
      float kind = hash(id + 9.0);
      if (kind < 0.4) col = at(P + (vec2(hash(id + 1.0), hash(id + 2.0)) - 0.5) * bs * 8.0 * u_p.y);
      else if (kind < 0.7) col = srcLod((id + 0.5) * bs, lodOf(bs));
      else col = col.gbr * mix(1.0, 1.4, u_p.z);
    }
  } else if (k == 13) {
    // Wave bend: the lines of the picture slide along a wave.
    float w = sin(P.y / (U * (0.02 + 0.2 * u_p.y)) + lang(2.0 * sp)) + 0.5 * sin(P.y / (U * 0.013) - lang(3.0 * sp)) * u_p.z;
    vec2 Q = P + vec2(w * U * 0.04 * u_p.x, 0.0);
    col = vec3(at(Q + vec2(2.0 * u_px, 0.0)).r, at(Q).g, at(Q - vec2(2.0 * u_px, 0.0)).b);
  } else {
    // Echoes: the picture again and again behind itself, each fainter.
    vec2 d = vec2(cos(u_q.z), sin(u_q.z)) * U * 0.05 * u_p.x;
    col = vec3(0.0);
    float ws = 0.0;
    for (int i = 0; i < 6; i++) {
      float w = pow(1.0 - u_p.y * 0.5, float(i));
      vec3 s = at(P - d * float(i) * (1.0 + 0.15 * sin(lang(sp) + float(i))));
      col = max(col, s * w * (i == 0 ? vec3(1.0) : mix(vec3(1.0), vec3(1.0 - float(i) * 0.12, 0.9, 1.0 + float(i) * 0.1), u_p.z)));
      ws += w;
    }
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,WARP=CELLS+`
vec3 at(vec2 P) { return src(clamp(P, vec2(0.5), u_res - 0.5)); }
vec3 atSoft(vec2 P, float lod) { return srcLod(clamp(P, vec2(0.5), u_res - 0.5), lod); }
void main() {
  vec2 P = P0();
  int k = u_kind;
  float s = max(u_size, 2.0);
  float U = min(u_res.x, u_res.y);
  float sp = max(u_time.z, 0.0);
  vec2 C = (vec2(u_p.z, u_p.w) - 0.5) * u_res + u_res * 0.5;
  vec3 col;
  float shine = 0.0;
  if (k == 0 || k == 1) {
    // Fluted glass: upright ribs, each a little lens. Cross-reeded: ribs both ways.
    vec2 q = rot(u_q.z) * (P - u_res * 0.5);
    // Wavy ribs (u_r.z): each rib swings from side to side as it runs.
    q.x += sin(q.y / (s * 4.0)) * s * 1.6 * u_r.z;
    float fx = fract(q.x / s) - 0.5;
    float fy = k == 1 ? fract(q.y / s) - 0.5 : 0.0;
    // Round ribs, or sharp ones like a prism (u_r.w).
    vec2 bend = vec2(mix(sin(fx * PI), fx * 2.0, u_r.w), k == 1 ? mix(sin(fy * PI), fy * 2.0, u_r.w) : 0.0) * s * (0.12 + 1.3 * u_p.x);
    vec2 Q = P - rot(-u_q.z) * bend;
    float lod = u_p.y * 3.0;
    col = vec3(atSoft(Q + rot(-u_q.z) * vec2(s * 0.06 * u_p.z, 0.0), lod).r, atSoft(Q, lod).g, atSoft(Q - rot(-u_q.z) * vec2(s * 0.06 * u_p.z, 0.0), lod).b);
    shine = (pow(max(0.0, 1.0 - abs(fx + 0.28) * 5.0), 3.0) * 0.22 + (k == 1 ? pow(max(0.0, 1.0 - abs(fy + 0.28) * 5.0), 3.0) * 0.18 : 0.0)) * 2.0 * u_r.x;
    col *= max(0.0, 1.0 - (0.3 * smoothstep(0.38, 0.5, abs(fx)) + (k == 1 ? 0.25 * smoothstep(0.38, 0.5, abs(fy)) : 0.0)) * 2.0 * u_r.y);
  } else if (k == 2) {
    // Frosted glass: fine grain that scatters the picture.
    vec2 n = vec2(hash(floor(P / max(u_px, 1.0)) + u_q.w), hash(floor(P / max(u_px, 1.0)) + 7.3 + u_q.w)) - 0.5;
    vec2 n2 = vec2(vnoise(P / (s * 0.5)), vnoise(P / (s * 0.5) + 31.0)) - 0.5;
    col = atSoft(P + (n * 0.7 + n2 * 0.6) * s * 1.6 * u_p.x, 0.5 + 2.5 * u_p.y);
    col = mix(col, vec3(1.0), 0.08 * u_p.z);
  } else if (k == 3 || k == 4 || k == 15) {
    // Glass blocks: each block its own lens. Shifted tiles: each tile slides a little.
    if (k == 4) cellHex(P, s * 2.0); else cellSq(P, vec2(s * 2.0), 0.0);
    vec2 f = g_f;
    if (k == 15) {
      vec2 sh = (hash2(g_id + u_q.w * 3.1) - 0.5) * s * 2.0 * u_p.x;
      // Each tile turned a little (u_r.z), and lit a little differently (u_r.w).
      vec2 tq = g_ctr + rot((hash(g_id + u_q.w + 11.0) - 0.5) * 1.2 * u_r.z) * (P - g_ctr);
      col = at(tq + sh) * (1.0 - smoothstep(u_p.y * 0.08 + 0.01, u_p.y * 0.08, g_edge) * 0.8);
      col *= 1.0 + (hash(g_id + u_q.w + 23.0) - 0.5) * 0.7 * u_r.w;
    } else {
      // Each block's lens a little stronger or weaker than the next (u_r.z).
      float lens = u_p.x * (1.0 + (hash(g_id + u_q.w + 5.0) - 0.5) * 1.6 * u_r.z);
      vec2 Q = g_ctr + f * s * 2.0 * (1.0 - lens * 1.2 * (1.0 - dot(f, f) * 2.0));
      col = atSoft(Q, u_p.y * 2.5);
      shine = smoothstep(0.1, 0.0, g_edge) * 0.25 * u_p.z + pow(max(0.0, 1.0 - length(f + 0.22) * 3.2), 2.0) * 0.18 * u_p.z;
      col *= max(0.0, 1.0 - smoothstep(0.035, 0.0, g_edge) * 1.1 * u_r.x);
    }
  } else if (k == 5) {
    vec2 d = P - C;
    float r = length(d);
    float w = sin(r / s * TAU * 0.5 - lang(3.0 * sp));
    col = at(P + normalize(d + 1e-4) * w * s * 0.8 * u_p.x * exp(-r / U * (2.0 - 2.0 * u_p.y)));
    shine = max(w, 0.0) * 0.16 * u_p.x * u_r.y;
  } else if (k == 6 || k == 20) {
    // Water: slow swells that bend the picture. Heat haze: fine, rising.
    float sc = k == 6 ? s * 3.0 : s * 1.2;
    // The field drifts. In a loop it is two copies a loop apart, one fading into the other, so it
    // flows on and still ends where it began.
    vec2 q0 = rot(u_q.z) * P / sc;
    vec2 vel = (k == 6 ? vec2(0.25, 0.18) : vec2(0.0, 1.4)) * sp;
    vec2 q = q0 + vel * u_time.x;
    vec2 n = vec2(fbm(q), fbm(q + 19.0));
    if (u_loop > 0.0) {
      vec2 qb = q0 + vel * (u_time.x - u_loop);
      n = mix(n, vec2(fbm(qb), fbm(qb + 19.0)), clamp(u_time.x / u_loop, 0.0, 1.0));
    }
    n -= 0.5;
    float mask = k == 20 ? smoothstep(0.0, 1.0, mix(1.0, P.y / u_res.y, u_p.z)) : 1.0;
    col = at(P + n * sc * 1.4 * u_p.x * mask);
    shine = k == 6 ? smoothstep(0.18, 0.4, n.x + n.y) * 0.25 * u_p.y : 0.0;
  } else if (k == 7 || k == 8 || k == 9) {
    vec2 d = P - C;
    float R = U * (0.2 + 0.8 * u_p.y);
    // Bulge: a round area, or squashed wide or tall (u_r.x).
    vec2 sq = k == 8 ? vec2(pow(2.0, (u_r.x - 0.5) * 2.4), pow(2.0, (0.5 - u_r.x) * 2.4)) : vec2(1.0);
    float r = length(d * sq) / R;
    if (k == 7) {
      // How the turn falls off toward the edge of its reach (u_r.x).
      float a = (u_p.x - 0.5) * 12.0 * pow(max(0.0, 1.0 - r), 0.5 + 3.0 * u_r.x);
      col = at(C + rot(a) * d);
    } else if (k == 8) {
      // Inside the reach the picture is pushed out from the center (bulge) or drawn in to it (pinch).
      float e = u_p.x >= 0.5 ? 1.0 + (u_p.x - 0.5) * 3.0 : 1.0 / (1.0 + (0.5 - u_p.x) * 3.0);
      float f = r < 1.0 ? mix(1.0, pow(max(r, 1e-4), e - 1.0), smoothstep(1.0, 0.0, r)) : 1.0;
      col = at(C + d * f);
    } else {
      vec2 uv = d / (U * 0.5);
      float rr = length(uv);
      float th = atan(rr * (0.5 + 2.0 * u_p.x)) / max(rr * (0.5 + 2.0 * u_p.x), 1e-4);
      vec2 Q = C + uv * th * (1.0 + u_p.x) * U * 0.5 * pow(2.0, (0.5 - u_r.x) * 2.0);
      float inside = step(Q.x, u_res.x) * step(0.0, Q.x) * step(Q.y, u_res.y) * step(0.0, Q.y);
      col = at(Q) * inside * mix(1.0, smoothstep(1.35, 1.0, rr), u_p.y);
    }
  } else if (k == 10 || k == 11) {
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z));
    float ph = dot(P, vec2(-dir.y, dir.x)) / (s * 3.0) + 2.0 * lturns(sp);
    float w = k == 10 ? sin(ph * TAU * 0.5) : abs(fract(ph * 0.5) - 0.5) * 4.0 - 1.0;
    // A second wave across the first (u_r.z): a ripple both ways.
    float ph2 = dot(P, dir) / (s * 3.0) + 2.0 * lturns(0.7 * sp);
    float w2 = k == 10 ? sin(ph2 * TAU * 0.5) : abs(fract(ph2 * 0.5) - 0.5) * 4.0 - 1.0;
    vec2 off = (dir * w + vec2(-dir.y, dir.x) * w2 * u_r.z) * s * 2.0 * u_p.x;
    // The colors pulled apart along the wave (u_r.w).
    col = vec3(at(P + off * (1.0 + 0.6 * u_r.w)).r, at(P + off).g, at(P + off * (1.0 - 0.6 * u_r.w)).b);
  } else if (k == 12) {
    // Polar: the picture wrapped round a point, or unrolled from it.
    vec2 d = (P - C) / (U * 0.5);
    float r = length(d), th = atan(d.x, d.y) + u_q.z;
    th = mod(th + PI, TAU) - PI;
    float rr = clamp(r / (1.0 + u_p.y), 0.0, 1.0);
    // Inside out (u_r.z): the picture's top at the middle instead of round the edge.
    vec2 Q = vec2((th / TAU + 0.5) * u_res.x, mix(1.0 - rr, rr, step(0.5, u_r.z)) * u_res.y);
    col = mix(at(P), at(Q), clamp(u_p.x * 2.0, 0.0, 1.0));
  } else if (k == 13) {
    // Shatter: shards of glass, each knocked a little out of place, with bright cracks.
    cellVor(P, s * 5.0, 1.0);
    vec2 sh = (hash2(g_id + u_q.w * 5.7) - 0.5) * s * 4.0 * u_p.x;
    float ang = (hash(g_id + 3.0) - 0.5) * 0.5 * u_p.y;
    col = at(g_ctr + rot(ang) * (P - g_ctr) + sh);
    col *= 1.0 + (hash(g_id + 8.0) - 0.5) * 0.8 * u_r.x;
    float crack = smoothstep(0.006 + 0.7 / (s * 5.0), 0.0, g_edge);
    col = mix(col, vec3(1.0), crack * u_p.z * 0.7);
  } else if (k == 14) {
    // Pixel stretch: from a line across the picture, one row of pixels is pulled out to the edge.
    // Settings: where the line is (u_p.x), fray (u_p.y), how far the streaks run (u_r.x), which
    // way (u_r.y: on, back, both ways), fading back into the picture (u_r.z), a wavy line (u_r.w).
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z));
    vec2 nrm = vec2(-dir.y, dir.x);
    float side = dot(P, nrm);
    float along = dot(P - u_res * 0.5, dir);
    float span = dot(abs(dir), u_res);
    float cut = (u_p.x - 0.5) * span + sin(side / (span * 0.05) + u_q.w * 1.7) * u_r.w * span * 0.14;
    float len = (0.02 + u_r.x) * span;
    int way = int(u_r.y + 0.5);
    float dist = way == 1 ? cut - along : way == 2 ? abs(along - cut) : along - cut;
    bool streak = dist > 0.0 && dist < len;
    vec2 Q = streak ? P - dir * (along - cut) : P;
    col = at(Q + (streak ? nrm * (hash(vec2(floor(side / 3.0), 1.0 + u_q.w)) - 0.5) * s * u_p.y : vec2(0.0)));
    if (streak) col = mix(col, at(P), smoothstep(0.0, len, dist) * u_r.z);
  } else if (k == 16) {
    vec2 d = P - C;
    float n = max(2.0, floor(u_p.x + 0.5));
    // (It turns by whole wedges in a loop: a wedge on is the same picture.)
    float a = atan(d.y, d.x) + u_q.z + (TAU / n) * lturns(0.2 * sp * n / TAU) * step(0.5, u_time.y) + length(d) / U * 6.0 * u_r.z;
    float seg = TAU / n;
    a = abs(mod(a, seg) - seg * 0.5);
    vec2 Q = C + vec2(cos(a), sin(a)) * length(d) * (0.6 + 0.8 * u_p.y);
    col = at(Q);
  } else if (k == 17) {
    // Mirror: a fold (u_p.x: left to right, top to bottom, both, corner to corner) through a point
    // (C), turned (angle); the side kept (u_p.y), repeated (u_r.x times), the picture slid along
    // the fold's normal (u_r.y).
    int m = int(u_p.x + 0.5);
    float keep = u_p.y > 0.5 ? 1.0 : -1.0;
    int reps = int(max(1.0, u_r.x + 0.5));
    vec2 Q = P;
    for (int ax = 0; ax < 2; ax++) {
      bool use = ax == 0 ? (m == 0 || m == 2 || m == 3) : (m == 1 || m == 2);
      if (!use) continue;
      vec2 n = m == 3 ? normalize(vec2(u_res.y, u_res.x)) : ax == 0 ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      n = rot(u_q.z) * n;
      float d = dot(Q - C, n);
      float ext = abs(n.x) * u_res.x + abs(n.y) * u_res.y;
      float w = ext / float(2 * reps);
      float dn = reps == 1 ? keep * abs(d) : keep * (w - abs(mod(abs(d), 2.0 * w) - w));
      Q += n * (dn - d) + n * (u_r.y - 0.5) * U * 0.6 * keep;
    }
    // Past the picture's edge it folds back on itself, rather than smearing the last pixels.
    Q = u_res - abs(mod(Q, 2.0 * u_res) - u_res);
    col = at(Q);
  } else if (k == 18) {
    // Prism: the colors of the picture spread apart from a point, like light through glass.
    vec2 d = (P - C);
    col = vec3(0.0);
    vec3 wsum = vec3(0.0);
    for (int i = 0; i < 9; i++) {
      float f = float(i) / 8.0;
      vec3 w = vec3(1.0 - smoothstep(0.0, 0.6, f), 1.0 - abs(f - 0.5) * 2.2, smoothstep(0.4, 1.0, f));
      w = max(w, 0.0);
      // Spread out from the point, or all one way (u_r.z, along the angle).
      vec2 rad = d * (1.0 + (f - 0.5) * 0.35 * u_p.x);
      vec2 lin = d + vec2(cos(u_q.z), sin(u_q.z)) * (f - 0.5) * U * 0.08 * u_p.x;
      col += at(C + mix(rad, lin, u_r.z)) * w;
      wsum += w;
    }
    col /= max(wsum, vec3(1e-3));
    col += atSoft(P, 4.0) * 0.25 * u_p.y;
  } else if (k == 19) {
    // Rain on glass: drops that hold a small, upside-down picture of what is behind; the rest is misted.
    vec3 mist = atSoft(P, 2.0 + 3.0 * u_p.y);
    // (In a loop the running drops are drawn twice, a loop apart, one set fading into the other:
    // they run on and the loop still ends where it began.)
    vec3 both[2];
    int passes = u_loop > 0.0 ? 2 : 1;
    for (int pass = 0; pass < 2; pass++) {
      vec3 cp = mist * (0.9 + 0.1 * u_p.y);
      if (pass < passes) {
        float tm = (u_time.x - float(pass) * u_loop) * sp;
        for (int L = 0; L < 2; L++) {
          float sz = s * (L == 0 ? 3.2 : 1.6);
          vec2 q = P / sz + float(L) * 13.7;
          float colx = floor(q.x);
          q.y -= tm * (0.15 + 0.5 * hash(vec2(colx, 5.0 + float(L)))) * float(1 - L) ;
          vec2 id = floor(q);
          if (hash(id + u_q.w + float(L) * 3.0) > u_p.x) continue;
          vec2 ctr = id + 0.5 + (hash2(id + 4.0) - 0.5) * 0.45;
          vec2 d = (q - ctr) * vec2(1.0, 0.8);
          float rr = (0.2 + 0.2 * hash(id + 9.0)) * (0.3 + 1.4 * u_r.x);
          float r = length(d) / rr;
          if (r < 1.0) {
            vec3 dropC = at(P - d * sz * 2.2 * sqrt(1.0 - r * r));
            float spec = smoothstep(0.22, 0.08, length(d / rr - vec2(-0.35, -0.4)));
            cp = mix(cp, dropC * (1.0 - 0.3 * r * r) + spec * 0.7, smoothstep(1.0, 0.85, r));
          }
        }
      }
      both[pass] = cp;
    }
    col = passes == 2 ? mix(both[0], both[1], clamp(u_time.x / u_loop, 0.0, 1.0)) : both[0];
  } else if (k == 22) {
    // Glass wave: a band of bent glass that travels across the picture, once per turn. Under it
    // the picture is refracted along the way it travels (most at the band's two slopes), its
    // colors pulled apart a little, with a bright line where the glass begins and ends.
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z));
    vec2 rel = P - u_res * 0.5;
    float along = dot(rel, dir), across = dot(rel, vec2(-dir.y, dir.x));
    float hspan = 0.5 * (abs(dir.x) * u_res.x + abs(dir.y) * u_res.y);
    float w = U * (0.06 + 0.4 * u_p.y);
    // (Its edge is not straight: it leans and ripples, like liquid; u_r.x.)
    float wob = (sin(across / (U * 0.22) + lang(0.9 * sp)) * 0.05 + (vnoise(vec2(across / (U * 0.4), 3.0 + u_q.w)) - 0.5) * 0.14) * U * u_r.x;
    float pos = (fract(lturns(0.16 * max(sp, 0.05))) * 2.0 - 1.0) * (hspan + w * 1.4);
    float t = (along - pos - wob) / w;
    float inb = smoothstep(1.0, 0.8, abs(t));
    vec2 disp = dir * (-sin(clamp(t, -1.0, 1.0) * PI)) * w * (0.12 + 0.8 * u_p.x);
    float fr = 0.3 * u_p.z;
    float lod = 1.6 * inb * u_p.x;
    col = vec3(atSoft(P + disp * (1.0 + fr), lod).r, atSoft(P + disp, lod).g, atSoft(P + disp * (1.0 - fr), lod).b);
    col *= 1.0 + 0.07 * inb;
    shine = (pow(max(0.0, 1.0 - abs(abs(t) - 0.9) * 10.0), 2.0) * 0.45 + pow(max(0.0, 1.0 - abs(t + 0.3) * 3.5), 3.0) * 0.1) * u_r.y;
  } else {
    // Tunnel: the picture repeated inward, each copy smaller, like two mirrors facing.
    vec2 d = (P - C) / (U * 0.5);
    float r = max(abs(d.x) * (U / u_res.x), abs(d.y) * (U / u_res.y));
    float ratio = 1.25 + 2.0 * u_p.x;
    float lv = floor(log(max(r, 1e-4)) / log(ratio));
    float sc = pow(ratio, lv + 1.0);
    vec2 Q = C + rot(u_p.y * (lv + 1.0) * 0.5) * (P - C) / sc;
    col = at(Q) * max(0.0, 1.0 - 0.12 * u_r.x * abs(lv + 1.0));
  }
  col += shine;
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,BLUR=`
vec3 at(vec2 P, float lod) { return srcLod(clamp(P, vec2(0.5), u_res - 0.5), lod); }
vec3 disc(vec2 P, float rad, float lights) {
  if (rad < 0.6) return at(P, 0.0);
  vec3 sum = vec3(0.0);
  float ws = 0.0;
  float lod = max(0.0, log2(rad / 5.0));
  for (int i = 0; i < 40; i++) {
    float fi = float(i) + 0.5;
    float r = sqrt(fi / 40.0) * rad;
    float a = fi * 2.39996323;
    vec3 c = at(P + vec2(cos(a), sin(a)) * r, lod);
    float w = 1.0 + 6.0 * lights * pow(luma(c), 4.0);
    sum += c * w;
    ws += w;
  }
  return sum / ws;
}
void main() {
  vec2 P = P0();
  int k = u_kind;
  float U = min(u_res.x, u_res.y);
  float rad = u_p.x * U * 0.06;
  vec2 C = (vec2(u_p.z, u_p.w) - 0.5) * u_res + u_res * 0.5;
  // Shared: round lights in the blur (u_r.y), dark corners (u_r.z).
  float lights = u_r.y;
  vec3 col;
  if (k == 0) col = disc(P, rad, lights);
  else if (k == 1) {
    // Tilt-shift: a sharp band (u_p.y wide) through C at the angle, the blur growing over a soft
    // edge (u_r.x), more on one side than the other (u_r.w).
    vec2 dir = vec2(-sin(u_q.z), cos(u_q.z));
    float sd = dot(P - C, dir) / U;
    sd *= sd > 0.0 ? 1.0 + max(0.0, u_r.w - 0.5) * 4.0 : 1.0 + max(0.0, 0.5 - u_r.w) * 4.0;
    float d = abs(sd);
    col = disc(P, rad * smoothstep(u_p.y * 0.25, u_p.y * 0.25 + 0.02 + u_r.x * 0.6, d), lights);
    col = mix(vec3(luma(col)), col, 1.0 + 0.25 * u_q.x);
  } else if (k == 2 || k == 3) {
    // Spin and zoom: from C, with the middle kept sharp (u_r.x), bright parts streaking (lights).
    vec2 d = P - C;
    float keepMid = u_r.x > 0.001 ? smoothstep(u_r.x * 0.5, u_r.x * 0.5 + 0.25, length(d) / U) : 1.0;
    float amt = u_p.x * keepMid;
    col = vec3(0.0);
    float ws = 0.0;
    for (int i = 0; i < 28; i++) {
      float f = (float(i) + hash(P + float(i)) ) / 28.0 - 0.5;
      vec2 Q = k == 2 ? C + rot(f * amt * 0.5 * (0.3 + length(d) / U)) * d : C + d * (1.0 - f * amt * 0.5 - amt * 0.25);
      vec3 c = at(Q, 1.0);
      float w = 1.0 + 6.0 * lights * pow(luma(c), 4.0);
      col += c * w;
      ws += w;
    }
    col /= ws;
  } else if (k == 4) {
    // Motion: both ways, or trailing behind (u_p.y).
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z)) * rad * 3.0;
    col = vec3(0.0);
    float ws = 0.0;
    for (int i = 0; i < 28; i++) {
      vec3 c = at(P + dir * ((float(i) + hash(P + float(i))) / 28.0 - 0.5 * (1.0 - u_p.y)), 1.0);
      float w = 1.0 + 6.0 * lights * pow(luma(c), 4.0);
      col += c * w;
      ws += w;
    }
    col /= ws;
  } else if (k == 5) {
    // Lens blur: sharp in a spot (u_p.y, 0: nowhere) round C.
    float d = length((P - C) / U);
    col = disc(P, rad * (u_p.y > 0.001 ? smoothstep(u_p.y * 0.4, u_p.y * 0.4 + 0.02 + u_r.x * 0.55, d) : 1.0), lights);
  } else if (k == 6) {
    vec3 sharp = at(P, 0.0);
    vec3 soft = disc(P, rad * 1.5, lights);
    vec3 scr = 1.0 - (1.0 - sharp) * (1.0 - soft * u_p.y);
    col = mix(scr, soft, 0.25);
  } else {
    // Spot focus: sharp in a round or oval spot (u_r.w: wide to tall) round C, soft edge (u_r.x).
    vec2 ov = vec2(pow(2.0, (u_r.w - 0.5) * 2.0), pow(2.0, (0.5 - u_r.w) * 2.0));
    float d = length((P - C) / U * ov);
    col = disc(P, rad * smoothstep(u_p.y * 0.4, u_p.y * 0.4 + 0.02 + u_r.x * 0.55, d), lights);
  }
  col *= 1.0 - u_r.z * smoothstep(0.25, 0.95, length((P - u_res * 0.5) / u_res) * 1.3);
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,PAINT=EDGES+`
/** The picture with its small details painted away but its edges kept (Kuwahara's filter). */
vec3 kuwa(vec2 P, float rad) {
  vec3 m[4];
  float sd[4];
  float st = max(1.0, rad / 3.0);
  float lod = max(0.0, log2(st) - 0.5);
  for (int q = 0; q < 4; q++) {
    vec2 sg = vec2(q == 0 || q == 2 ? -1.0 : 1.0, q < 2 ? -1.0 : 1.0);
    vec3 sum = vec3(0.0), sq = vec3(0.0);
    for (int j = 0; j <= 3; j++) for (int i = 0; i <= 3; i++) {
      vec3 c = srcLod(clamp(P + sg * vec2(float(i), float(j)) * st, vec2(0.5), u_res - 0.5), lod);
      sum += c;
      sq += c * c;
    }
    m[q] = sum / 16.0;
    vec3 var = sq / 16.0 - m[q] * m[q];
    sd[q] = var.r + var.g + var.b;
  }
  vec3 best = m[0];
  float mn = sd[0];
  for (int q = 1; q < 4; q++) if (sd[q] < mn) { mn = sd[q]; best = m[q]; }
  return best;
}
void main() {
  vec2 P = P0();
  int k = u_kind;
  float s = max(u_size, 2.0);
  float pp = max(u_px, 0.5);
  vec3 col;
  if (k == 0 || k == 5) {
    // Oil: flat dabs with kept edges; thick paint also catches the light on its ridges.
    vec2 wob = (vec2(fbm(P / (s * 1.5)), fbm(P / (s * 1.5) + 9.0)) - 0.5) * s * u_p.y;
    col = kuwa(P + wob, s * 0.6);
    col = mix(vec3(luma(col)), col, 1.0 + 0.4 * u_p.z);
    float br = fbm(vec2(dot(P, vec2(0.9, 0.4)) / (s * 0.25), dot(P, vec2(-0.4, 0.9)) / (s * 1.6)));
    col *= 1.0 + (br - 0.5) * 0.35 * u_p.x;
    if (k == 5) {
      float e = 1.5 * pp;
      float h0 = luma(col) + br * 0.3;
      float hx = luma(kuwa(P + wob + vec2(e, 0.0), s * 0.6)) + fbm(vec2(dot(P + vec2(e, 0.0), vec2(0.9, 0.4)) / (s * 0.25), dot(P + vec2(e, 0.0), vec2(-0.4, 0.9)) / (s * 1.6))) * 0.3;
      col += (h0 - hx) * 1.3 * u_p.w;
    }
  } else if (k == 1 || k == 4) {
    // Watercolor: soft washes that pool darker at their edges, on rough paper. Gouache: flat and opaque.
    vec2 wob = (vec2(fbm(P / (s * 2.0)), fbm(P / (s * 2.0) + 9.0)) - 0.5) * s * 1.5 * u_p.y;
    vec3 base = kuwa(P + wob, s * 0.8);
    if (k == 4) {
      float n = max(3.0, floor(4.0 + 6.0 * u_p.x));
      float l = luma(base);
      col = base * ((floor(l * n) + 0.5) / n / max(l, 0.04));
      col = mix(vec3(luma(col)), col, 1.2) * (0.96 + 0.08 * fbm(P / pp * 0.25));
    } else {
      float e = length(slope(P + wob, s * 0.35));
      float tooth = fbm(P / pp * 0.45);
      vec3 wash = mix(vec3(1.0), base, 0.55 + 0.45 * u_p.x);
      wash = mix(wash, wash * wash, smoothstep(0.05, 0.6, e) * u_p.z);
      wash *= 0.9 + 0.2 * fbm(P / (s * 3.0) + 3.0);
      col = mix(wash, wash * (0.86 + 0.28 * tooth), 0.8) ;
      col = mix(u_paper * (0.93 + 0.14 * tooth), col, smoothstep(0.02, 0.2, 1.0 - luma(base) + 0.25 * u_p.x) );
    }
  } else if (k == 2 || k == 6) {
    // Pastel: soft chalky strokes dragged across rough paper. Crayon: waxy, with gaps.
    float ang = u_q.z + (fbm(P / (s * 4.0)) - 0.5) * 2.0 * u_p.z;
    vec2 dir = vec2(cos(ang), sin(ang));
    col = vec3(0.0);
    for (int i = -4; i <= 4; i++) col += srcLod(clamp(P + dir * float(i) * s * 0.2, vec2(0.5), u_res - 0.5), lodOf(s * 0.25));
    col /= 9.0;
    float grain = fbm(vec2(dot(P, dir) / (s * 1.2), dot(P, vec2(-dir.y, dir.x)) / (pp * 2.6)));
    float tooth = fbm(P / pp * 0.3);
    float need = mix(0.12, 0.72, u_p.y);
    float far = abs(luma(col) - luma(u_paper));
    float hold = smoothstep(need - 0.16, need + 0.16, grain * 0.55 + tooth * 0.45 + (far - 0.35) * 0.45 + (k == 6 ? 0.0 : 0.1));
    col = mix(vec3(luma(col)), col, 1.0 + 0.3 * u_p.x);
    col = mix(u_paper * (0.95 + 0.1 * tooth), col, hold);
  } else {
    // Paper cut: the picture in a few flat layers of paper, each casting a shadow on the one below.
    float n = max(2.0, floor(u_p.x + 0.5));
    float lod = lodOf(s * 0.6);
    float t = luma(srcLod(P, lod));
    float lv = floor(t * n);
    vec2 off = vec2(-0.6, -1.0) * s * 0.35 * u_p.y;
    float lvS = floor(luma(srcLod(clamp(P + off, vec2(0.5), u_res - 0.5), lod)) * n);
    vec3 c = srcLod(P, lodOf(s * 2.0));
    vec3 flat_ = u_cmode == 0 ? mix(vec3((lv + 0.5) / n), c / max(luma(c), 0.08) * ((lv + 0.5) / n), 0.85) : inkOf(c, (lv + 0.5) / n);
    float shadow = step(lv + 0.5, lvS) * 0.35 * u_p.y;
    col = flat_ * (1.0 - shadow) * (0.95 + 0.1 * fbm(P / pp * 0.5) * u_p.z);
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,DITHER=`
uniform sampler2D u_cpu;
uniform vec4 u_cpuInfo;    // the worked-out picture's width, height, pixel size, 1 when there is one
uniform int u_algo;
uniform float u_spread;
float bayer(vec2 c, int levels) {
  int bx = int(c.x), by = int(c.y), v = 0;
  for (int i = 0; i < 4; i++) {
    if (i >= levels) break;
    int xb = (bx >> i) & 1, yb = (by >> i) & 1;
    v = (v << 2) | (((xb ^ yb) << 1) | yb);
  }
  return (float(v) + 0.5) / pow(4.0, float(levels));
}
float thresholdAt(vec2 c) {
  int a = u_algo;
  if (a <= 3) return bayer(mod(c, 16.0), a + 1);
  if (a == 4) { vec2 f = fract(c / 6.0) - 0.5; vec2 g = fract(c / 6.0 + 0.5) - 0.5; return clamp(0.5 + (dot(g, g) - dot(f, f)) * 2.0, 0.0, 1.0); }
  if (a == 5) return fract(c.y / 4.0) + 0.125;
  if (a == 6) return fract(c.x / 4.0) + 0.125;
  if (a == 7) return fract((c.x + c.y) / 6.0) + 0.08;
  if (a == 8) return min(fract((c.x + c.y) / 6.0), fract((c.x - c.y) / 6.0)) * 2.0 + 0.08;
  if (a == 9) return fract(length(c - u_res * 0.5 / max(u_size, 1.0)) / 6.0) * 0.9 + 0.05;
  if (a == 10) { vec2 d = c - u_res * 0.5 / max(u_size, 1.0); return fract(length(d) / 8.0 - atan(d.y, d.x) / TAU) * 0.9 + 0.05; }
  if (a == 11) return mod(c.x + c.y, 2.0) * 0.5 + 0.25;
  if (a == 12) return hash(c + u_q.w * 3.3);
  if (a == 13) return fract(52.9829189 * fract(0.06711056 * c.x + 0.00583715 * c.y));
  return 0.5;
}
void main() {
  vec2 P = P0();
  if (u_cpuInfo.w > 0.5) {
    vec2 cell = floor(P / u_cpuInfo.z);
    vec3 c = texelFetch(u_cpu, ivec2(int(cell.x), int(u_cpuInfo.y - 1.0 - cell.y)), 0).rgb;
    o = vec4(mix(raw(P), c, u_q.y), 1.0);
    return;
  }
  float s = max(1.0, floor(u_size + 0.5));
  vec2 cell = floor(P / s);
  vec3 c = srcLod((cell + 0.5) * s, lodOf(s));
  float mv = int(u_time.y + 0.5) > 0 ? lticks(6.0 * u_time.z) : 0.0;
  float th = thresholdAt(cell + vec2(mv, mv * 2.0)) - 0.5;
  vec3 col;
  if (u_cmode == 1) col = luma(c) + th * u_spread > 0.5 ? u_ink : u_paper;
  else if (u_cmode == 2) {
    vec3 a, b; float t;
    nearestTwo(c, a, b, t);
    col = t * 2.0 > 0.5 + th * u_spread ? b : a;
    if (u_spread <= 0.0) col = a;
  } else if (u_cmode == 3) {
    float n = max(2.0, floor(u_p.x + 0.5));
    float v = floor(luma(c) * (n - 1.0) + 0.5 + th * u_spread) / (n - 1.0);
    col = texture(u_map, vec2(clamp(v, 0.002, 0.998), 0.5)).rgb;
  } else {
    float n = max(2.0, floor(u_p.x + 0.5));
    col = floor(c * (n - 1.0) + 0.5 + th * u_spread) / (n - 1.0);
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,FRAGS={small:SMALL,cell:CELL,shape:SHAPE,line:LINE,edge:EDGE,tone:TONE,glitch:GLITCH,warp:WARP,blur:BLUR,paint:PAINT,dither:DITHER};var canvas=null,g=null,map=null,ver=0,shown="",subs=new Set;function ensure(aspect=1){let w=aspect>=1?192:Math.max(8,Math.round(192*aspect)),h2=aspect>=1?Math.max(8,Math.round(192/aspect)):192;if(canvas&&canvas.width===w&&canvas.height===h2)return;let old=canvas;canvas=document.createElement("canvas"),canvas.width=w,canvas.height=h2,g=canvas.getContext("2d",{willReadFrequently:!0}),old&&g.drawImage(old,0,0,w,h2)}__name(ensure,"ensure");function sync(){let d=g.getImageData(0,0,canvas.width,canvas.height).data,out=new Uint8Array(canvas.width*canvas.height),any=!1;for(let i=0;i<out.length;i++)out[i]=d[i*4+3],out[i]>8&&(any=!0);map=any?{data:out,w:canvas.width,h:canvas.height,id:`p${++ver}`}:null;for(let fn of subs)fn()}__name(sync,"sync");var paintMap=__name(()=>map,"paintMap"),paint={onChange(fn){return subs.add(fn),()=>subs.delete(fn)},load(url,aspect=1){if(ensure(aspect),url===shown)return;if(shown=url,g.clearRect(0,0,canvas.width,canvas.height),!url)return sync();let img=new Image;img.onload=()=>{shown===url&&(g.clearRect(0,0,canvas.width,canvas.height),g.drawImage(img,0,0,canvas.width,canvas.height),sync())},img.onerror=()=>sync(),img.src=url},stroke(x0,y0,x1,y1,size,erase){ensure(canvas?canvas.width/canvas.height:1);let r=Math.max(1.5,size*Math.min(canvas.width,canvas.height)*.5);g.globalCompositeOperation=erase?"destination-out":"source-over",g.strokeStyle="#fff",g.fillStyle="#fff",g.lineCap="round",g.lineJoin="round",g.lineWidth=r*2,g.shadowColor="#fff",g.shadowBlur=erase?0:r*.35,g.beginPath(),g.moveTo(x0*canvas.width,y0*canvas.height),g.lineTo(x1*canvas.width+.01,y1*canvas.height+.01),g.stroke(),g.shadowBlur=0,g.globalCompositeOperation="source-over",sync()},url(){return shown=map?canvas.toDataURL("image/png"):"",shown},clear(){canvas&&(g.clearRect(0,0,canvas.width,canvas.height),shown="",sync())}};var LIB="https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2",MODEL="onnx-community/depth-anything-v2-small";var WORKER=`
import { pipeline, RawImage, env } from '${LIB}';
env.allowLocalModels = false;
let pipe = null;
async function load() {
  if (pipe) return pipe;
  const progress = (p) => {
    if (p.status === 'progress' && p.total) self.postMessage({ type: 'progress', loaded: p.loaded, total: p.total, file: p.file });
  };
  if (self.navigator && self.navigator.gpu) {
    try {
      pipe = await pipeline('depth-estimation', '${MODEL}', { device: 'webgpu', dtype: 'fp16', progress_callback: progress });
      return pipe;
    } catch (e) {
      pipe = null;
    }
  }
  pipe = await pipeline('depth-estimation', '${MODEL}', { device: 'wasm', dtype: 'q8', progress_callback: progress });
  return pipe;
}
self.onmessage = async (e) => {
  const { id, blob } = e.data;
  try {
    const p = await load();
    const img = await RawImage.fromBlob(blob);
    const out = await p(img);
    const d = out.depth;
    const data = d.channels === 1 ? d.data : d.grayscale().data;
    self.postMessage({ type: 'done', id, data, w: d.width, h: d.height });
  } catch (err) {
    self.postMessage({ type: 'error', id, message: String((err && err.message) || err) });
  }
};
`,worker=null,state={status:"none",key:"",map:null,progress:0,error:""},busy=null,queued=null,nextId=1,version=0,listeners=new Set,set=__name(patch=>{state={...state,...patch};for(let fn of listeners)fn(state)},"set"),depthState=__name(()=>state,"depthState");function onDepth(fn){return listeners.add(fn),()=>listeners.delete(fn)}__name(onDepth,"onDepth");var depthFor=__name(key=>state.status==="ready"&&state.key===key?state.map:null,"depthFor");function otsu(data){let hist=new Float64Array(256);for(let i=0;i<data.length;i++)hist[data[i]]++;let n=data.length,sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sumB=0,wB=0,best=0,at=128;for(let t=0;t<256;t++){if(wB+=hist[t],!wB)continue;let wF=n-wB;if(!wF)break;sumB+=t*hist[t];let mB=sumB/wB,mF=(sum-sumB)/wF,between=wB*wF*(mB-mF)*(mB-mF);between>best&&(best=between,at=t)}return(at+.5)/255}__name(otsu,"otsu");function start(){if(worker)return worker;let url=URL.createObjectURL(new Blob([WORKER],{type:"text/javascript"}));return worker=new Worker(url,{type:"module"}),worker.onmessage=e=>{let m=e.data;if(m.type==="progress"){set({progress:Math.min(.99,m.loaded/m.total)});return}let job=busy;if(busy=null,!(!job||m.id!==job.id)){if(m.type==="done"){let data=m.data instanceof Uint8Array?m.data:Uint8Array.from(m.data);queued||set({status:"ready",key:job.key,map:{data,w:m.w,h:m.h,auto:otsu(data),version:++version,id:`d${version}`},progress:1,error:""})}else queued||set({status:"error",key:job.key,map:null,error:m.message});queued?.blob&&run()}},worker.onerror=e=>{console.error("AI worker",e.message,e.filename,e.lineno),busy=null,queued=null,set({status:"error",map:null,error:e.message||"The AI model could not start in this browser."}),worker?.terminate(),worker=null},worker}__name(start,"start");function run(){let job=queued;queued=null,job&&(busy={id:nextId++,key:job.key},set({status:"working",key:job.key,map:null,error:""}),start().postMessage({id:busy.id,blob:job.blob}))}__name(run,"run");function requestDepth(source,key){if(state.key===key&&(state.status==="ready"||state.status==="working")||queued?.key===key||busy?.key===key||state.status==="error"&&state.key===key)return;let sw=source.videoWidth||source.naturalWidth||source.width,sh=source.videoHeight||source.naturalHeight||source.height;if(!sw||!sh)return;let k=Math.min(1,640/Math.max(sw,sh)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(sw*k)),c.height=Math.max(1,Math.round(sh*k)),c.getContext("2d").drawImage(source,0,0,c.width,c.height);let pending={key,blob:null};queued=pending,busy||set({status:"working",key,map:null,error:"",progress:state.progress}),c.toBlob(blob=>{if(queued===pending){if(!blob){queued=null,set({status:"error",key,error:"The picture could not be read."});return}pending.blob=blob,busy||run()}},"image/png")}__name(requestDepth,"requestDepth");function retryDepth(){state.status==="error"&&set({status:"none",key:"",error:""})}__name(retryDepth,"retryDepth");var LIB2="https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2",MODEL2="Xenova/slimsam-77-uniform";var WORKER2=`
import { AutoModel, AutoProcessor, RawImage, Tensor, env } from '${LIB2}';
env.allowLocalModels = false;
let model = null, processor = null, cur = null, last = null;
const post = (m, t) => self.postMessage(m, t || []);
async function load() {
  if (model) return;
  const progress = (p) => {
    if (p.status === 'progress' && p.total) post({ type: 'progress', loaded: p.loaded, total: p.total, file: p.file });
  };
  processor = await AutoProcessor.from_pretrained('${MODEL2}');
  const tries = self.navigator && self.navigator.gpu ? [['webgpu', 'fp16'], ['wasm', 'q8']] : [['wasm', 'q8']];
  let err = null;
  for (const [device, dtype] of tries) {
    try {
      model = await AutoModel.from_pretrained('${MODEL2}', { device, dtype, progress_callback: progress });
      return;
    } catch (e) {
      err = e;
      model = null;
    }
  }
  throw err;
}
async function handle(m) {
  try {
    await load();
    if (m.type === 'embed') {
      if (!cur || cur.key !== m.key) {
        const image = await RawImage.fromBlob(m.blob);
        const inputs = await processor(image);
        const emb = await model.get_image_embeddings(inputs);
        cur = { key: m.key, inputs, emb };
      }
      post({ type: 'embedded', key: m.key });
      return;
    }
    if (!cur || cur.key !== m.key) {
      post({ type: 'mask', id: m.id, stale: true });
      return;
    }
    const sz = cur.inputs.reshaped_input_sizes[0];
    const rh = Number(sz[0]), rw = Number(sz[1]);
    const pts = m.points;
    const args = { ...cur.emb };
    args.input_points = new Tensor('float32', Float32Array.from(pts.flatMap((p) => [p[0] * rw, p[1] * rh])), [1, 1, pts.length, 2]);
    args.input_labels = new Tensor('int64', BigInt64Array.from(pts.map((p) => BigInt(p[2]))), [1, 1, pts.length]);
    if (m.box) args.input_boxes = new Tensor('float32', Float32Array.from([m.box[0] * rw, m.box[1] * rh, m.box[2] * rw, m.box[3] * rh]), [1, 1, 4]);
    const out = await model(args);
    const masks = await processor.post_process_masks(out.pred_masks, cur.inputs.original_sizes, cur.inputs.reshaped_input_sizes);
    const mk = masks[0];
    const dims = mk.dims;
    const H = dims[dims.length - 2], W = dims[dims.length - 1];
    const n = dims[dims.length - 3] || 1;
    const scores = out.iou_scores.data;
    let best = 0;
    // One point says little about how much is wanted: the middle-sized mask is usually the thing
    // itself (not a part of it, nor everything round it). More points, a box: the best scored.
    if (pts.length === 1 && !m.box && n >= 3) best = 1;
    else for (let i = 1; i < n; i++) if (scores[i] > scores[best]) best = i;
    const size = W * H;
    const data = new Uint8Array(size);
    const src = mk.data;
    for (let i = 0; i < size; i++) data[i] = src[best * size + i] ? 255 : 0;
    post({ type: 'mask', id: m.id, data, w: W, h: H, score: Number(scores[best]) }, [data.buffer]);
  } catch (err) {
    post({ type: 'error', id: m.id, key: m.key, message: String((err && err.message) || err) });
  }
}
let chain = Promise.resolve();
self.onmessage = (e) => {
  chain = chain.then(() => handle(e.data));
};
`,worker2=null,embeddedKey="",nextId2=1,version2=0,listeners2=new Set,kinds={manual:{sig:"",inflight:null,queued:null,map:null,status:"none",error:""},subject:{sig:"",inflight:null,queued:null,map:null,status:"none",error:""}},progress=0,notify=__name(()=>{for(let fn of listeners2)fn(selectState())},"notify");function onSelect(fn){return listeners2.add(fn),()=>listeners2.delete(fn)}__name(onSelect,"onSelect");var selectState=__name(()=>({manual:kinds.manual,subject:kinds.subject,progress}),"selectState"),selectionMap=__name(()=>kinds.manual.status==="ready"?kinds.manual.map:null,"selectionMap");function keepFor(key){for(let k of Object.values(kinds))k.map&&k.map.key!==key&&(k.map=null,k.status="none",k.sig="")}__name(keepFor,"keepFor");var subjectMap=__name(()=>kinds.subject.status==="ready"?kinds.subject.map:null,"subjectMap"),selectUi={on:!1,kind:"select",mode:"add",brush:.12,subs:new Set,set(patch){Object.assign(this,patch);for(let fn of this.subs)fn(this)}};function parsePts(s){return s?s.split(";").map(p=>p.split(",").map(Number)).filter(p=>p.length===3&&p.every(Number.isFinite)).slice(0,40):[]}__name(parsePts,"parsePts");var formatPts=__name(pts=>pts.map(p=>`${p[0].toFixed(3)},${p[1].toFixed(3)},${p[2]?1:0}`).join(";"),"formatPts");function start2(){if(worker2)return worker2;let url=URL.createObjectURL(new Blob([WORKER2],{type:"text/javascript"}));return worker2=new Worker(url,{type:"module"}),worker2.onmessage=e=>{let m=e.data;if(m.type==="progress"){progress=Math.min(.99,m.loaded/m.total),notify();return}if(m.type==="embedded"){progress=1;return}for(let name of Object.keys(kinds)){let k=kinds[name];if(!k.inflight||k.inflight.id!==m.id)continue;let job=k.inflight;if(k.inflight=null,m.type==="mask"&&!m.stale&&job.sig===k.sig){let map2={data:m.data,w:m.w,h:m.h,id:`s${++version2}`,score:m.score,key:job.key},ok=job.check?job.check(map2):!0;k.map=ok?map2:null,k.status=ok?"ready":"fallback",k.error=""}else m.type==="error"&&job.sig===k.sig&&(k.status="error",k.error=m.message,k.map=null);k.queued&&send(name),notify()}},worker2.onerror=e=>{console.error("AI worker",e.message,e.filename,e.lineno);for(let k of Object.values(kinds))k.inflight=null,k.queued=null,k.status="error",k.error=e.message||"The AI model could not start in this browser.";worker2?.terminate(),worker2=null,embeddedKey="",notify()},worker2}__name(start2,"start");function blobOf(source){let sw=source.videoWidth||source.naturalWidth||source.width,sh=source.videoHeight||source.naturalHeight||source.height;if(!sw||!sh)return null;let k=Math.min(1,1024/Math.max(sw,sh)),c=document.createElement("canvas");return c.width=Math.max(1,Math.round(sw*k)),c.height=Math.max(1,Math.round(sh*k)),c.getContext("2d").drawImage(source,0,0,c.width,c.height),new Promise(resolve=>c.toBlob(resolve,"image/png"))}__name(blobOf,"blobOf");var embedding=null;function ensureEmbedded(source,key){if(embeddedKey===key)return Promise.resolve(!0);if(embedding?.key===key)return embedding.promise;let p=blobOf(source);if(!p)return Promise.resolve(!1);let promise=p.then(blob=>blob?(start2().postMessage({type:"embed",key,blob}),embeddedKey=key,!0):!1);return embedding={key,promise},promise}__name(ensureEmbedded,"ensureEmbedded");function send(name){let k=kinds[name],job=k.queued;k.queued=null,job&&(k.inflight={...job,id:nextId2++},start2().postMessage({type:"decode",id:k.inflight.id,key:job.key,points:job.points,box:job.box||null}))}__name(send,"send");function ask(name,source,key,job){let k=kinds[name];k.sig===job.sig&&k.status!=="error"||(k.sig=job.sig,k.status="working",k.error="",k.map=null,notify(),ensureEmbedded(source,key).then(ok=>{!ok||k.sig!==job.sig||(k.queued={...job,key},k.inflight||send(name))}))}__name(ask,"ask");function requestSelection(source,key,ptsText){let pts=parsePts(ptsText),k=kinds.manual;if(!pts.length){k.sig!==`${key}|`&&(k.sig=`${key}|`,k.status="empty",k.map=null,notify());return}ask("manual",source,key,{sig:`${key}|${ptsText}`,points:pts})}__name(requestSelection,"requestSelection");function requestSubject(source,key,depth,cut){let c=Math.round(cut*100)/100,sig=`${key}|${depth.id??depth.version}|${c}`;if(kinds.subject.sig===sig)return;let pr=subjectPrompt(depth,c);if(!pr){kinds.subject.sig=sig,kinds.subject.status="fallback",kinds.subject.map=null,notify();return}ask("subject",source,key,{sig,points:pr.points,box:pr.box,check:__name(map2=>overlap(map2,pr)>.35,"check")})}__name(requestSubject,"requestSubject");function subjectPrompt(depth,cut){let{data,w,h:h2}=depth,s=Math.max(1,Math.ceil(Math.max(w,h2)/160)),gw=Math.ceil(w/s),gh=Math.ceil(h2/s),t=cut*255,near=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)near[y*gw+x]=data[Math.min(h2-1,y*s)*w+Math.min(w-1,x*s)]>=t?1:0;let label=new Int32Array(gw*gh),stack=new Int32Array(gw*gh),best=0,bestSize=0,id=0;for(let i=0;i<near.length;i++){if(!near[i]||label[i])continue;id++;let n=0,top=0;for(stack[top++]=i,label[i]=id;top;){let j=stack[--top];n++;let x=j%gw,y=j/gw|0,nb=[x>0?j-1:-1,x<gw-1?j+1:-1,y>0?j-gw:-1,y<gh-1?j+gw:-1];for(let q of nb)q>=0&&near[q]&&!label[q]&&(label[q]=id,stack[top++]=q)}n>bestSize&&(bestSize=n,best=id)}if(!best||bestSize<gw*gh*.01||bestSize>gw*gh*.92)return null;let x0=gw,y0=gh,x1=0,y1=0,sx=0,sy=0;for(let i=0;i<label.length;i++){if(label[i]!==best)continue;let x=i%gw,y=i/gw|0;x0=Math.min(x0,x),y0=Math.min(y0,y),x1=Math.max(x1,x),y1=Math.max(y1,y),sx+=x,sy+=y}let cx=sx/bestSize,cy=sy/bestSize,pi=-1,pd=1/0;for(let i=0;i<label.length;i++){if(label[i]!==best)continue;let d=(i%gw-cx)**2+((i/gw|0)-cy)**2;d<pd&&(pd=d,pi=i)}return{box:[x0/gw,y0/gh,(x1+1)/gw,(y1+1)/gh],points:[[(pi%gw+.5)/gw,((pi/gw|0)+.5)/gh,1]],part:{label,best,gw,gh}}}__name(subjectPrompt,"subjectPrompt");function overlap(map2,pr){let{label,best,gw,gh}=pr.part,inter=0,uni=0;for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){let a=label[y*gw+x]===best,b=map2.data[Math.min(map2.h-1,Math.floor((y+.5)/gh*map2.h))*map2.w+Math.min(map2.w-1,Math.floor((x+.5)/gw*map2.w))]>127;a&&b&&inter++,(a||b)&&uni++}return uni?inter/uni:0}__name(overlap,"overlap");var FAMILIES=[{id:"text",label:"Text"},{id:"pixel",label:"Pixels"},{id:"print",label:"Print"},{id:"lines",label:"Lines"},{id:"sketch",label:"Drawing"},{id:"color",label:"Color"},{id:"glitch",label:"Glitch"},{id:"glass",label:"Glass"},{id:"blur",label:"Blur"},{id:"paint",label:"Paint"}],P=__name((n,label,min,max,hint,step)=>({k:`p${n}`,label,min,max,step:step??(max-min>20?1:.01),hint}),"P"),STYLES=[],add=__name((fam,prog,kind,id,name,set2={},ui=[],o={})=>STYLES.push({id,name,fam,prog,kind,set:set2,ui,...o}),"add"),G_UI=["size","chars","font","aspect","match","edges","scatter","cover",P(1,"Letter size",.5,1.6,"How much of its cell each letter fills"),P(2,"Lift colors",0,1,"Brighten the picture\u2019s colors so dark letters still read"),P(4,"Shade ink",0,1,"One ink, lighter where the picture is light"),P(3,"Key caps",0,1,"A key under every letter"),"colors","bg","bright","contrast","sat","amount"],G={size:14,aspect:.55,match:.5,p1:1,p2:.6,p3:0,p4:0,colorMode:"mono",ink:"#ffffff",paper:"#000000",bg:"paper",contrast:.15},text=__name((id,name,set2,o)=>add("text","glyph",0,id,name,{...G,...set2},G_UI,o),"text");text("ascii","ASCII",{chars:"standard"});text("ascii-color","Color ASCII",{chars:"standard",colorMode:"source",p2:1,bright:.15,contrast:.25,sat:1.2});text("ascii-detail","Fine ASCII",{chars:"classic",size:10,match:.75});text("ascii-edges","Edge ASCII",{chars:"standard",edges:.7,size:12});text("ascii-paper","Typed page",{chars:"classic",font:"type",ink:"#1c1a17",paper:"#f1ead9",invert:!0,size:12,match:.6});text("blocks","Blocks",{chars:"blocks",colorMode:"source",p2:.5,aspect:.6},{pro:!0});text("quadrants","Quadrants",{chars:"quadrants",match:1,size:12,colorMode:"source",p2:.9,aspect:.6});text("bars","Bars",{chars:"bars",match:.2,colorMode:"source",p2:.8},{pro:!0});text("binary","Binary",{chars:"binary",p4:.9,ink:"#e8f0ff",size:13});text("matrix","Matrix",{chars:"matrix",ink:"#3dff7a",paper:"#020603",p4:.8,anim:"rain",animAmount:.35,size:14,aspect:.7,bright:.3,contrast:.3});text("numbers","Numbers",{chars:"numeric",match:.3});text("letters","Letters",{chars:"alpha",match:.4,font:"sans",aspect:.7});text("hacker","Hacker",{chars:"hacker",ink:"#39ff14",paper:"#030803",match:.7,edges:.3});text("katakana","Katakana",{chars:"katakana",aspect:1,size:16,match:.6,colorMode:"source",p2:.8},{pro:!0});text("greek","Greek",{chars:"greek",match:.5,font:"serif",aspect:.65},{pro:!0});text("cyrillic","Cyrillic",{chars:"cyrillic",match:.5,aspect:.65},{pro:!0});text("math","Math",{chars:"math",match:.5,aspect:.7,ink:"#f4f1e8",paper:"#14301f"},{pro:!0});text("box","Box drawing",{chars:"box",match:1,aspect:.6,size:13},{pro:!0});text("arrows","Arrows",{chars:"arrows",match:.9,aspect:.9,size:16},{pro:!0});text("dotglyphs","Dot text",{chars:"dots",match:.1,aspect:.8,colorMode:"source",p2:.7});text("circles","Circles",{chars:"circles",match:.2,aspect:.9,size:15},{pro:!0});text("shapes","Shapes",{chars:"geometric",match:.6,aspect:.9,size:15,colorMode:"source",p2:.8});text("stars","Stars",{chars:"stars",match:.2,aspect:.9,size:16,ink:"#ffe9a8",paper:"#070b1f",p4:.6});text("hearts","Hearts",{chars:"hearts",match:.1,aspect:.9,size:16,ink:"#ff4d7e",paper:"#fff0f3",invert:!0},{pro:!0});text("cards","Cards",{chars:"cards",match:.2,aspect:.8,size:16,ink:"#c1121f",paper:"#f7f3e9",invert:!0},{pro:!0});text("music","Music",{chars:"music",match:.3,aspect:.8,size:16},{pro:!0});text("moon","Moon phases",{chars:"moon",aspect:1,size:20,match:0,p1:1.15},{pro:!0});text("emoji-squares","Emoji squares",{chars:"squares",aspect:1,size:18,p1:1.2,sat:1.3});text("emoji-hearts","Emoji hearts",{chars:"emojihearts",aspect:1,size:20,p1:1.15,sat:1.3},{pro:!0});text("words","Your words",{text:"HUELOOP",detail:.8,font:"sans",aspect:.75,size:16,colorMode:"source",p2:.9},{words:!0,pro:!0,ui:["size","text","font","aspect",{k:"detail",label:"Grow with light",min:0,max:1,step:.01,hint:"Letters are bigger and bolder where the picture is light"},P(1,"Letter size",.5,1.6),P(2,"Lift colors",0,1),"colors","bg","bright","contrast","sat","amount"]});text("custom","Your letters",{chars:"custom",text:" .oO0@",match:.5});text("keycaps","Key caps",{chars:"alpha",aspect:1,size:30,p3:1,p1:.62,font:"sans",colorMode:"source",match:.2,bg:"paper",paper:"#0c0c0f"},{pro:!0});var T_TAIL=["colors","bg","bright","contrast","sat","angle","amount"],TL={size:16,colorMode:"source",paper:"#0b0b0e",bg:"paper",p1:0,p2:0,p3:0,p4:0},tile=__name((kind,id,name,set2,ui,o)=>add("pixel","cell",kind,id,name,{...TL,...set2},[...ui,...T_TAIL],o),"tile");tile(0,"pixel","Pixel art",{size:10,colorMode:"palette",palette:"auto",autoN:12,p1:.6},["size",P(1,"Dither",0,1,"Mix neighboring palette colors with a fine checker"),P(2,"Grid lines",0,1)],{palette:!0,pro:!0});tile(0,"pixel-photo","Pixelate",{size:14},["size",P(2,"Grid lines",0,1)]);tile(0,"gameboy","Game Boy",{size:8,colorMode:"palette",palette:"gameboy",p1:.9,p2:.1,contrast:.1},["size",P(1,"Dither",0,1),P(2,"Grid lines",0,1)],{palette:!0});tile(0,"pico","PICO-8",{size:9,colorMode:"palette",palette:"pico8",p1:.7,sat:1.2},["size",P(1,"Dither",0,1),P(2,"Grid lines",0,1)],{palette:!0});tile(0,"c64","C64",{size:10,colorMode:"palette",palette:"c64",p1:.8,sat:1.15},["size",P(1,"Dither",0,1),P(2,"Grid lines",0,1)],{palette:!0,pro:!0});tile(1,"mosaic","Mosaic",{size:18,p1:.25,p2:.6,p3:.15,paper:"#1a1714"},["size",P(1,"Gap",0,1),P(2,"Bevel",0,1),P(3,"Round corners",0,1)]);tile(1,"tiles-round","Round tiles",{size:20,p1:.3,p2:.3,p3:1,paper:"#f2eee6"},["size",P(1,"Gap",0,1),P(2,"Bevel",0,1),P(3,"Round corners",0,1)]);tile(1,"diamonds","Diamond tiles",{size:20,p1:.2,p2:.5,p3:0,angle:45},["size",P(1,"Gap",0,1),P(2,"Bevel",0,1)],{pro:!0});tile(2,"bricks-toy","Toy bricks",{size:24,colorMode:"palette",palette:"bricks",p1:.8,p2:.8,sat:1.25},["size",P(1,"Stud light",0,1),P(2,"Stud shadow",0,1)],{palette:!0});tile(3,"hex","Hexagons",{size:20,p1:.2,p2:.4},["size",P(1,"Gap",0,1),P(2,"Light",0,1)],{pro:!0});tile(4,"triangles","Triangles",{size:22,p1:0,p2:.6},["size",P(1,"Gap",0,1),P(2,"Light",0,1)]);tile(5,"cubes","Cubes",{size:22,p1:.7,p2:.8,p3:.4},["size",P(1,"Top light",0,1),P(2,"Side shade",0,1),P(3,"Outline",0,1)],{pro:!0});tile(6,"stained","Stained glass",{size:34,p1:.9,p2:.6,p3:.5,paper:"#0a0908",sat:1.4},["size",P(1,"Uneven",0,1),P(2,"Lead",0,1),P(3,"Glass texture",0,1),"seed"],{pro:!0});tile(7,"crystals","Crystals",{size:30,p1:1,p2:.6,p3:0},["size",P(1,"Uneven",0,1),P(2,"Facet light",0,1),P(3,"Edges",0,1),"seed"],{pro:!0});tile(8,"led","LED dots",{size:14,p1:.62,p2:.7,paper:"#050506",sat:1.3},["size",P(1,"Dot size",.2,1),P(2,"Glow",0,1.5)]);tile(9,"led-rgb","LED wall",{size:15,p1:1,p2:.4,paper:"#030304"},["size",P(1,"Sub-pixels",0,1),P(2,"Glow",0,1.5)],{pro:!0});tile(10,"lcd","LCD screen",{size:9,p1:1,p2:.2,paper:"#06070a"},["size",P(1,"Sub-pixels",0,1),P(2,"Glow",0,1.5)],{pro:!0});tile(11,"stitch","Cross-stitch",{size:16,p1:.5,p2:.6,paper:"#efe7d6",colorMode:"palette",palette:"auto",autoN:16,sat:1.2},["size",P(1,"Thread",0,1),P(2,"Cloth holes",0,1)],{palette:!0});tile(12,"knit","Knit",{size:16,p1:.5,sat:1.1},["size",P(1,"Yarn",0,1)],{pro:!0});tile(13,"beads","Beads",{size:16,p1:.4,p2:.8,paper:"#f4f1ea",colorMode:"palette",palette:"auto",autoN:16,sat:1.2},["size",P(1,"Hole",0,1),P(2,"Light",0,1),{k:"p3",label:"Packing",min:0,max:1,step:1,hint:"In rows, or packed like a honeycomb"}],{palette:!0});tile(14,"balls","Balls",{size:20,p1:.6,paper:"#101014"},["size",P(1,"Shine",0,1)],{pro:!0});tile(15,"disco","Mirror ball",{size:14,p1:.6,p2:1,p3:.5,paper:"#050508",sat:1.3},["size",P(1,"Flashes",0,1),P(2,"Flash light",0,1.5),P(3,"Unevenness",0,1),"seed"],{moves:!0});tile(16,"bubbles","Bubbles",{size:44,p1:.5,p2:.9,p3:0},["size",P(1,"Bend",0,1),P(2,"Shine",0,1),P(3,"Hide the picture",0,1)],{pro:!0});tile(17,"brickwall","Brick wall",{size:14,p1:.6,p2:.7,paper:"#d8d2c6"},["size",P(1,"Mortar",0,1),P(2,"Roughness",0,1)],{pro:!0});tile(18,"scales","Scales",{size:22,p1:.8},["size",P(1,"Rim",0,1)],{pro:!0});tile(19,"specimen","Specimen",{size:30,p1:.6,paper:"#f3f0e8"},["size",P(1,"Frame",0,1)],{pro:!0});tile(20,"forms","Forms",{size:34,p1:.2,paper:"#f1ece0",colorMode:"palette",palette:"popart",sat:1.3},["size",P(1,"Gap",0,1),"seed"],{palette:!0,pro:!0});tile(21,"weave","Weave",{size:16,p1:.5},["size",P(1,"Band gap",0,1)],{pro:!0});var M_UI=["size",P(1,"Mark size",.3,1.6,"How big a mark gets where the picture is lightest"),P(2,"Smallest",0,1,"Marks never get smaller than this, so dark parts are not empty")],M_TAIL=[{k:"detail",label:"Softness",min:0,max:1,step:.01},"colors","bg","bright","contrast","sat","angle","amount"],MK={size:14,colorMode:"mono",ink:"#111111",paper:"#f2ede2",invert:!0,bg:"paper",p1:1,p2:0,p3:0,p4:0,detail:.05},mark=__name((fam,kind,id,name,set2,ui=[],o)=>add(fam,"shape",kind,id,name,{...MK,...set2},[...M_UI,...ui,...M_TAIL],o),"mark");mark("print",0,"halftone","Halftone",{angle:45,size:12,p1:1.25});mark("print",0,"halftone-color","Color halftone",{angle:30,size:12,p1:1.3,colorMode:"source",invert:!1,paper:"#0a0a0c",sat:1.3});mark("print",16,"honeycomb","Honeycomb dots",{size:14,p1:1.1},[],{pro:!0});mark("print",1,"squares","Square halftone",{size:12,angle:0,p1:1.05});mark("print",0,"newsprint","Newsprint",{angle:45,size:9,p1:1.3,ink:"#1c1a17",paper:"#e9e1cc",contrast:.2});mark("print",0,"dots-neon","Neon dots",{size:14,p1:1.1,invert:!1,colorMode:"map",map:"synth-sunset",paper:"#07030f"},[],{pro:!0});mark("print",13,"pointillism","Pointillism",{size:12,p1:1.1,p3:.5,colorMode:"source",invert:!1,paper:"#efe8d8",sat:1.4},[P(3,"Color play",0,1,"How much each dab strays from the color under it"),"seed"]);add("print","line",0,"cmyk","CMYK print",{size:10,p1:1,p2:1,paper:"#f6f2e8",angle:0,sat:1.15},["size",P(1,"Dot size",.3,1.5),P(2,"Black ink",0,1),{k:"detail",label:"Softness",min:0,max:1,step:.01},{k:"paper",label:"Paper"},"bright","contrast","sat","angle","amount"]);var LN={size:10,colorMode:"mono",ink:"#15130f",paper:"#f1ecdf",invert:!0,bg:"paper",angle:45,p1:1,p2:.5,p3:.5,p4:.5,detail:.05},L_TAIL=[{k:"detail",label:"Softness",min:0,max:1,step:.01},"colors","bg","bright","contrast","sat","angle","amount"],line=__name((fam,kind,id,name,set2,ui,o)=>add(fam,"line",kind,id,name,{...LN,...set2},[...ui,...L_TAIL],o),"line");line("print",1,"linescreen","Line screen",{size:9},["size",P(1,"Line weight",.2,1.4)]);line("print",2,"crosshatch","Crosshatch",{size:8,p1:.45,contrast:.15,p2:3,angle:35},["size",P(1,"Line weight",0,1),P(2,"Layers",1,4,"How many sets of lines build up the darks",1)]);line("print",3,"engraving","Engraving",{size:8,p1:1.05,p2:.5,p3:.5,p4:.4,angle:20,ink:"#1d2b22",paper:"#eee9d8"},["size",P(1,"Line weight",.2,1.4),P(2,"Wave",0,1),P(3,"Wave length",0,1),P(4,"Wander",0,1)],{pro:!0});line("print",13,"woodcut","Woodcut",{size:12,p1:.9,p2:.6,angle:-30,ink:"#1a1410",paper:"#eadfc6",contrast:.25},["size",P(1,"Cut weight",.2,1.4),P(2,"Roughness",0,1)],{pro:!0});line("print",9,"stipple","Stipple",{size:6,p1:1.1,p2:1,contrast:.15,angle:0},["size",P(1,"Dot size",.3,1.4),P(2,"Density",0,1),"seed"]);line("print",10,"mezzotint","Mezzotint",{size:8,p1:.5,p2:.3,invert:!1,ink:"#f0e9da",paper:"#141210",angle:0},["size",P(1,"Light",0,1),P(2,"Clumps",0,1),"seed"],{pro:!0});add("print","line",12,"riso","Risograph",{...LN,size:9,p1:1,p2:1,p3:.4,p4:.6,ink:"#1f3fbf",ink2:"#ff5a8a",paper:"#f4efe4",invert:!1,angle:15},["size",P(1,"Dark ink",.2,1.4),P(2,"Second ink",0,1.4),P(3,"Misprint",0,1,"How far the two inks sit apart"),P(4,"Grain",0,1),{k:"ink",label:"Dark ink"},{k:"ink2",label:"Second ink"},{k:"paper",label:"Paper"},"bright","contrast","angle","seed","amount"],{pro:!0});mark("print",12,"braille","Braille",{size:16,p1:1,p3:.3,invert:!1,ink:"#f4f4f0",paper:"#0b0b0d"},[P(3,"Contrast",0,1)],{pro:!0});mark("lines",9,"lines-v","Lines",{size:8,p1:1,invert:!1,ink:"#ffffff",paper:"#000000"});mark("lines",11,"lines-h","Scan lines",{size:8,p1:1,invert:!1,ink:"#ffffff",paper:"#000000"});mark("lines",10,"diagonal","Diagonal",{size:10,p1:1,invert:!1,ink:"#ffffff",paper:"#000000"});mark("lines",3,"plus","Plus signs",{size:12,p1:1,invert:!1,ink:"#ffffff",paper:"#000000"});mark("lines",4,"cross","Crosses",{size:12,p1:1,invert:!1,ink:"#ffffff",paper:"#000000"});mark("lines",2,"diamond","Diamonds",{size:12,p1:1.2,invert:!1,ink:"#ffffff",paper:"#000000"});mark("lines",5,"rings","Rings",{size:16,p1:1,invert:!1,colorMode:"source",paper:"#08080a"},[],{pro:!0});mark("lines",6,"starfield","Stars",{size:16,p1:1.1,invert:!1,ink:"#ffe9a8",paper:"#060a1c"},[],{pro:!0});mark("lines",7,"heartfield","Hearts",{size:16,p1:1,ink:"#e63962",paper:"#fff1f3"},[],{pro:!0});mark("lines",8,"trifield","Triangles",{size:14,p1:1.1,invert:!1,colorMode:"source",paper:"#0a0a0c"},[],{pro:!0});mark("lines",18,"pills","Pills",{size:14,p1:1,invert:!1,colorMode:"source",paper:"#0b0b0e",sat:1.2},[],{pro:!0});mark("lines",14,"truchet","Truchet",{size:18,p1:1},["seed"],{pro:!0});mark("lines",15,"targets","Targets",{size:22,p1:1,p3:3},[P(3,"Rings",1,6,void 0,1)],{pro:!0});mark("lines",17,"strokes","Edge strokes",{size:12,p1:1,p3:.5},[P(3,"Wander",0,3)]);line("lines",4,"ridges","Ridge lines",{size:12,p1:.5,p2:.5,p3:1,angle:0,invert:!1,ink:"#ffffff",paper:"#050505"},["size",P(1,"Line weight",.1,1.5),P(2,"Lift",0,1,"How far the light lifts each line"),P(3,"Hide lines behind",0,1)]);line("lines",8,"waves","Wave lines",{size:12,p1:.6,p2:1,p3:.3,angle:0},["size",P(1,"Line weight",.1,1.5),P(2,"Swing",0,1.5),P(3,"Wave length",0,1)]);line("lines",5,"spiral","Spiral",{size:10,p1:1,p3:.5,p4:.5,angle:0},["size",P(1,"Line weight",.2,1.4),P(3,"Center across",0,1),P(4,"Center down",0,1)]);line("lines",6,"ripples","Ring lines",{size:9,p1:1,p3:.5,p4:.5,angle:0},["size",P(1,"Line weight",.2,1.4),P(3,"Center across",0,1),P(4,"Center down",0,1)],{pro:!0});line("lines",7,"sunburst","Sunburst",{size:10,p1:1,p2:.5,p3:.5,p4:.5,angle:0},["size",P(1,"Line weight",.2,1.4),P(2,"Rays",0,1),P(3,"Center across",0,1),P(4,"Center down",0,1)],{pro:!0});line("lines",11,"contours","Contour map",{size:10,p1:.4,p2:.4,p3:.5,p4:0,invert:!1,angle:0,ink:"#1f2a1c",paper:"#eee7d4"},["size",P(1,"Line weight",0,1.5),P(2,"Lines",0,1,"How many heights are drawn"),P(3,"Smoothing",0,2),P(4,"Fill the steps",0,1)]);var TONE_UI=["bright","contrast","sat","amount"],INKS=[{k:"ink",label:"Ink"},{k:"paper",label:"Paper"}],dr=__name((kind,id,name,set2,ui,o)=>add("sketch","edge",kind,id,name,{size:12,p1:.5,p2:.5,p3:.5,p4:0,colorMode:"mono",ink:"#1b1a18",paper:"#f3eee3",bg:"paper",...set2},[...ui,...TONE_UI],o),"dr");dr(0,"pencil","Pencil",{size:10,p1:.55,p2:.6,p3:.6,ink:"#2b2a28"},["size",P(1,"Lines",0,1),P(2,"Shading",0,1),P(3,"Paper tooth",0,1),...INKS]);dr(1,"ink","Ink",{size:10,p1:.6,p2:.35,ink:"#0c0c0c"},["size",P(1,"Lines",0,1),P(2,"Fill the darks",0,1),...INKS]);dr(14,"linedraw","Line drawing",{size:9,p1:.6},["size",P(1,"Lines",0,1),...INKS]);dr(2,"comic","Comic",{size:14,p1:.6,p2:5,p3:.7,colorMode:"source",sat:1.4,contrast:.2,bright:.12},["size",P(1,"Outlines",0,1),P(2,"Color steps",2,8,void 0,1),P(3,"Dots",0,1),"colors"]);dr(11,"cartoon","Cartoon",{size:16,p1:.5,p2:6,colorMode:"source",sat:1.35,bright:.1,contrast:.1},["size",P(1,"Outlines",0,1),P(2,"Color steps",2,8,void 0,1),"colors"]);dr(3,"neon","Neon lines",{size:10,p1:.6,p2:.8,colorMode:"source",paper:"#05040a",sat:1.6},["size",P(1,"Lines",0,1),P(2,"Glow",0,1.5),"colors",{k:"paper",label:"Night"}],{pro:!0});dr(4,"blueprint","Blueprint",{size:10,p1:.6,p2:.8,p3:.3,ink:"#eaf2ff",paper:"#143a8c"},["size",P(1,"Lines",0,1),P(2,"Grid",0,1),P(3,"Tone",0,1),...INKS]);dr(5,"emboss","Emboss",{size:8,p1:.5,p2:0,angle:45},["size",P(1,"Depth",0,1),P(2,"Keep color",0,1),"angle"]);dr(6,"chrome","Chrome",{size:14,p1:.3,p2:.5,p3:0},["size",P(1,"Bands",0,1),P(2,"Smooth",0,1),P(3,"Tint from picture",0,1)],{pro:!0});dr(7,"linocut","Linocut",{size:12,p1:.5,p2:.32,p3:.7,ink:"#16223a",paper:"#efe6d2"},["size",P(2,"Threshold",.05,.95),P(3,"Roughness",0,1),P(1,"Edge bite",0,1),...INKS],{pro:!0});dr(8,"stamp","Stamp",{size:10,p2:.34,detail:.2,ink:"#b3261e",paper:"#f5efe2"},["size",P(2,"Threshold",.05,.95),{k:"detail",label:"Smooth",min:0,max:1,step:.01},...INKS]);dr(9,"photocopy","Photocopy",{size:10,p1:.6,p2:.5,p3:.6,ink:"#101010",paper:"#f4f2ec"},["size",P(2,"Threshold",.05,.95),P(1,"Edges",0,1),P(3,"Toner dirt",0,1),...INKS,"seed"],{pro:!0});dr(10,"chalk","Chalk",{size:10,p1:.6,p2:.6,p3:.5,ink:"#f4f1e6",paper:"#22382c"},["size",P(1,"Lines",0,1),P(2,"Smudge",0,1),P(3,"Dust",0,1),{k:"ink",label:"Chalk"},{k:"paper",label:"Board"}],{pro:!0});dr(12,"charcoal","Charcoal",{size:12,p1:.5,p2:.6,p3:1,ink:"#191817",paper:"#ebe5d8"},["size",P(1,"Lines",0,1),P(2,"Darkness",0,1),P(3,"Weight",0,1),...INKS],{pro:!0});dr(13,"xray","X-ray",{size:8,p1:.4,p2:.4,ink:"#cfeaff",paper:"#020810"},["size",P(1,"Edges",0,1),P(2,"Depth",0,1.5),{k:"ink",label:"Light"},{k:"paper",label:"Dark"}],{pro:!0});var tn=__name((kind,id,name,set2,ui,o)=>add("color","tone",kind,id,name,{size:12,p1:.5,p2:.5,p3:.5,p4:0,p5:.5,...set2},[...ui,...TONE_UI],o),"tn"),MID=P(5,"Midpoint",.15,.85,"Where shadow turns to light: lower for more light color, higher for more shadow");tn(0,"posterize","Posterize",{p1:4,p2:.3},[P(1,"Steps",2,10,"How many steps of each color are left",1),P(2,"Smooth",0,1),"size","colors"]);tn(1,"duotone","Duotone",{p1:.2,ink:"#ffe45c",paper:"#2a1f6b"},[P(1,"Contrast",0,1),MID,{k:"paper",label:"Shadows"},{k:"ink",label:"Lights"}]);tn(2,"tritone","Tritone",{p1:.2,ink:"#ffe9c7",ink2:"#e2466b",paper:"#191a4d"},[P(1,"Contrast",0,1),MID,{k:"paper",label:"Shadows"},{k:"ink2",label:"Middle"},{k:"ink",label:"Lights"}]);tn(3,"gradmap","Gradient map",{p1:.1,p2:0,p3:0,colorMode:"map",map:"synth-sunset"},["map",P(1,"Contrast",0,1),P(2,"Shift",-.5,.5),P(3,"Steps",0,1,"Smooth, or in bands")]);tn(3,"thermal","Thermal",{p1:.3,p2:0,p3:0,colorMode:"map",map:"ironbow"},["map",P(1,"Contrast",0,1),P(2,"Shift",-.5,.5),P(3,"Steps",0,1)]);tn(4,"nightvision","Night vision",{p1:.4,p2:.6,p3:1,ink:"#1aff40"},[P(1,"Gain",0,1.5),P(2,"Grain",0,1),P(3,"Round lens",0,1),{k:"ink",label:"Screen color"}],{moves:!0});tn(5,"solarize","Solarize",{p1:.5,p2:0},[P(1,"Turning point",.1,.9),P(2,"Color",-1,1)]);tn(6,"infrared","Infrared",{p1:1,p2:0},[P(1,"Amount",0,1),P(2,"Black and white",0,1)],{pro:!0});tn(7,"cyanotype","Cyanotype",{p1:.4,p2:.6,ink:"#0b2a5c",paper:"#efe9d8"},[P(1,"Contrast",0,1.5),MID,P(2,"Paper",0,1),{k:"ink",label:"Blue"},{k:"paper",label:"Paper"}]);tn(8,"oldprint","Old print",{p1:.2,p2:.6,p3:.6,ink:"#2a1a0e",paper:"#e9d7b2"},[P(1,"Contrast",0,1.5),MID,P(2,"Paper",0,1),P(3,"Dark corners",0,1),{k:"ink",label:"Tone"},{k:"paper",label:"Paper"}]);tn(9,"popart","Pop art",{p1:2,p2:.42,p3:.8,contrast:.2},[P(1,"Panels",1,4,"How many times the picture repeats across",1),P(2,"Threshold",.1,.8),P(3,"Third color",0,1),"seed"],{pro:!0});tn(10,"oilfilm","Oil film",{p1:.4,p2:.8,p3:.5},[P(1,"Bands",0,1),P(2,"Amount",0,1),P(3,"Swirl",0,1),"size"],{pro:!0});tn(11,"heattint","Heat tint",{p1:.3,p2:.7},[P(1,"Heat",0,1),P(2,"Brushed metal",0,1)],{pro:!0});tn(12,"crossprocess","Cross process",{p1:1,p2:.5},[P(1,"Amount",0,1),P(2,"Contrast",0,1)]);tn(13,"bleach","Bleach bypass",{p1:.8,p2:.8},[P(1,"Silver",0,1),P(2,"Contrast",0,1)]);tn(14,"twostrip","Two-strip color",{p1:1,p2:.4},[P(1,"Amount",0,1),P(2,"Color",0,1)],{pro:!0});tn(15,"palettize","Palette",{p2:.2,colorMode:"palette",palette:"sweetie"},["palette",P(2,"Smooth",0,1),"size"],{palette:!0});tn(16,"negative","Negative",{p1:0},[P(1,"Film base",0,1,"The orange cast of a real color negative")],{pro:!0});tn(19,"lightcode","Light code",{size:34,p1:.55,p2:1,p3:.5,p4:.75,p5:.42,p6:.36,p7:.5,p8:.5,detail:.85,ink:"#0b2142",animSpeed:.6},[{k:"size",label:"Character size",min:8,max:60,step:.5},P(5,"Light across",0,1,"Where the light falls: put it on the face or the subject"),P(6,"Light down",0,1),P(1,"Light size",0,1.5),P(2,"Light",0,1.5,"How strong the light is: stronger shows more characters"),P(3,"Fewer characters",0,1,"How strong the light must be to show characters"),P(7,"Flicker",0,1,"How often the characters change"),P(8,"Dust",0,1),{k:"detail",label:"Out of focus",min:0,max:1,step:.01},P(4,"Picture",0,1,"How much of your picture shows under the light"),{k:"ink",label:"Ground"},{k:"animSpeed",label:"Speed",min:0,max:4,step:.05}],{moves:!0});tn(18,"ditherwave","Dither wave",{size:18,p1:1,p2:.32,p3:0,p5:.5,p6:.85,paper:"#07080c",animSpeed:1},[{k:"size",label:"Dot size",min:4,max:60,step:.5},P(2,"Ring width",0,1),P(1,"Rainbow",0,1,"At 0 the dots keep the picture\u2019s own colors"),{k:"p3",label:"The wave",min:0,max:1,step:1,options:["Passes over","Reveals"],hint:"Reveals: only the background ahead of the ring, your picture behind it"},P(5,"Starts from across",0,1,"Where the ring starts, as a pressed button would be"),P(6,"Starts from down",0,1),{k:"paper",label:"Background"},{k:"animSpeed",label:"Speed",min:.1,max:4,step:.05}],{moves:!0});var AURA_COLORS=[["Amber","#ff7a1a","#d6d9dc","#0b0c12"],["Ember","#ff3b1f","#e9e3db","#120a08"],["Rose","#ff3f8e","#e6dfe2","#100a10"],["Violet","#8b5cff","#dcdbe4","#0b0a14"],["Cobalt","#2f5bff","#d9dde3","#080a14"],["Mint","#1fd6a0","#dbe2de","#08110f"],["Night blue","#3f6dff","#08090f","#000000"],["Ice","#4fc3ff","#0a0d12","#000000"],["Sunset","#ff7a1a","#0c0a09","#000000"],["Magenta","#ff3fa0","#0d0810","#000000"],["Gold","#ffc23d","#0d0b07","#000000"],["Moon","#e9edf2","#0a0a0c","#000000"]].map(([name,ink2,paper,ink])=>({name,set:{ink2,paper,ink}}));tn(17,"aura","Aura",{size:12,p1:1,p2:1,p3:0,p4:.15,p5:.5,p6:.5,p7:1,p8:0,p9:.35,p10:.6,p11:1,p12:0,p13:0,detail:.3,angle:-110,ink:"#0b0c12",ink2:"#ff7a1a",paper:"#d6d9dc",animSpeed:.5},[{looks:AURA_COLORS,label:"Colors"},{k:"p3",label:"The shape is",min:0,max:2,step:1,options:["The subject","The dark parts","The light parts"],hint:"The subject is found by an AI model in your browser (it downloads once). Until it is ready, and on a video, the picture\u2019s light and dark are used"},P(5,"How much is shape",0,1,"Move the line between the shape and what is behind it"),P(4,"Soft edge",0,1,"How far out of focus the shape is"),{k:"angle",label:"Light from",min:-180,max:180,step:1,hint:"The side of the shape the light comes round: \u221290 is the top, 0 the right, 180 the left"},P(1,"Light size",0,1.5,"How much of the shape\u2019s edge the light reaches"),P(2,"Light",0,1.5,"How strong it is: stronger burns deeper into the shape"),{k:"ink2",label:"Light color"},{k:"p12",label:"The light",min:0,max:3,step:1,options:["Sways","Orbits","Pulses","Sweeps"],hint:"How the light moves with Motion on: it sways along the edge, travels once round the subject, swells and fades in place, or swings from one side to the other"},P(13,"Sparks",0,1,"Small lights that leave the lit edge and drift away. At 0 there are none"),P(9,"Glow outside",0,1,"How far the light spills out past the shape. At 0 it stays inside the outline"),P(10,"Feather",0,1,"How softly the glow outside fades out: low ends it sooner and firmer, high lets it trail off"),P(11,"Burn inside",0,1.5,"How deep the light eats into the shape at its heart. At 0 only a thin band along the edge is lit"),P(7,"Rainbow",0,1,"How far the light\u2019s color travels round the color wheel as it dies into the shape: orange through red and violet to blue. At 0 it stays one color"),{k:"detail",label:"Fade below",min:0,max:1,step:.01,hint:"The shape goes out of focus and thins to a shadow toward the bottom"},P(6,"Lines",0,1,"Fine screen lines and grit where the light dies into the shape"),"size",P(8,"Show the picture",0,1,"Your photo inside the shape, in place of one color"),{k:"ink",label:"Shape"},{k:"paper",label:"Background"},{k:"animSpeed",label:"Speed",min:0,max:4,step:.05}],{moves:!0});var gl=__name((kind,id,name,set2,ui,o)=>add("glitch","glitch",kind,id,name,{size:12,p1:.5,p2:.5,p3:.5,p4:0,animSpeed:1,...set2},[...ui,{k:"animSpeed",label:"Speed",min:0,max:4,step:.05},"seed",...TONE_UI],{moves:!0,...o}),"gl");gl(0,"rgbsplit","RGB split",{p1:.4,p2:.3,angle:0},[P(1,"Amount",0,1.5),P(2,"Shake",0,1),"angle"]);gl(1,"slices","Slices",{p1:.4,p2:.4,p3:.4},[P(1,"Shift",0,1),P(2,"Thin slices",0,1),P(3,"How many",0,1)]);gl(2,"vhs","VHS",{p1:.6,p2:.6,p3:.8},[P(1,"Wobble",0,1.5),P(2,"Color bleed",0,1),P(3,"Tracking",0,1)]);gl(3,"tube","Picture tube",{size:8,p1:.7,p2:.6,p3:.5},["size",P(1,"Scan lines",0,1),P(2,"Color mask",0,1),P(3,"Curve",0,1)]);gl(4,"interlace","Interlace",{size:8,p1:.4,p2:.4},["size",P(1,"Slip",0,1),P(2,"Dark lines",0,1)],{pro:!0});gl(5,"datamosh","Datamosh",{size:12,p1:.6,p2:.5,p3:.5},["size",P(1,"Drift",0,1.5),P(2,"How much",0,1),P(3,"Smear",0,1)],{pro:!0});gl(6,"pixelsort","Pixel sort",{p1:.6,p2:.35,p3:.4,angle:90},[P(1,"Streak length",0,1.5),P(2,"From this dark",0,.9),P(3,"Range",0,1),"angle"],{pro:!0,moves:!1});gl(7,"static","Static",{p1:.35,p2:.5,p3:.4},[P(1,"Snow",0,1),P(2,"Rolling band",0,1),P(3,"Tearing",0,1)]);gl(8,"hologram","Hologram",{p1:.6,p2:.6,p3:.6,ink:"#42e8ff",paper:"#01060d"},[P(1,"Color fringe",0,1),P(2,"Edges",0,1),P(3,"Slips",0,1),{k:"ink",label:"Light"},{k:"paper",label:"Dark"}],{pro:!0});gl(9,"bitcrush","Bit crush",{size:10,p1:3,p2:.4,p3:0},["size",P(1,"Steps",2,8,void 0,1),P(2,"Noise",0,1),P(3,"Noise moves",0,1,void 0,1)]);gl(10,"anaglyph","3D glasses",{size:24,p1:.5,p2:.5,p3:.4},[P(1,"Depth",0,1.5),P(2,"From the light",0,1),P(3,"Keep reds",0,1),"size"],{moves:!1});gl(11,"badtv","Bad TV",{p1:.5,p2:.3,p3:.4},[P(1,"Bend",0,1.5),P(2,"Roll",0,1),P(3,"Ghost",0,1)]);gl(12,"brokenblocks","Broken blocks",{size:14,p1:.5,p2:.4,p3:.5},["size",P(1,"How many",0,1),P(2,"How far",0,1),P(3,"Hue",0,1)],{pro:!0});gl(13,"wavebend","Wave bend",{p1:.4,p2:.3,p3:.4},[P(1,"Bend",0,1.5),P(2,"Wave length",0,1),P(3,"Ripple",0,1)]);gl(14,"echo","Echoes",{p1:.5,p2:.5,p3:.5,angle:0},[P(1,"Distance",0,1.5),P(2,"Fade",0,1),P(3,"Color",0,1),"angle"],{pro:!0});var CTR=[P(3,"Center across",0,1),P(4,"Center down",0,1)],wp=__name((kind,id,name,set2,ui,o)=>add("glass","warp",kind,id,name,{size:24,p1:.5,p2:.5,p3:.5,p4:.5,p5:.5,p6:.5,p7:0,p8:0,animSpeed:1,...set2},[...ui,...TONE_UI],o),"wp"),RIBS=[P(5,"Shine",0,1),P(6,"Shadow between ribs",0,1),P(7,"Wavy ribs",0,1,"Each rib swings from side to side as it runs"),P(8,"Rib shape",0,1,"Round like a lens, or sharp like a prism")],BLOCKS=[P(5,"Lines between",0,1),P(7,"Uneven",0,1,"Some blocks bend more than others"),"seed"];wp(0,"fluted","Fluted glass",{size:26,p1:.4,p2:.2,p3:.4,angle:0},["size",P(1,"Bend",0,1),P(2,"Soften",0,1),P(3,"Color fringe",0,1),...RIBS,"angle"]);wp(1,"reeded","Cross-reeded",{size:26,p1:.3,p2:.2,p3:.4,angle:0},["size",P(1,"Bend",0,1),P(2,"Soften",0,1),P(3,"Color fringe",0,1),...RIBS,"angle"],{pro:!0});wp(2,"frosted","Frosted glass",{size:10,p1:.5,p2:.4,p3:.5},["size",P(1,"Scatter",0,1.5),P(2,"Soften",0,1),P(3,"Haze",0,1),"seed"]);wp(3,"glassblocks","Glass blocks",{size:34,p1:.35,p2:.2,p3:.8,angle:0},["size",P(1,"Lens",0,1),P(2,"Soften",0,1),P(3,"Shine",0,1),...BLOCKS,"angle"]);wp(4,"hexglass","Honeycomb glass",{size:30,p1:.3,p2:.2,p3:.8,angle:0},["size",P(1,"Lens",0,1),P(2,"Soften",0,1),P(3,"Shine",0,1),...BLOCKS,"angle"],{pro:!0});wp(19,"rain","Rain on glass",{size:22,p1:.45,p2:.6},["size",P(1,"Drops",0,1),P(5,"Drop size",0,1),P(2,"Mist",0,1),{k:"animSpeed",label:"Speed",min:0,max:4,step:.05},"seed"],{pro:!0,moves:!0});wp(13,"shatter","Shatter",{size:30,p1:.4,p2:.5,p3:.6},["size",P(1,"Knocked apart",0,1),P(2,"Turned",0,1),P(3,"Cracks",0,1),P(5,"Light on the shards",0,1),"seed"],{pro:!0});wp(15,"tileshift","Shifted tiles",{size:40,p1:.25,p2:.4,angle:0},["size",P(1,"Shift",0,1),P(2,"Gaps",0,1),P(7,"Turn",0,1,"Each tile turned a little"),P(8,"Light",0,1,"Each tile a little lighter or darker"),"angle","seed"],{pro:!0});wp(5,"ripple","Ripples",{size:30,p1:.5,p2:.5},["size",P(1,"Height",0,1.5),P(2,"Reach",0,1),P(6,"Shine",0,1),...CTR,{k:"animSpeed",label:"Speed",min:0,max:4,step:.05}],{moves:!0});wp(6,"water","Water",{size:30,p1:.5,p2:.5},["size",P(1,"Swell",0,1.5),P(2,"Glints",0,1),"angle",{k:"animSpeed",label:"Speed",min:0,max:4,step:.05}],{moves:!0});wp(20,"haze","Heat haze",{size:16,p1:.4,p3:.5},["size",P(1,"Shimmer",0,1.5),P(3,"Stronger lower down",0,1),{k:"angle",label:"Rising toward",min:-90,max:90,step:1},{k:"animSpeed",label:"Speed",min:0,max:4,step:.05}],{moves:!0,pro:!0});wp(7,"twirl","Twirl",{p1:.75,p2:.6},[P(1,"Turn",0,1,"Left of the middle turns one way, right the other"),P(2,"Reach",0,1),P(5,"Falloff",0,1,"Turned evenly, or mostly in the middle"),...CTR]);wp(8,"bulge","Bulge & pinch",{p1:.68,p2:.7},[P(1,"Pinch \xB7 bulge",0,1),P(2,"Reach",0,1),P(5,"Shape",0,1,"Tall, round or wide"),...CTR]);wp(9,"fisheye","Fisheye",{p1:.5,p2:.6},[P(1,"Curve",0,1),P(5,"Zoom",0,1),P(2,"Dark rim",0,1),...CTR],{pro:!0});var WAVES=[P(7,"Both ways",0,1,"A second wave across the first"),P(8,"Color split",0,1,"The colors pulled apart along the wave")];wp(10,"wave","Wave",{size:30,p1:.4,angle:0,animSpeed:0},[{k:"size",label:"Wave length",min:3,max:80,step:.5},P(1,"Height",0,1.5),...WAVES,"angle",{k:"animSpeed",label:"Speed",min:0,max:4,step:.05}]);wp(11,"zigzag","Zigzag",{size:30,p1:.4,angle:0,animSpeed:0},[{k:"size",label:"Wave length",min:3,max:80,step:.5},P(1,"Height",0,1.5),...WAVES,"angle",{k:"animSpeed",label:"Speed",min:0,max:4,step:.05}],{pro:!0});wp(12,"polar","Polar",{p1:1,p2:.2},[P(1,"Amount",0,1),P(2,"Reach",0,1),{k:"p7",label:"Inside out",min:0,max:1,step:1,hint:"The top of the picture round the edge, or in the middle"},...CTR,{k:"angle",label:"Turn",min:-180,max:180,step:1}],{pro:!0});wp(14,"stretch","Pixel stretch",{size:10,p1:.55,p2:0,p5:1,p6:0,angle:0},[P(1,"Starts at",0,1,"Where the line the pixels are pulled from is"),{k:"p6",label:"Direction",min:0,max:2,step:1,options:["Forward","Back","Both ways"],hint:"Which way the pixels are pulled from the line"},{k:"angle",label:"Angle",min:-180,max:180,step:1},P(5,"Length",0,1,"How far the streaks run before the picture shows again"),P(7,"Fade out",0,1,"The streaks melt back into the picture as they run"),P(8,"Wavy line",0,1,"The line bends, so the streaks start at different places"),P(2,"Fray",0,1,"Streaks shifted a little, like a broken signal"),{k:"size",label:"Fray size",min:3,max:80,step:.5},"seed"]);wp(16,"kaleido","Kaleidoscope",{p1:6,p2:.5,angle:0},[P(1,"Mirrors",2,16,void 0,1),P(2,"Zoom",0,1),P(7,"Twist",0,1,"The pattern turns more toward its edge"),...CTR,"angle"]);wp(17,"mirror","Mirror",{p1:0,p2:0,p5:1},[{k:"p1",label:"Fold",min:0,max:3,step:1,options:["Left | right","Top | bottom","Both","Corner"],hint:"Which way the picture is folded"},{k:"p2",label:"Keep",min:0,max:1,step:1,options:["Left / top","Right / bottom"],hint:"Which half is kept and mirrored onto the other"},P(3,"Mirror line across",0,1,"Where the fold is, from left to right"),P(4,"Mirror line down",0,1,"Where the fold is, from top to bottom"),{k:"angle",label:"Turn the line",min:-90,max:90,step:1},P(6,"Slide",0,1,"Slide the picture toward or away from the fold"),P(5,"Repeat",1,8,"Fold it again and again, like a row of mirrors",1)]);wp(18,"prism","Prism",{p1:.5,p2:.3},[P(1,"Spread",0,1.5),P(2,"Glow",0,1),P(7,"All one way",0,1,"Spread out from the center, or all along the angle"),"angle",...CTR],{pro:!0});wp(22,"glasswave","Glass wave",{p1:.6,p2:.35,p3:.6,p5:.5,p6:.6,angle:20,animSpeed:1},[P(1,"Bend",0,1.5,"How much the glass bends the picture under it"),P(2,"Width",0,1),P(3,"Color fringe",0,1.5,"The picture\u2019s colors pulled apart at the glass\u2019s slopes"),P(5,"Liquid edge",0,1,"The band\u2019s edge leans and ripples"),P(6,"Shine",0,1),{k:"angle",label:"Travels toward",min:-180,max:180,step:1},{k:"animSpeed",label:"Speed",min:.1,max:4,step:.05}],{moves:!0});wp(21,"tunnel","Tunnel",{p1:.3,p2:0},[P(1,"Step",0,1),P(2,"Twist",-1,1),P(5,"Darker inside",0,1),...CTR],{pro:!0});var bl=__name((kind,id,name,set2,ui,o)=>add("blur","blur",kind,id,name,{p1:.5,p2:.5,p3:.5,p4:.5,p5:.47,p6:0,p7:0,p8:.5,detail:0,...set2},[...ui,...TONE_UI],o),"bl"),LIGHTS=P(6,"Bright lights",0,1,"Bright parts open into round lights, like a camera lens"),CORNERS=P(7,"Dark corners",0,1),STREAKS=P(6,"Light streaks",0,1,"Bright parts leave brighter trails");bl(0,"softblur","Soft blur",{p1:.4},[P(1,"Blur",0,2),LIGHTS,CORNERS]);bl(1,"tiltshift","Tilt-shift",{p1:.6,p2:.4,angle:0,detail:.6},[P(1,"Blur",0,2),P(2,"Sharp band",0,1,"How wide the part in focus is"),P(5,"Soft edge",0,1,"A sudden or a slow change from sharp to blurred"),P(8,"Blur above \xB7 below",0,1,"More blur on one side of the band than the other"),P(4,"Band position",0,1,"Where the sharp band is, from top to bottom"),P(3,"Band across",0,1,"Moves the band sideways when it is turned"),{k:"angle",label:"Turn the band",min:-90,max:90,step:1},{k:"detail",label:"Toy colors",min:0,max:1,step:.01},LIGHTS,CORNERS]);bl(7,"spotfocus","Spot focus",{p1:.6,p2:.4,p5:.6},[P(1,"Blur",0,2),P(2,"Sharp spot",0,1),P(5,"Soft edge",0,1),P(8,"Spot shape",0,1,"Tall, round or wide"),...CTR,LIGHTS,CORNERS]);bl(4,"motionblur","Motion blur",{p1:.5,p2:0,angle:0},[P(1,"Blur",0,2),"angle",P(2,"Trail",0,1,"Blurred both ways, or trailing behind"),STREAKS,CORNERS]);bl(3,"zoomblur","Zoom blur",{p1:.5,p5:0},[P(1,"Blur",0,1.5),P(5,"Sharp middle",0,1,"Keep the middle sharp"),...CTR,STREAKS,CORNERS]);bl(2,"spinblur","Spin blur",{p1:.5,p5:0},[P(1,"Blur",0,1.5),P(5,"Sharp middle",0,1,"Keep the middle sharp"),...CTR,STREAKS,CORNERS],{pro:!0});bl(5,"bokeh","Lens blur",{p1:.5,p2:0,p5:.6,p6:1},[P(1,"Blur",0,2,"Out of focus, with round lights"),P(6,"Bright lights",0,1),P(2,"Sharp spot",0,1,"Keep a spot in focus"),P(5,"Soft edge",0,1),...CTR,CORNERS],{pro:!0});bl(6,"dream","Dream glow",{p1:.5,p2:.8},[P(1,"Glow size",0,2),P(2,"Glow",0,1.5),LIGHTS,CORNERS]);var pt=__name((kind,id,name,set2,ui,o)=>add("paint","paint",kind,id,name,{size:14,p1:.5,p2:.5,p3:.5,p4:.5,paper:"#f4efe3",...set2},[...ui,...TONE_UI],o),"pt");pt(0,"oil","Oil paint",{size:14,p1:.6,p2:.4,p3:.5},["size",P(1,"Brush marks",0,1),P(2,"Loose",0,1),P(3,"Rich color",0,1)]);pt(5,"impasto","Thick paint",{size:16,p1:.6,p2:.4,p3:.6,p4:.6},["size",P(1,"Brush marks",0,1),P(2,"Loose",0,1),P(3,"Rich color",0,1),P(4,"Ridges",0,1)],{pro:!0});pt(1,"watercolor","Watercolor",{size:14,p1:.6,p2:.5,p3:.7},["size",P(1,"Pigment",0,1),P(2,"Bleed",0,1),P(3,"Dark edges",0,1),{k:"paper",label:"Paper"}]);pt(4,"gouache","Gouache",{size:14,p1:.4,p2:.4},["size",P(1,"Color steps",0,1),P(2,"Loose",0,1)],{pro:!0});pt(2,"pastel","Pastel",{size:12,p1:.5,p2:.5,p3:.4,angle:35},["size",P(1,"Rich color",0,1),P(2,"Paper shows",0,1),P(3,"Wander",0,1),"angle",{k:"paper",label:"Paper"}]);pt(6,"crayon","Crayon",{size:10,p1:.7,p2:.6,p3:.5,angle:50},["size",P(1,"Rich color",0,1),P(2,"Paper shows",0,1),P(3,"Wander",0,1),"angle",{k:"paper",label:"Paper"}],{pro:!0});pt(3,"papercut","Paper cut",{size:16,p1:5,p2:.7,p3:.6},["size",P(1,"Layers",2,9,void 0,1),P(2,"Shadows",0,1),P(3,"Paper grain",0,1),"colors"]);var DI_UI=["algo","size","spread","colors",P(1,"Steps",2,8,"Steps of each color, when the picture keeps its own colors",1),"bright","contrast","sat","seed","amount"],di=__name((id,name,set2,o)=>add("pixel","dither",0,id,name,{size:3,p1:2,spread:1,colorMode:"mono",ink:"#f2f0e6",paper:"#0d0d0f",algo:"fs",...set2},DI_UI,{palette:!0,...o}),"di");di("dither","Dither",{algo:"fs"});di("dither-bayer","Ordered dither",{algo:"bayer4",size:3});di("dither-atkinson","Old Mac",{algo:"atkinson",size:3,colorMode:"palette",palette:"mac",contrast:.1});di("dither-lines","Line dither",{algo:"hlines",size:2,ink:"#e9e2cf",paper:"#16130f"});di("dither-color","Color dither",{algo:"fs",size:3,colorMode:"palette",palette:"pico8",sat:1.2});di("dither-gameboy","Game Boy dither",{algo:"bayer4",size:4,colorMode:"palette",palette:"gameboy"});di("dither-cga","CGA",{algo:"bayer2",size:4,colorMode:"palette",palette:"cga0",sat:1.3},{pro:!0});di("dither-noise","Blue noise",{algo:"blue",size:2},{pro:!0});di("dither-own","Dither, own colors",{algo:"bayer8",size:3,colorMode:"source",p1:3},{pro:!0});di("dither-auto","Dither, your palette",{algo:"stucki",size:3,colorMode:"palette",palette:"auto",autoN:6});var styleById=__name(id=>STYLES.find(s=>s.id===id)||null,"styleById");function withStyle(art,id){let st=styleById(id),d=artDefaults(),next={...art};for(let k of STYLE_KEYS)next[k]=d[k];return st&&Object.assign(next,st.set),next.style=st?st.id:"",next}__name(withStyle,"withStyle");var artOn=__name(art=>!!art&&(!!styleById(art.style)||fxOn(art)),"artOn");function artCanMove(art){if(!artOn(art))return!1;let st=styleById(art.style),anim=st&&ANIM_PROGS.includes(st.prog)&&art.anim!=="none",own=!!st?.moves&&art.animSpeed>0;return anim||own||art.fxGlitch>0||art.fxJitter>0||art.fxRoll>0||art.fxFlicker>0||art.areaPara>0}__name(artCanMove,"artCanMove");var artMoves=__name(art=>art?.play!==!1&&artCanMove(art),"artMoves"),ANIM_PROGS=["glyph","cell","shape"],artIsPro=__name(art=>!!styleById(art.style)?.pro,"artIsPro");var KERNELS={fs:{div:16,k:[[1,0,7],[-1,1,3],[0,1,5],[1,1,1]]},atkinson:{div:8,k:[[1,0,1],[2,0,1],[-1,1,1],[0,1,1],[1,1,1],[0,2,1]]},jjn:{div:48,k:[[1,0,7],[2,0,5],[-2,1,3],[-1,1,5],[0,1,7],[1,1,5],[2,1,3],[-2,2,1],[-1,2,3],[0,2,5],[1,2,3],[2,2,1]]},stucki:{div:42,k:[[1,0,8],[2,0,4],[-2,1,2],[-1,1,4],[0,1,8],[1,1,4],[2,1,2],[-2,2,1],[-1,2,2],[0,2,4],[1,2,2],[2,2,1]]},burkes:{div:32,k:[[1,0,8],[2,0,4],[-2,1,2],[-1,1,4],[0,1,8],[1,1,4],[2,1,2]]},sierra:{div:32,k:[[1,0,5],[2,0,3],[-2,1,2],[-1,1,4],[0,1,5],[1,1,4],[2,1,2],[-1,2,2],[0,2,3],[1,2,2]]},sierralite:{div:4,k:[[1,0,2],[-1,1,1],[0,1,1]]}};function diffuse(rgba,w,h2,{algo="fs",palette=null,n=2,spread=1,ink=[1,1,1],paper=[0,0,0],mono=!1,source=!1,levels=2}){let K=KERNELS[algo]||KERNELS.fs,out=new Uint8Array(w*h2*4),buf=new Float32Array(w*h2*3);for(let i=0,j=0;i<w*h2;i++,j+=3)buf[j]=rgba[i*4],buf[j+1]=rgba[i*4+1],buf[j+2]=rgba[i*4+2];let pal=[];if(mono)pal.push([paper[0]*255,paper[1]*255,paper[2]*255],[ink[0]*255,ink[1]*255,ink[2]*255]);else if(!source&&palette)for(let i=0;i<n;i++)pal.push([palette[i*4],palette[i*4+1],palette[i*4+2]]);let lv=Math.max(2,Math.min(8,levels||2)),k=Math.max(0,Math.min(2,spread)),monoLum=mono?[0,255]:null;for(let y=0;y<h2;y++){let rev=(y&1)===1;for(let xi=0;xi<w;xi++){let x=rev?w-1-xi:xi,j=(y*w+x)*3,r=buf[j],g2=buf[j+1],b=buf[j+2],nr,ng,nb,er,eg,eb;if(mono){let l=.2126*r+.7152*g2+.0722*b,on=l>=127.5?1:0,c=pal[on];nr=c[0],ng=c[1],nb=c[2];let e=l-monoLum[on];er=e,eg=e,eb=e}else if(source||!pal.length){let q=__name(v=>Math.round(Math.max(0,Math.min(255,v))/255*(lv-1))*(255/(lv-1)),"q");nr=q(r),ng=q(g2),nb=q(b),er=r-nr,eg=g2-ng,eb=b-nb}else{let best=0,bd=1/0;for(let i=0;i<pal.length;i++){let c2=pal[i],dr2=r-c2[0],dg=g2-c2[1],db2=b-c2[2],d=dr2*dr2*.3+dg*dg*.59+db2*db2*.11;d<bd&&(bd=d,best=i)}let c=pal[best];nr=c[0],ng=c[1],nb=c[2],er=r-nr,eg=g2-ng,eb=b-nb}let o=((h2-1-y)*w+x)*4;out[o]=nr,out[o+1]=ng,out[o+2]=nb,out[o+3]=255,er*=k,eg*=k,eb*=k,er=Math.max(-255,Math.min(255,er)),eg=Math.max(-255,Math.min(255,eg)),eb=Math.max(-255,Math.min(255,eb));for(let t=0;t<K.k.length;t++){let dx=rev?-K.k[t][0]:K.k[t][0],xx=x+dx,yy=y+K.k[t][1];if(xx<0||xx>=w||yy>=h2)continue;let f=K.k[t][2]/K.div,q=(yy*w+xx)*3;buf[q]+=er*f,buf[q+1]+=eg*f,buf[q+2]+=eb*f}}}return out}__name(diffuse,"diffuse");function medianCut(rgba,n=8){let px=[];for(let i=0;i<rgba.length;i+=4)px.push([rgba[i],rgba[i+1],rgba[i+2]]);if(!px.length)return["#000000","#ffffff"];let boxes=[px],want=Math.max(2,Math.min(32,Math.round(n)));for(;boxes.length<want;){let bi=-1,bestRange=0,bestCh=0;if(boxes.forEach((b2,i)=>{if(!(b2.length<2))for(let c=0;c<3;c++){let lo=255,hi=0;for(let p of b2)p[c]<lo&&(lo=p[c]),p[c]>hi&&(hi=p[c]);let range=(hi-lo)*(c===1?1.2:1);range>bestRange&&(bestRange=range,bi=i,bestCh=c)}}),bi<0||bestRange<2)break;let b=boxes[bi].sort((p,q)=>p[bestCh]-q[bestCh]),mid=b.length>>1;boxes.splice(bi,1,b.slice(0,mid),b.slice(mid))}let cols=boxes.map(b=>{let r=0,g2=0,bl2=0;for(let p of b)r+=p[0],g2+=p[1],bl2+=p[2];return[r/b.length,g2/b.length,bl2/b.length]});return cols.sort((p,q)=>.2126*p[0]+.7152*p[1]+.0722*p[2]-(.2126*q[0]+.7152*q[1]+.0722*q[2])),cols.map(c=>`#${c.map(v=>Math.round(v).toString(16).padStart(2,"0")).join("")}`)}__name(medianCut,"medianCut");var EDGE_GLYPHS=["|","/","-","\\"],MAX_GLYPHS=156,TILE_STEPS=[20,28,40,56,80,112,144],BG_IDS={paper:0,picture:1,dim:1,blur:2,clear:3},CMODE_IDS={source:0,mono:1,palette:2,map:3},MIRROR_IDS={none:0,h:1,v:2,quad:3};function splitChars(str){let list;try{list=[...new Intl.Segmenter(void 0,{granularity:"grapheme"}).segment(String(str))].map(s=>s.segment)}catch{list=Array.from(String(str))}return list.filter(c=>!/^[\n\r\t​️]*$/.test(c)||c===" ")}__name(splitChars,"splitChars");function hexRgb2(hex){let m=/^#?([0-9a-f]{6})$/i.exec(hex||""),n=m?parseInt(m[1],16):0;return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}__name(hexRgb2,"hexRgb");function buildAtlas({chars,font,aspect,tileH,color:color2=!1,sort=!0,edges=!0}){let tileW=Math.max(8,Math.round(tileH*aspect)),css=(FONTS.find(f=>f.value===font)||FONTS[0]).css,draw=__name(list=>{let cols=Math.min(16,Math.max(1,list.length)),rows=Math.max(1,Math.ceil(list.length/cols)),c=document.createElement("canvas");c.width=cols*tileW,c.height=rows*tileH;let ctx=c.getContext("2d",{willReadFrequently:!0});ctx.font=css.replace("SIZE","100");let adv=Math.max(20,ctx.measureText("M").width),fs=Math.max(6,Math.min(tileH*.8,tileW*.9*100/adv));ctx.font=css.replace("SIZE",String(fs));let mm=ctx.measureText("Mg"),asc=mm.actualBoundingBoxAscent||fs*.72,desc2=mm.actualBoundingBoxDescent||fs*.2,base=tileH/2+(asc-desc2)/2;return ctx.textAlign="center",ctx.textBaseline="alphabetic",ctx.fillStyle="#ffffff",list.forEach((ch,i)=>{if(ch===" ")return;let x=i%cols*tileW,y=Math.floor(i/cols)*tileH;ctx.save(),ctx.beginPath(),ctx.rect(x,y,tileW,tileH),ctx.clip();let w=ctx.measureText(ch).width,k=w>tileW*.94?tileW*.94/w:1;ctx.translate(x+tileW/2,y+base),k<1&&ctx.scale(k,Math.max(k,.72)),ctx.fillText(ch,0,0),ctx.restore()}),{c,ctx,cols,rows}},"draw"),measure=__name((a2,list)=>{let data=a2.ctx.getImageData(0,0,a2.c.width,a2.c.height).data,W=a2.c.width;return list.map((ch,i)=>{let x0=i%a2.cols*tileW,y0=Math.floor(i/a2.cols)*tileH,parts=[0,0,0,0,0,0],counts=[0,0,0,0,0,0],r=0,g2=0,b=0,wsum=0;for(let y=0;y<tileH;y++){let pj=Math.min(2,Math.floor(y*3/tileH));for(let x=0;x<tileW;x++){let k=((y0+y)*W+x0+x)*4,al=data[k+3]/255,lum=color2?(.2126*data[k]+.7152*data[k+1]+.0722*data[k+2])/255:1,pi=pj*2+(x*2<tileW?0:1);parts[pi]+=al*lum,counts[pi]++,r+=data[k]*al,g2+=data[k+1]*al,b+=data[k+2]*al,wsum+=al}}for(let p=0;p<6;p++)parts[p]/=Math.max(1,counts[p]);let density=parts.reduce((s,v)=>s+v,0)/6;return{ch,parts,density,rgb:wsum>0?[r/wsum,g2/wsum,b/wsum]:[0,0,0]}})},"measure"),ramp=[...new Set(chars)].slice(0,MAX_GLYPHS-4);if(ramp.length||(ramp=[" ",".",":","+","#","@"]),sort){let first=draw(ramp);ramp=measure(first,ramp).map((x,i)=>({ch:x.ch,d:x.density,i})).sort((p,q)=>p.d-q.d||p.i-q.i).map(x=>x.ch)}let all=edges&&!color2?[...ramp,...EDGE_GLYPHS]:ramp,a=draw(all),m=measure(a,all),maxD=Math.max(1e-4,...m.slice(0,ramp.length).map(x=>x.density)),desc=new Uint8Array(480*4);return m.forEach((x,i)=>{let real=x.density/maxD,place=i<ramp.length&&sort&&ramp.length>1?real*.35+i/(ramp.length-1)*.65:real,k=x.density>1e-5?place/x.density:0,q=__name(v=>Math.max(0,Math.min(255,Math.round(v*k*255))),"q");desc.set([q(x.parts[0]),q(x.parts[1]),q(x.parts[2]),q(x.parts[3])],i*4),desc.set([q(x.parts[4]),q(x.parts[5]),q(x.density),255],(160+i)*4),desc.set([Math.round(x.rgb[0]),Math.round(x.rgb[1]),Math.round(x.rgb[2]),255],(320+i)*4)}),{canvas:a.c,cols:a.cols,rows:a.rows,n:ramp.length,chars:ramp,desc,edgeBase:all.length>ramp.length?ramp.length:-1,color:color2,tileW,tileH}}__name(buildAtlas,"buildAtlas");function floorParts(m,cut){let s=Math.max(1,Math.ceil(Math.max(m.w,m.h)/160)),gw=Math.ceil(m.w/s),gh=Math.ceil(m.h/s),near=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)near[y*gw+x]=m.data[Math.min(m.h-1,y*s)*m.w+Math.min(m.w-1,x*s)]>=cut?1:0;let label=new Int32Array(gw*gh),stack=new Int32Array(gw*gh),parts=[];for(let i=0;i<near.length;i++){if(!near[i]||label[i])continue;let id=parts.length+1,part={id,n:0,top:gh,bottom:0},sp=0;for(stack[sp++]=i,label[i]=id;sp;){let j=stack[--sp],x=j%gw,y=j/gw|0;part.n++,part.top=Math.min(part.top,y),part.bottom=Math.max(part.bottom,y);for(let q of[x>0?j-1:-1,x<gw-1?j+1:-1,y>0?j-gw:-1,y<gh-1?j+gw:-1])q>=0&&near[q]&&!label[q]&&(label[q]=id,stack[sp++]=q)}parts.push(part)}if(parts.length<2)return null;let main2=parts.reduce((a,b)=>b.n>a.n?b:a),gone=new Set(parts.filter(p=>p!==main2&&p.bottom>=gh-1&&p.bottom-p.top<gh*.2).map(p=>p.id));if(!gone.size)return null;let grid=new Uint8Array(gw*gh);for(let i=0;i<grid.length;i++){if(!gone.has(label[i]))continue;let x=i%gw,y=i/gw|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let q=(y+dy)*gw+x+dx;x+dx>=0&&x+dx<gw&&y+dy>=0&&y+dy<gh&&label[q]!==main2.id&&(grid[q]=1)}}return{grid,gw,gh,s}}__name(floorParts,"floorParts");var _Stylize=class _Stylize{constructor(){this.canvas=document.createElement("canvas");let gl2=this.canvas.getContext("webgl2",{alpha:!0,premultipliedAlpha:!1,preserveDrawingBuffer:!0,antialias:!1,depth:!1,stencil:!1});if(!gl2)throw new Error("WebGL 2 is not available");this.gl=gl2,this.progs=new Map,this.broken=new Set,this.vao=gl2.createVertexArray(),this.srcTex=this._tex(gl2.LINEAR_MIPMAP_LINEAR,gl2.LINEAR),this.palTex=this._tex(gl2.NEAREST,gl2.NEAREST),this.mapTex=this._tex(gl2.LINEAR,gl2.LINEAR),this.atlasTex=this._tex(gl2.LINEAR_MIPMAP_LINEAR,gl2.LINEAR),this.descTex=this._tex(gl2.NEAREST,gl2.NEAREST),this.textTex=this._tex(gl2.NEAREST,gl2.NEAREST),this.cpuTex=this._tex(gl2.NEAREST,gl2.NEAREST),this.grid=this._target(gl2.NEAREST,gl2.NEAREST),this.a=this._target(gl2.LINEAR_MIPMAP_LINEAR,gl2.LINEAR),this.b=this._target(gl2.LINEAR_MIPMAP_LINEAR,gl2.LINEAR),this.m=this._target(gl2.LINEAR_MIPMAP_LINEAR,gl2.LINEAR),this.depthTex=this._tex(gl2.LINEAR,gl2.LINEAR),this.depthVer=0,this.depth2Tex=this._tex(gl2.LINEAR,gl2.LINEAR),this.shapeTex=this._tex(gl2.LINEAR_MIPMAP_LINEAR,gl2.LINEAR),this.shapeVer="",this.shape=null,this.depth2Ver=0,this.small=this._target(gl2.NEAREST,gl2.NEAREST),this.keys={},this.auto=null,this.last=null,gl2.disable(gl2.DEPTH_TEST),gl2.disable(gl2.BLEND)}_tex(min,mag){let gl2=this.gl,t=gl2.createTexture();return gl2.bindTexture(gl2.TEXTURE_2D,t),gl2.texParameteri(gl2.TEXTURE_2D,gl2.TEXTURE_MIN_FILTER,min),gl2.texParameteri(gl2.TEXTURE_2D,gl2.TEXTURE_MAG_FILTER,mag),gl2.texParameteri(gl2.TEXTURE_2D,gl2.TEXTURE_WRAP_S,gl2.CLAMP_TO_EDGE),gl2.texParameteri(gl2.TEXTURE_2D,gl2.TEXTURE_WRAP_T,gl2.CLAMP_TO_EDGE),t}_target(min,mag){let gl2=this.gl;return{tex:this._tex(min,mag),fbo:gl2.createFramebuffer(),w:0,h:0}}_size(t,w,h2){let gl2=this.gl;t.w===w&&t.h===h2||(t.w=w,t.h=h2,gl2.bindTexture(gl2.TEXTURE_2D,t.tex),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.RGBA8,w,h2,0,gl2.RGBA,gl2.UNSIGNED_BYTE,null),gl2.bindFramebuffer(gl2.FRAMEBUFFER,t.fbo),gl2.framebufferTexture2D(gl2.FRAMEBUFFER,gl2.COLOR_ATTACHMENT0,gl2.TEXTURE_2D,t.tex,0))}_prog(name){if(this.progs.has(name))return this.progs.get(name);let gl2=this.gl,fs={grid:COMMON+GRID,glyph:COMMON+GLYPH,copy:COMMON+COPY,area:COMMON+AREA,pre:PRE,post:POST}[name]||(FRAGS[name]?COMMON+FRAGS[name]:null),p=null;if(fs){let mk=__name((type,src)=>{let s=gl2.createShader(type);return gl2.shaderSource(s,src),gl2.compileShader(s),s},"mk"),v=mk(gl2.VERTEX_SHADER,VS2),f=mk(gl2.FRAGMENT_SHADER,fs),prog=gl2.createProgram();if(gl2.attachShader(prog,v),gl2.attachShader(prog,f),gl2.linkProgram(prog),gl2.getProgramParameter(prog,gl2.LINK_STATUS))p={prog,loc:new Map};else if(!gl2.isContextLost()){let log=`${gl2.getShaderInfoLog(f)||""}${gl2.getProgramInfoLog(prog)||""}`;console.error(`Stylize: the "${name}" shader did not compile
${log}`),this.errors=[...this.errors||[],`${name}: ${log.slice(0,400)}`]}gl2.deleteShader(v),gl2.deleteShader(f)}return this.progs.set(name,p),p}_use(p){this.gl.useProgram(p.prog),this.cur=p,this.unit=0}_loc(name){let p=this.cur;return p.loc.has(name)||p.loc.set(name,this.gl.getUniformLocation(p.prog,name)),p.loc.get(name)}_f(name,...v){let l=this._loc(name);if(!l)return;let gl2=this.gl;v.length===1?gl2.uniform1f(l,v[0]):v.length===2?gl2.uniform2f(l,v[0],v[1]):v.length===3?gl2.uniform3f(l,v[0],v[1],v[2]):gl2.uniform4f(l,v[0],v[1],v[2],v[3])}_i(name,v){let l=this._loc(name);l&&this.gl.uniform1i(l,v)}_t(name,tex){let l=this._loc(name);if(!l)return;let gl2=this.gl;gl2.activeTexture(gl2.TEXTURE0+this.unit),gl2.bindTexture(gl2.TEXTURE_2D,tex),gl2.uniform1i(l,this.unit),this.unit++}_quad(target,w,h2){let gl2=this.gl;gl2.bindFramebuffer(gl2.FRAMEBUFFER,target?target.fbo:null),gl2.viewport(0,0,w,h2),gl2.bindVertexArray(this.vao),gl2.drawArrays(gl2.TRIANGLES,0,3)}_common(art,style,{w,h:h2,px,size,time,loop=0}){let d2r=Math.PI/180;if(this._t("u_src",this.srcNow||this.srcTex),this._f("u_res",w,h2),this._f("u_px",px),this._f("u_size",size),style.id==="aura"){let sp=this.split||{at:.45,rimDark:!1},light=art.p3>1.5||!(art.p3>.5)&&sp.rimDark,at=Math.min(.95,Math.max(.05,sp.at+((art.p5??.5)-.5)*(light?-.7:.7)));this._f("u_p",art.p1,art.p2,light?1:0,art.p4),this._f("u_r",at,art.p6??.5,art.p7??.5,art.p8??.5);let key=`${light}:${at.toFixed(3)}`;if(sp.Y&&sp.key!==key){sp.key=key;let n=0,sx=0,sy=0,sxx=0,syy=0,inY=0,outY=0;sp.Y.forEach((y,i)=>{if(y>at!==light){outY+=y;return}inY+=y;let x=(i%sp.side+.5)/sp.side,r=(Math.floor(i/sp.side)+.5)/sp.side;n++,sx+=x,sy+=r,sxx+=x*x,syy+=r*r}),sp.box=n>8?[sx/n,sy/n,Math.sqrt(Math.max(0,sxx/n-(sx/n)**2)),Math.sqrt(Math.max(0,syy/n-(sy/n)**2))]:[.5,.5,.2,.2];let rest=sp.Y.length-n;sp.gap=n>8&&rest>8?Math.min(1,Math.max(.12,Math.abs(inY/n-outY/rest))):.4}let found=this.shape;this._f("u_aura",...(found?found.box:sp.box)||[.5,.5,.2,.2]),this._f("u_aura2",found?1:sp.gap||.4,found?1:0,found?found.w:1,found?found.h:1),this._f("u_aura3",art.p9??.4,art.p10??.6,art.p11??1,Math.round(art.p12??0)),this._f("u_aura4",art.p13??0,0,0,0),this._t("u_shape",this.shapeTex)}else this._f("u_p",art.p1,art.p2,art.p3,art.p4),this._f("u_r",art.p5??.5,art.p6??.5,art.p7??.5,art.p8??.5);this._f("u_q",art.detail,art.amount,art.angle*d2r,art.seed),this._f("u_tone",art.bright,art.contrast,art.invert?1:0,art.sat),this._f("u_lv",...this.lvNow||[0,1]),this._f("u_ink",...hexRgb2(art.ink)),this._f("u_ink2",...hexRgb2(art.ink2)),this._f("u_paper",...hexRgb2(art.paper)),this._i("u_cmode",CMODE_IDS[art.colorMode]??0),this._t("u_pal",this.palTex),this._i("u_palN",this.palN||2),this._t("u_map",this.mapTex),this._f("u_time",time,Math.max(0,ANIM_IDS.indexOf(art.anim)),art.animSpeed,art.animAmount),this._f("u_loop",loop),this._f("u_bg",BG_IDS[art.bg]??0,art.bg==="picture"?1:art.bgAmount),this._f("u_lift",art.lift||0),this._f("u_mark",{normal:0,screen:1,lighter:2,dodge:3,overlay:4}[art.blend]??0,art.markOpacity??1,art.coverage??1,art.bgSoft??.86),this._i("u_kind",style.kind||0)}_colors(art){let gl2=this.gl,cols=paletteColors(art,this.auto),pk=cols.join();if(pk!==this.keys.pal){this.keys.pal=pk;let n=Math.min(64,cols.length),bytes=new Uint8Array(256);for(let i=0;i<n;i++){let[r,g2,b]=hexRgb2(cols[i]);bytes.set([Math.round(r*255),Math.round(g2*255),Math.round(b*255),255],i*4)}gl2.bindTexture(gl2.TEXTURE_2D,this.palTex),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.RGBA8,64,1,0,gl2.RGBA,gl2.UNSIGNED_BYTE,bytes),this.palN=n,this.palBytes=bytes}let mc=mapColors(art),mk=mc.join();if(mk!==this.keys.map){this.keys.map=mk;let stops=mc.map((color2,i)=>({pos:mc.length>1?i/(mc.length-1):0,color:color2})),lin=bakeGradient(stops,{space:"oklab"},256),bytes=new Uint8Array(256*4);for(let i=0;i<256;i++){for(let k=0;k<3;k++)bytes[i*4+k]=Math.round(toSrgb(lin[i*4+k])*255);bytes[i*4+3]=255}gl2.bindTexture(gl2.TEXTURE_2D,this.mapTex),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.RGBA8,256,1,0,gl2.RGBA,gl2.UNSIGNED_BYTE,bytes)}}_readSmall(art,style,w,h2,opts){let gl2=this.gl,p=this._prog("small");if(!p)return null;this._size(this.small,w,h2),this._use(p),this._common(art,style,{...opts,w,h:h2}),this._f("u_p",Math.max(0,Math.log2(Math.max(this.srcW/w,this.srcH/h2,1))),0,0,0),this._quad(this.small,w,h2);let out=new Uint8Array(w*h2*4);gl2.readPixels(0,0,w,h2,gl2.RGBA,gl2.UNSIGNED_BYTE,out);let row=new Uint8Array(w*4);for(let y=0;y<h2>>1;y++){let a=y*w*4,b=(h2-1-y)*w*4;row.set(out.subarray(a,a+w*4)),out.copyWithin(a,b,b+w*4),out.set(row,b)}return out}_levels(art,style,opts){this.lvNow=[0,1];let sm=this._readSmall({...art,bright:0,contrast:0,invert:!1,sat:1},style,48,48,opts);if(!sm)return[0,1];let L=[];for(let i=0;i<sm.length;i+=4)L.push((.2126*sm[i]+.7152*sm[i+1]+.0722*sm[i+2])/255);L.sort((a,b)=>a-b);let lo=Math.min(L[Math.floor(L.length*.03)],.25)*.6,hi=Math.max(L[Math.floor(L.length*.97)],.34,lo+.3);return[lo,Math.min(1,hi)]}_span(art,opts){let keep=this.srcNow,lv=this.lvNow;this.srcNow=this.srcTex,this.lvNow=[0,1];let sm=this._readSmall({...art,bright:0,contrast:0,invert:!1,sat:1},{kind:0},48,48,opts);if(this.srcNow=keep,this.lvNow=lv,!sm)return[0,1];let L=[];for(let i=0;i<sm.length;i+=4)L.push((.5*(.2126*sm[i]+.7152*sm[i+1]+.0722*sm[i+2])+.5*Math.max(sm[i],sm[i+1],sm[i+2]))/255);let Y=[];for(let i=0;i<sm.length;i+=4)Y.push((.2126*sm[i]+.7152*sm[i+1]+.0722*sm[i+2])/255);let hist=new Array(64).fill(0);for(let y of Y)hist[Math.min(63,Math.floor(y*64))]++;let sum=0;hist.forEach((n,i)=>sum+=n*i);let wB=0,sB=0,best=-1,cut=32;for(let i=0;i<64;i++){wB+=hist[i],sB+=hist[i]*i;let wF=Y.length-wB;if(!wB||!wF)continue;let between=wB*wF*(sB/wB-(sum-sB)/wF)**2;between>best&&(best=between,cut=i+1)}let side=Math.round(Math.sqrt(Y.length)),rim=0,rimN=0,mid=0,midN=0;Y.forEach((y,i)=>{let x=i%side,r=Math.floor(i/side);x<3||r<3||x>=side-3||r>=side-3?(rim+=y,rimN++):x>side*.25&&x<side*.75&&r>side*.2&&r<side*.8&&(mid+=y,midN++)}),this.split={at:Math.min(.85,Math.max(.15,cut/64)),rimDark:rim/Math.max(1,rimN)<mid/Math.max(1,midN),Y,side},L.sort((a,b)=>a-b);let lo=L[Math.floor(L.length*.05)],hi=Math.max(L[Math.floor(L.length*.98)],lo+.15);return[lo,Math.min(1,hi)]}render(source,art,{width,height,time=0,loop=0,scale=0,id=0,showMask=!1}={}){loop=loop>0?loop:0,loop&&(time=(time%loop+loop)%loop);let gl2=this.gl;if(gl2.isContextLost())return this.canvas;let w=Math.max(2,Math.round(width)),h2=Math.max(2,Math.round(height));if((this.canvas.width!==w||this.canvas.height!==h2)&&(this.canvas.width=w,this.canvas.height=h2),gl2.pixelStorei(gl2.UNPACK_FLIP_Y_WEBGL,!1),gl2.pixelStorei(gl2.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),source)gl2.bindTexture(gl2.TEXTURE_2D,this.srcTex),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.RGBA8,gl2.RGBA,gl2.UNSIGNED_BYTE,source),gl2.generateMipmap(gl2.TEXTURE_2D),this.srcW=source.videoWidth||source.naturalWidth||source.width||w,this.srcH=source.videoHeight||source.naturalHeight||source.height||h2,this.hasSrc=!0,this.srcSerial=(this.srcSerial||0)+1;else if(!this.hasSrc)return this.canvas;let style=styleById(art.style),px=scale>0?scale:Math.min(w,h2)/1080,size=Math.max(1,art.size*px),opts={w,h:h2,px,size,time,loop};if(this.srcNow=this.srcTex,art.lights>0||art.fxStreak>0||style?.id==="aura"){let lk=`${id}:${this.srcW}x${this.srcH}`;(this.keys.span!==lk||!this.span)&&(this.keys.span=lk,this.span=this._span(art,opts))}let depth2=needsDepth(art)&&depthState().status==="ready"?depthState().map:null;if(depth2&&this.depth2Ver!==depth2.id&&(this.depth2Ver=depth2.id,gl2.activeTexture(gl2.TEXTURE0),gl2.bindTexture(gl2.TEXTURE_2D,this.depth2Tex),gl2.pixelStorei(gl2.UNPACK_ALIGNMENT,1),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.R8,depth2.w,depth2.h,0,gl2.RED,gl2.UNSIGNED_BYTE,depth2.data),gl2.pixelStorei(gl2.UNPACK_ALIGNMENT,4)),this.shape=null,auraFinds(art)&&style?.id==="aura"){let m=depthState().status==="ready"?depthState().map:null;if(m){let cut=Math.round(Math.min(.98,Math.max(.02,m.auto+((art.p5??.5)-.5)*-.6))*255),ver2=`${m.id}:${cut}`;if(this.shapeVer!==ver2){this.shapeVer=ver2;let n=m.w*m.h,bytes=new Uint8Array(n),drop=floorParts(m,cut),c=0,sx=0,sy=0,sxx=0,syy=0;for(let i=0;i<n;i++){if(drop&&drop.grid[Math.min(drop.gh-1,Math.floor(Math.floor(i/m.w)/drop.s))*drop.gw+Math.min(drop.gw-1,Math.floor(i%m.w/drop.s))])continue;let v=Math.min(255,Math.max(0,(m.data[i]-cut)*24+128));if(bytes[i]=v,v<128)continue;let x=(i%m.w+.5)/m.w,y=(Math.floor(i/m.w)+.5)/m.h;c++,sx+=x,sy+=y,sxx+=x*x,syy+=y*y}this.shapeBox=c>8?[sx/c,sy/c,Math.sqrt(Math.max(0,sxx/c-(sx/c)**2)),Math.sqrt(Math.max(0,syy/c-(sy/c)**2))]:[.5,.5,.2,.2],gl2.activeTexture(gl2.TEXTURE0),gl2.bindTexture(gl2.TEXTURE_2D,this.shapeTex),gl2.pixelStorei(gl2.UNPACK_ALIGNMENT,1),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.R8,m.w,m.h,0,gl2.RED,gl2.UNSIGNED_BYTE,bytes),gl2.pixelStorei(gl2.UNPACK_ALIGNMENT,4),gl2.generateMipmap(gl2.TEXTURE_2D)}this.shape={w:m.w,h:m.h,box:this.shapeBox}}}let lit=lightPts(art),sway=art.areaPara>0&&depth2&&art.play!==!1?art.areaPara:0;if(art.fxStreak>0||lit.length||sway>0){let p=this._prog("pre");if(p){let pw=Math.max(2,Math.min(4096,this.srcW)),ph=Math.max(2,Math.min(4096,this.srcH)),[lo,hi]=this.span||[0,1],key=[this.srcSerial,pw,ph,art.fxStreak,art.fxStreakLen,art.fxStreakAngle,art.fxStreakColor,lo,hi,art.areaLights,art.areaLightSize,art.areaLightAmount,art.areaLightColor,sway,sway>0?time:0,sway>0?loop:0,depth2?.id].join();if(this.keys.pre!==key){this.keys.pre=key,this._size(this.b,pw,ph),this._use(p),this._t("u_src0",this.srcTex),this._t("u_depth2",this.depth2Tex),this._f("u_res",pw,ph),this._f("u_streak",art.fxStreak,art.fxStreakLen,art.fxStreakAngle*Math.PI/180,art.fxStreakColor),this._f("u_from",lo+(hi-lo)*.74,lo+(hi-lo)*1.04);let turn=__name(w2=>(loop?Math.max(1,Math.round(w2*loop/(2*Math.PI)))*2*Math.PI/loop:w2)*time,"turn");this._f("u_para",sway,turn(.9),depth2?1:0,turn(.7));let ll=new Float32Array(16);lit.forEach((q,i)=>ll.set([q[0],q[1],1,0],i*4));let loc=this._loc("u_lights");loc&&gl2.uniform4fv(loc,ll),this._f("u_lite",art.areaLightSize,art.areaLightAmount),this._f("u_litec",...hexRgb2(art.areaLightColor)),this._quad(this.b,pw,ph),gl2.bindTexture(gl2.TEXTURE_2D,this.b.tex),gl2.generateMipmap(gl2.TEXTURE_2D)}this.srcNow=this.b.tex}}let finish=fxOn(art),target=finish?this.a:null;finish&&this._size(this.a,w,h2);let sharp=areaByDepth(art)?subjectMap():null,depthMap=areaByDepth(art)&&!sharp&&depthState().status==="ready"?depthState().map:null,picked=art.area==="select"?selectionMap():art.area==="paint"?paintMap():null,dm=sharp||depthMap||picked,masked=areaByDepth(art)||art.area==="select"||art.area==="paint",areaProg=style&&areaOn(art)&&(!masked||dm||art.area==="select"||art.area==="paint")?this._prog("area"):null,styled=areaProg?this.m:target;areaProg&&this._size(this.m,w,h2);let ok=!1;if(this.lvNow=[0,1],style&&!this.broken.has(style.prog)){try{if(style.prog==="glyph"&&(this.keys.lv!==String(id)&&(this.keys.lv=String(id),this.lv=this._levels(art,style,opts)),this.lvNow=this.lv||[0,1]),art.palette==="auto"&&(art.colorMode==="palette"||style.palette)&&this.keys.auto!==`${id}:${art.autoN}`){this.keys.auto=`${id}:${art.autoN}`;let sm=this._readSmall({...art,bright:0,contrast:0,invert:!1,sat:1},style,64,64,opts);this.auto=sm?medianCut(sm,art.autoN):null}this._colors(art),ok=style.prog==="glyph"?this._glyphs(art,style,styled,opts):this._plain(art,style,styled,opts)}catch(e){console.error(e),ok=!1}!ok&&!gl2.isContextLost()&&this.broken.add(style.prog)}if(ok){if(areaProg){let ids={side:1,circle:2,band:3,subject:4,background:5,select:6,paint:7};if(dm&&this.depthVer!==dm.id&&(this.depthVer=dm.id,gl2.activeTexture(gl2.TEXTURE0),gl2.bindTexture(gl2.TEXTURE_2D,this.depthTex),gl2.pixelStorei(gl2.UNPACK_ALIGNMENT,1),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.R8,dm.w,dm.h,0,gl2.RED,gl2.UNSIGNED_BYTE,dm.data),gl2.pixelStorei(gl2.UNPACK_ALIGNMENT,4)),gl2.activeTexture(gl2.TEXTURE0),gl2.bindTexture(gl2.TEXTURE_2D,this.m.tex),gl2.generateMipmap(gl2.TEXTURE_2D),this._use(areaProg),this._common(art,style,opts),this._t("u_m",this.m.tex),this._t("u_depth2",this.depth2Tex),this._f("u_dfx",art.areaFog||0,art.areaFall||0,depth2?1:0,0),this._f("u_fogc",...hexRgb2(art.areaFogColor)),this._f("u_mk",art.markGlow||0,art.markSplit||0),dm){this._t("u_depth",this.depthTex);let cut=dm===depthMap?Math.min(.98,Math.max(.02,dm.auto+(art.areaCut||0))):.5;this._f("u_area3",cut,dm===depthMap?.004+art.areaSoft*.12:.02+art.areaSoft*.3,dm.w,dm.h)}else this._t("u_depth",this.depthTex),this._f("u_area3",2,.01,1,1);this._f("u_area",ids[art.area]||0,art.areaX,art.areaY,art.areaAngle*Math.PI/180),this._f("u_rest",Math.min(1,Math.max(0,art.rest||0))),this._f("u_restSoft",Math.min(1,Math.max(0,art.restSoft||0)));let[slo,shi]=this.span||[0,1];this._f("u_area4",art.lights>0?Math.max(.001,slo+(shi-slo)*art.lights):0,.01+(art.lightsSoft??.12)*.5*(shi-slo),art.lightsFlip?1:0,Math.max(0,Math.log2(Math.max(1,size*.45)))),this._f("u_area2",art.areaSize,art.areaSoft,art.areaFlip?1:0,showMask&&(art.area==="select"||art.area==="paint")?1:0),this._quad(target,w,h2)}}else{let p=this._prog("copy");p&&(this._use(p),this._common(art,{kind:0},opts),this._quad(target,w,h2))}if(finish){let p=this._prog("post");if(gl2.bindTexture(gl2.TEXTURE_2D,this.a.tex),gl2.generateMipmap(gl2.TEXTURE_2D),!p)gl2.bindFramebuffer(gl2.READ_FRAMEBUFFER,this.a.fbo),gl2.bindFramebuffer(gl2.DRAW_FRAMEBUFFER,null),gl2.blitFramebuffer(0,0,w,h2,0,0,w,h2,gl2.COLOR_BUFFER_BIT,gl2.NEAREST),gl2.bindFramebuffer(gl2.READ_FRAMEBUFFER,null);else{this._use(p),this._t("u_a",this.a.tex),this._f("u_res",w,h2),this._f("u_px",px),this._f("u_t",time),this._f("u_loop",loop);let tint=hexRgb2(art.fxTintColor),fx=[art.fxBloom,art.fxBloomSize,art.fxChroma,art.fxSplit,art.fxScan,art.fxScanSize,art.fxCurve,art.fxMask,art.fxVignette,art.fxGrain,art.fxNoise,art.fxGlitch,art.fxJitter,art.fxPixel,art.fxDots,Math.max(0,art.fxSharpen)+Math.max(0,-art.fxBlur),Math.max(0,art.fxBlur)+Math.max(0,-art.fxSharpen)*.35,art.fxPoster,art.fxFlicker,art.fxRoll,art.fxInterlace,art.fxDust,art.fxTint,art.fxHue*Math.PI/180,art.fxSat,art.fxBright,art.fxContrast,art.fxInvert?1:0,tint[0],tint[1],tint[2],MIRROR_IDS[art.fxMirror]??0,art.fxGlow,art.fxHalftone,art.fxFrame,0],l=this._loc("u_fx");l&&gl2.uniform4fv(l,new Float32Array(fx)),this._f("u_fx2",art.fxThreshold||0,art.fxDiffuse||0,art.fxFragment||0,0),this._quad(null,w,h2)}}return this.canvas}_plain(art,style,target,opts){let gl2=this.gl,p=this._prog(style.prog);if(!p)return!1;let cpu=null;if(style.prog==="dither"&&DIFFUSION.includes(art.algo)){let cell=Math.max(1,Math.round(opts.size));for(;opts.w/cell*(opts.h/cell)>11e5;)cell++;let gw=Math.max(2,Math.ceil(opts.w/cell)),gh=Math.max(2,Math.ceil(opts.h/cell)),sm=this._readSmall(art,style,gw,gh,opts);if(sm){let mono=art.colorMode==="mono",pal=mono?null:this.palBytes,out=diffuse(sm,gw,gh,{algo:art.algo,palette:pal,n:mono?2:this.palN,spread:art.spread,ink:hexRgb2(art.ink),paper:hexRgb2(art.paper),mono,source:art.colorMode==="source",levels:Math.round(art.p1)});gl2.bindTexture(gl2.TEXTURE_2D,this.cpuTex),gl2.pixelStorei(gl2.UNPACK_ALIGNMENT,1),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.RGBA8,gw,gh,0,gl2.RGBA,gl2.UNSIGNED_BYTE,out),cpu={gw,gh,cell}}}return this._use(p),this._common(art,style,opts),style.prog==="dither"&&(this._t("u_cpu",this.cpuTex),this._f("u_cpuInfo",cpu?cpu.gw:0,cpu?cpu.gh:0,cpu?cpu.cell:0,cpu?1:0),this._i("u_algo",Math.max(0,DITHER_ALGOS.findIndex(a=>a.value===art.algo))),this._f("u_spread",art.spread)),this._quad(target,opts.w,opts.h),this.last={kind:"plain"},!0}_glyphs(art,style,target,opts){let gl2=this.gl,gp=this._prog("grid"),dp=this._prog("glyph");if(!gp||!dp)return!1;let{w,h:h2,size}=opts,set2=charsetById(art.chars),words=!!style.words&&splitChars(art.text).filter(c=>c!==" ").length>0,cellH=Math.max(3,Math.round(size)),cellW=Math.max(2,Math.round(cellH*art.aspect)),tileH=TILE_STEPS.find(s=>s>=cellH*1.25)||TILE_STEPS[TILE_STEPS.length-1],typed=splitChars(art.text),chars=words?typed.filter(c=>c!==" "):set2.id==="custom"?typed.length?typed:splitChars(" .:+#@"):splitChars(set2.chars),key=JSON.stringify([words,chars.join(""),art.font,art.aspect,tileH,set2.color&&!words]);if(key!==this.keys.atlas){this.keys.atlas=key;let color2=!!set2.color&&!words,atlas2=buildAtlas({chars,font:art.font,aspect:art.aspect,tileH,color:color2,sort:!words&&!set2.byColor});this.atlas=atlas2,gl2.bindTexture(gl2.TEXTURE_2D,this.atlasTex),gl2.pixelStorei(gl2.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.RGBA8,gl2.RGBA,gl2.UNSIGNED_BYTE,atlas2.canvas),gl2.pixelStorei(gl2.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),gl2.generateMipmap(gl2.TEXTURE_2D),gl2.bindTexture(gl2.TEXTURE_2D,this.descTex),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.RGBA8,160,3,0,gl2.RGBA,gl2.UNSIGNED_BYTE,atlas2.desc);let seq=words?chars.map(c=>atlas2.chars.indexOf(c)).slice(0,2048):[],bytes=new Uint8Array(Math.max(1,seq.length));seq.forEach((v,i)=>bytes[i]=Math.max(0,v)),gl2.bindTexture(gl2.TEXTURE_2D,this.textTex),gl2.pixelStorei(gl2.UNPACK_ALIGNMENT,1),gl2.texImage2D(gl2.TEXTURE_2D,0,gl2.R8,bytes.length,1,0,gl2.RED,gl2.UNSIGNED_BYTE,bytes),this.textN=seq.length}let atlas=this.atlas,gx=Math.max(1,Math.ceil(w/cellW)),gy=Math.max(1,Math.ceil(h2/cellH)),offX=Math.floor((gx*cellW-w)/2),offY=Math.floor((gy*cellH-h2)/2);this._size(this.grid,gx,gy);let page=__name(()=>{this._f("u_grid",gx,gy),this._f("u_cell",cellW,cellH),this._f("u_off",offX,offY),this._i("u_textN",words?this.textN:0)},"page");return this._use(gp),this._common(art,style,opts),page(),this._t("u_desc",this.descTex),this._i("u_n",atlas.n),this._f("u_g",set2.byColor&&!words?-1:art.match,art.edges,art.scatter,art.cover),this._i("u_edgeBase",atlas.edgeBase),this._t("u_text",this.textTex),this._quad(this.grid,gx,gy),this._use(dp),this._common(art,style,opts),page(),this._t("u_gridTex",this.grid.tex),this._t("u_atlas",this.atlasTex),this._f("u_atlasInfo",atlas.cols,atlas.rows,atlas.color?1:0),this._quad(target,w,h2),this.last={kind:"glyph",gx,gy,atlas,words},!0}text({colors=!1}={}){let gl2=this.gl,L=this.last;if(!L||L.kind!=="glyph"||gl2.isContextLost())return null;let{gx,gy,atlas}=L,data=new Uint8Array(gx*gy*4);gl2.bindFramebuffer(gl2.FRAMEBUFFER,this.grid.fbo),gl2.readPixels(0,0,gx,gy,gl2.RGBA,gl2.UNSIGNED_BYTE,data);let edge=atlas.edgeBase,lines=[];for(let y=0;y<gy;y++){let s="",row=gy-1-y;for(let x=0;x<gx;x++){let k=(row*gx+x)*4,gi=data[k],ch=data[k+3]>100?edge>=0&&gi>=edge?EDGE_GLYPHS[gi-edge]||" ":atlas.chars[gi]||" ":" ";s+=ch}lines.push(s.replace(/\s+$/,""))}let rgb=null;if(colors){let p=this._prog("small");if(p){this._size(this.small,gx,gy),this._use(p),this._t("u_src",this.srcTex),this._f("u_res",gx,gy),this._f("u_tone",0,0,0,1),this._f("u_lv",0,1),this._f("u_p",Math.max(0,Math.log2(Math.max(this.srcW/gx,this.srcH/gy,1))),0,0,0),this._quad(this.small,gx,gy);let px=new Uint8Array(gx*gy*4);gl2.readPixels(0,0,gx,gy,gl2.RGBA,gl2.UNSIGNED_BYTE,px),rgb=new Uint8Array(gx*gy*3);for(let y=0;y<gy;y++)for(let x=0;x<gx;x++){let k=((gy-1-y)*gx+x)*4;rgb.set([px[k],px[k+1],px[k+2]],(y*gx+x)*3)}}}return{cols:gx,rows:gy,lines,rgb}}dispose(){this.gl.getExtension("WEBGL_lose_context")?.loseContext()}};__name(_Stylize,"Stylize");var Stylize=_Stylize;var EDIT_VIDEO_MAX=60,ART_MAX_SIDE=4096,develop=null,exportDevelop=__name(()=>((!develop||develop.gl.isContextLost())&&(develop=new Develop),develop),"exportDevelop"),stylize=null,artSerial=0,exportStylize=__name(()=>((!stylize||stylize.gl.isContextLost())&&(stylize=new Stylize),stylize),"exportStylize");async function openClip(url){let v=document.createElement("video");return v.muted=!0,v.playsInline=!0,v.preload="auto",v.src=url,!await new Promise(resolve=>{if(v.readyState>=2)return resolve(!0);v.addEventListener("loadeddata",()=>resolve(!0),{once:!0}),v.addEventListener("error",()=>resolve(!1),{once:!0})})||!v.videoWidth?null:(Number.isFinite(v.duration)||(await new Promise(resolve=>{let done=__name(()=>{Number.isFinite(v.duration)&&(v.removeEventListener("durationchange",done),clearTimeout(timer),resolve())},"done"),timer=setTimeout(resolve,8e3);v.addEventListener("durationchange",done),v.currentTime=1e7}),await seek(v,0)),v)}__name(openClip,"openClip");function clipSpan(edit,duration){let v=edit.video,start3=Math.max(0,Math.min(v.start||0,duration)),end=v.end>start3?Math.min(v.end,duration):duration,speed=Math.min(4,Math.max(.25,v.speed||1)),length=Math.min(EDIT_VIDEO_MAX,(end-start3)/speed);return{start:start3,end:start3+length*speed,speed,length}}__name(clipSpan,"clipSpan");async function exportPhoto(img,edit,{width,height,format="png",quality=.94,artTime=0,artLoop:artLoop2=0}){await getLut(edit.film.lut);let r=exportRenderer(),styled=artOn(edit.art),sty=styled?exportStylize():null,max=styled?Math.min(r.maxSize,ART_MAX_SIDE,sty.gl.getParameter(sty.gl.MAX_TEXTURE_SIZE)):r.maxSize;if(width>max||height>max){let k=max/Math.max(width,height);width=Math.floor(width*k),height=Math.floor(height*k)}drawEdit(r,exportDevelop(),img,edit,{width,height,still:!0});let canvas2=styled?sty.render(r.canvas,edit.art,{width,height,time:artTime,loop:artLoop2,id:`x${++artSerial}`}):r.canvas,type=format==="jpg"?"image/jpeg":"image/png";return{blob:await new Promise((resolve,reject)=>canvas2.toBlob(b=>b?resolve(b):reject(new Error("The browser could not encode this picture.")),type,quality)),ext:format==="jpg"?"jpg":"png",width,height}}__name(exportPhoto,"exportPhoto");function exportSize(edit,srcW,srcH,{long,short}){let a=frameAspect(edit,srcW,srcH);return short?sizeForShort(a,short):sizeFor(a,long)}__name(exportSize,"exportSize");async function clipSound(file,edit,span){if(edit.video.muted||!(edit.video.volume>0)||!file)return null;let OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!OAC)return null;let decoded;try{decoded=await new OAC(2,1,48e3).decodeAudioData(await file.arrayBuffer())}catch{return null}let rate=48e3,ctx=new OAC(2,Math.max(1,Math.ceil(span.length*rate)),rate),src=ctx.createBufferSource();src.buffer=decoded,src.playbackRate.value=span.speed;let gain=ctx.createGain();return gain.gain.value=Math.min(2,edit.video.volume),src.connect(gain).connect(ctx.destination),src.start(0,span.start,span.length*span.speed),ctx.startRendering()}__name(clipSound,"clipSound");async function exportClip(url,file,edit,{width,height,fps=30,onProgress,signal}){if(!videoSupport().webcodecs)throw new Error("Video export needs a browser with WebCodecs: Chrome, Edge or Safari 17+.");let v=await openClip(url);if(!v)throw new Error("This video can\u2019t be read in this browser.");await getLut(edit.film.lut);let span=clipSpan(edit,v.duration),total=Math.max(1,Math.round(span.length*fps)),W=width-width%2,H=height-height%2,picked=await pickEncoderConfig("mp4",W,H,fps,videoBitrate(W,H,fps,"high"));if(!picked)throw new Error(`This browser cannot encode MP4 at ${W} \xD7 ${H}. Try a smaller size.`);let sound=await clipSound(file,edit,span).catch(()=>null),audio=sound?await pickAudio():null,mod=await import("../chunks/mp4-muxer-2RRV636R.js"),target=new mod.ArrayBufferTarget,muxer=new mod.Muxer({target,video:{codec:picked.mux,width:W,height:H,frameRate:fps},firstTimestampBehavior:"offset",fastStart:"in-memory",...sound&&audio?{audio:{codec:audio.mux,numberOfChannels:2,sampleRate:sound.sampleRate}}:{}}),error=null,enc=new VideoEncoder({output:__name((chunk,meta)=>muxer.addVideoChunk(chunk,meta),"output"),error:__name(e=>error=e,"error")});enc.configure(picked.config);let r=exportRenderer(),dev=exportDevelop(),gl2=r.gl,sty=artOn(edit.art)?exportStylize():null,artId=`x${++artSerial}`,fk=Math.min(1,4096/Math.max(v.videoWidth,v.videoHeight)),still=document.createElement("canvas");still.width=Math.max(2,Math.round(v.videoWidth*fk)),still.height=Math.max(2,Math.round(v.videoHeight*fk));let sctx=still.getContext("2d",{alpha:!1}),raw=new Uint8Array(W*H*4),yuv=null,keyEvery=Math.max(1,Math.round(fps*2));try{for(let f=0;f<total;f++){if(signal?.aborted)throw new DOMException("Export cancelled","AbortError");if(error)throw error;let t=f/fps;await seek(v,Math.min(span.start+t*span.speed,Math.max(0,v.duration-.001))),sctx.drawImage(v,0,0,still.width,still.height),drawEdit(r,dev,still,edit,{width:W,height:H,time:t,seconds:span.length,fresh:!0}),sty?(sty.render(r.canvas,edit.art,{width:W,height:H,time:t,id:artId}),sty.gl.bindFramebuffer(sty.gl.FRAMEBUFFER,null),sty.gl.readPixels(0,0,W,H,sty.gl.RGBA,sty.gl.UNSIGNED_BYTE,raw)):gl2.readPixels(0,0,W,H,gl2.RGBA,gl2.UNSIGNED_BYTE,raw),yuv=rgbaToI420(raw,W,H,{flipY:!0,out:yuv});let frame=new VideoFrame(yuv,{format:"I420",codedWidth:W,codedHeight:H,colorSpace:I420_COLOR_SPACE,timestamp:Math.round(f*1e6/fps),duration:Math.round(1e6/fps)});enc.encode(frame,{keyFrame:f%keyEvery===0}),frame.close(),await encoderRoom(enc,4),f%2===0&&(onProgress?.((f+1)/total*.95),await nextTask())}if(await enc.flush(),error)throw error;return sound&&audio&&await encodeSound(muxer,sound,audio.codec),muxer.finalize(),onProgress?.(1),{blob:new Blob([target.buffer],{type:"video/mp4"}),ext:"mp4",width:W,height:H,seconds:total/fps,sound:!!(sound&&audio)}}finally{enc.state!=="closed"&&enc.close(),v.removeAttribute("src"),v.load()}}__name(exportClip,"exportClip");async function exportLoop(img,edit,{width,height,fps=30,seconds=5,onProgress,signal}){if(!videoSupport().webcodecs)throw new Error("Video export needs a browser with WebCodecs: Chrome, Edge or Safari 17+.");await getLut(edit.film.lut);let W=width-width%2,H=height-height%2,total=Math.max(1,Math.round(seconds*fps)),picked=await pickEncoderConfig("mp4",W,H,fps,videoBitrate(W,H,fps,"high"));if(!picked)throw new Error(`This browser cannot encode MP4 at ${W} \xD7 ${H}. Try a smaller size.`);let mod=await import("../chunks/mp4-muxer-2RRV636R.js"),target=new mod.ArrayBufferTarget,muxer=new mod.Muxer({target,video:{codec:picked.mux,width:W,height:H,frameRate:fps},firstTimestampBehavior:"offset",fastStart:"in-memory"}),error=null,enc=new VideoEncoder({output:__name((chunk,meta)=>muxer.addVideoChunk(chunk,meta),"output"),error:__name(e=>error=e,"error")});enc.configure(picked.config);let r=exportRenderer();drawEdit(r,exportDevelop(),img,edit,{width:W,height:H,still:!0});let base=document.createElement("canvas");base.width=W,base.height=H,base.getContext("2d",{alpha:!1}).drawImage(r.canvas,0,0,W,H);let sty=exportStylize(),sgl=sty.gl,artId=`x${++artSerial}`,raw=new Uint8Array(W*H*4),yuv=null,keyEvery=Math.max(1,Math.round(fps*2));try{for(let f=0;f<total;f++){if(signal?.aborted)throw new DOMException("Export cancelled","AbortError");if(error)throw error;sty.render(f===0?base:null,edit.art,{width:W,height:H,time:f/fps,loop:total/fps,id:artId}),sgl.bindFramebuffer(sgl.FRAMEBUFFER,null),sgl.readPixels(0,0,W,H,sgl.RGBA,sgl.UNSIGNED_BYTE,raw),yuv=rgbaToI420(raw,W,H,{flipY:!0,out:yuv});let frame=new VideoFrame(yuv,{format:"I420",codedWidth:W,codedHeight:H,colorSpace:I420_COLOR_SPACE,timestamp:Math.round(f*1e6/fps),duration:Math.round(1e6/fps)});enc.encode(frame,{keyFrame:f%keyEvery===0}),frame.close(),await encoderRoom(enc,4),f%2===0&&(onProgress?.((f+1)/total*.97),await nextTask())}if(await enc.flush(),error)throw error;return muxer.finalize(),onProgress?.(1),{blob:new Blob([target.buffer],{type:"video/mp4"}),ext:"mp4",width:W,height:H,seconds:total/fps,sound:!1}}finally{enc.state!=="closed"&&enc.close()}}__name(exportLoop,"exportLoop");var PRESET_GROUPS=[{id:"aura",label:"Aura"},{id:"glow",label:"Glow"},{id:"screens",label:"Screens"},{id:"type",label:"Text"},{id:"print",label:"Print"},{id:"art",label:"Art"},{id:"retro",label:"Retro"},{id:"glitch",label:"Glitch"},{id:"dream",label:"Dream"}],ART_PRESETS=[],add2=__name((group2,id,name,style,set2={},o={})=>ART_PRESETS.push({id,name,group:group2,style,set:set2,...o}),"add");add2("aura","aura-silhouette","Silhouette","aura",{fxGrain:.14});add2("aura","aura-cutout","Cut-out","aura",{p8:1,detail:0,fxGrain:.1});add2("aura","aura-night","Night aura","aura",{ink2:"#3f6dff",paper:"#08090f",ink:"#000000",detail:.15,fxGrain:.14});add2("aura","aura-ember","Ember","aura",{ink2:"#ff3b1f",paper:"#e9e3db",ink:"#120a08",p1:1.2,fxGrain:.16},{pro:!0});add2("aura","aura-ice","Ice","aura",{ink2:"#4fc3ff",paper:"#0a0d12",ink:"#000000",p1:1.2,detail:.2,fxGrain:.16},{pro:!0});var OVER={bg:"dim",bgAmount:.4,lights:.5,lightsSoft:.16,lift:1,rest:.3},GLOW_CHARS={chars:"custom",text:" .:x+X0S8#@"};add2("glow","light-letters","Light letters","ascii-color",{...OVER,...GLOW_CHARS,font:"bold",size:12,aspect:.72,match:.25,p2:1,sat:.6,bright:.25,rest:.45,fxStreak:.8,fxStreakLen:.55,fxStreakAngle:180,fxStreakColor:.7,fxBloom:.5,fxBloomSize:.6,fxDots:.2,fxGrain:.08,fxVignette:.35});add2("glow","light-trails","Light trails","dream",{p1:.2,p2:.35,fxStreak:.9,fxStreakLen:.7,fxStreakAngle:0,fxStreakColor:1,fxBloom:.3,fxBloomSize:.7,fxChroma:.15,fxBright:-.12,fxContrast:.15,fxGrain:.1,fxVignette:.4});add2("glow","glow-crosses","Glow crosses","plus",{...OVER,lights:.45,bgAmount:.55,colorMode:"source",blend:"lighter",size:16,p1:.78,p2:.05,angle:0,sat:1.3,rest:.45,fxBloom:.6,fxBloomSize:.55,fxVignette:.3});add2("glow","light-dots","Light dots","halftone-color",{...OVER,lights:.48,bgAmount:.5,size:9,blend:"screen",angle:0,p1:.9,p2:.3,sat:1.25,rest:.1,fxBloom:.3,fxBloomSize:.4});add2("glow","amber-leds","Amber LEDs","halftone",{invert:!1,ink:"#ffb347",paper:"#030201",angle:0,size:15,p1:.95,p2:0,detail:.25,bright:.1,contrast:.5,fxBloom:.85,fxBloomSize:.5,fxGlow:.35,fxVignette:.3});add2("glow","glow-ascii","Glow ASCII","ascii-color",{...GLOW_CHARS,font:"bold",size:14,aspect:.72,match:.2,p1:1.2,p2:1,sat:1.1,bright:.35,contrast:.2,cover:.06,paper:"#000000",fxBloom:.9,fxBloomSize:.55,fxGlow:.6,fxBright:.1,fxContrast:.15});add2("glow","soft-code","Soft code","lightcode",{fxGrain:.1});add2("glow","sky-letters","Sky letters","ascii-color",{...OVER,...GLOW_CHARS,lights:.55,lightsSoft:.3,bgAmount:.7,rest:0,size:10,aspect:.8,match:.2,scatter:.35,coverage:.6,blend:"screen",p2:1,sat:.8,fxBloom:.25,fxGrain:.12});add2("glow","night-screen","Night screen","dream",{p1:.15,p2:.4,fxDots:.55,fxStreak:.4,fxStreakLen:.3,fxStreakAngle:90,fxBloom:.35,fxChroma:.3,fxNoise:.1,fxSat:1.3,fxBright:-.1,fxVignette:.55});add2("glow","star-shower","Star shower","starfield",{...OVER,lights:.5,colorMode:"source",blend:"lighter",coverage:.7,size:13,p1:1.2,rest:.45,fxStreak:.8,fxStreakLen:.5,fxStreakAngle:115,fxStreakColor:.8,fxBloom:.5,fxBloomSize:.6},{pro:!0});add2("glow","neon-rain","Neon rain","lines-v",{...OVER,lights:.4,colorMode:"source",size:7,p1:.9,rest:.4,fxStreak:.85,fxStreakLen:.8,fxStreakAngle:90,fxStreakColor:.6,fxBloom:.45,fxChroma:.2},{pro:!0});add2("glow","long-exposure","Long exposure","softblur",{p1:.05,fxStreak:1,fxStreakLen:1,fxStreakAngle:-20,fxStreakColor:.9,fxBloom:.25,fxBloomSize:.8,fxBright:-.1,fxGrain:.15,fxVignette:.4});add2("screens","terminal","Green terminal","ascii",{ink:"#42ff7b",paper:"#020a04",p4:.4,bright:.2,size:13,fxBloom:.55,fxBloomSize:.5,fxScan:.35,fxScanSize:.25,fxCurve:.25,fxVignette:.4});add2("screens","amber-crt","Amber monitor","ascii-detail",{ink:"#ffb347",paper:"#0b0500",p4:.3,bright:.25,size:12,fxBloom:.6,fxScan:.4,fxScanSize:.3,fxCurve:.3,fxVignette:.45,fxFlicker:.15});add2("screens","the-matrix","Digital rain","matrix",{fxBloom:.7,fxBloomSize:.6,fxVignette:.35,fxChroma:.1});add2("screens","mainframe","Mainframe","binary",{ink:"#8fd3ff",paper:"#01060f",p4:.6,bright:.25,size:12,fxBloom:.5,fxScan:.25,fxVignette:.4,anim:"shimmer",animAmount:.5});add2("screens","arcade","Arcade cabinet","pico",{size:10,fxScan:.5,fxScanSize:.35,fxMask:.5,fxCurve:.4,fxBloom:.45,fxVignette:.5});add2("screens","handheld","Handheld","gameboy",{size:9,p2:.2,fxVignette:.25,fxDots:.25});add2("screens","led-billboard","LED billboard","led",{size:12,p2:1,bright:.2,fxBloom:.6,fxBloomSize:.7,fxVignette:.3});add2("screens","stadium-screen","Stadium screen","led-rgb",{size:14,bright:.25,fxBloom:.4,fxVignette:.3},{pro:!0});add2("screens","old-tv","Old TV","tube",{size:7,p1:.8,p2:.7,p3:.6,fxBloom:.35,fxNoise:.12,fxVignette:.4,fxRoll:.2});add2("screens","security-cam","Security camera","nightvision",{p1:.6,p2:.8,p3:.4,fxScan:.3,fxScanSize:.2,fxInterlace:.3,fxNoise:.1});add2("screens","hud","Heads-up display","ascii-edges",{ink:"#5ef2ff",paper:"#020810",edges:1,size:11,p4:.4,bright:.3,fxBloom:.7,fxChroma:.2,fxVignette:.4},{pro:!0});add2("screens","e-ink","E-reader","dither-atkinson",{size:2,palette:"paperink",contrast:.15,fxGrain:.08});add2("type","typewriter","Typewriter","ascii-paper",{size:12,contrast:.4,fxGrain:.2,fxVignette:.25,fxDust:.2});add2("type","color-type","Color letters","ascii-color",{chars:"classic",size:11,match:.7,p2:1,bright:.15,fxBloom:.25});add2("type","neon-sign","Neon letters","ascii-color",{chars:"alpha",font:"sans",aspect:.7,size:14,p2:1,sat:1.6,bright:.2,fxBloom:.9,fxBloomSize:.7,fxGlow:.3});add2("type","blockprint","Block print","quadrants",{colorMode:"mono",ink:"#f3efe4",paper:"#111014",size:12,fxGrain:.12});add2("type","star-map","Star map","stars",{size:14,bright:.3,fxBloom:.7,fxBloomSize:.6,fxVignette:.5,anim:"shimmer",animAmount:.7});add2("type","love-letter","Love letter","hearts",{size:15,fxGrain:.1,fxVignette:.15},{pro:!0});add2("type","tokyo-night","Tokyo night","katakana",{colorMode:"map",map:"synth-sunset",size:15,bright:.3,fxBloom:.8,fxBloomSize:.6,fxChroma:.15,fxVignette:.35},{pro:!0});add2("type","chalkboard-math","Chalkboard","math",{size:15,bright:.2,fxGrain:.25,fxVignette:.3,fxDust:.3},{pro:!0});add2("type","emoji-mosaic","Emoji mosaic","emoji-squares",{size:16});add2("type","poster-words","Word poster","words",{text:"HUELOOP",size:18,detail:1,colorMode:"mono",ink:"#111111",paper:"#f2ead8",invert:!0,fxGrain:.15});add2("type","keyboard","Keyboard","keycaps",{size:28,fxVignette:.3},{pro:!0});add2("print","newspaper","Newspaper","newsprint",{size:8,contrast:.35,fxGrain:.2,fxVignette:.2,fxDust:.15});add2("print","comic-book","Comic book","comic",{size:14,p3:.8,fxHalftone:.2,fxFrame:.3});add2("print","pop-warhol","Pop art wall","popart",{p1:2,fxGrain:.08},{pro:!0});add2("print","riso-zine","Riso zine","riso",{size:8,p3:.5,p4:.8,fxGrain:.12},{pro:!0});add2("print","banknote","Banknote","engraving",{size:7,ink:"#1f3d2e",paper:"#e8e6cf",fxVignette:.2},{pro:!0});add2("print","old-woodcut","Old woodcut","woodcut",{size:11,fxGrain:.2,fxVignette:.3,fxDust:.2},{pro:!0});add2("print","magazine","Magazine print","cmyk",{size:8,fxGrain:.06});add2("print","neon-halftone","Neon halftone","halftone-color",{size:11,sat:1.6,fxBloom:.6,fxBloomSize:.6});add2("print","duo-poster","Duotone poster","duotone",{ink:"#ffd84d",paper:"#17136b",p1:.5,fxHalftone:.35,fxGrain:.1});add2("print","blue-ink","Ballpoint","crosshatch",{ink:"#1b2f8f",paper:"#f4f1e6",size:7,contrast:.35,fxGrain:.1});add2("print","stamp-red","Rubber stamp","stamp",{fxGrain:.2,fxDust:.25});add2("print","xerox","Photocopied flyer","photocopy",{p3:.9,fxGrain:.15});add2("art","oil-portrait","Oil on canvas","oil",{size:14,p3:.7,fxVignette:.25,fxGrain:.06});add2("art","water-sketch","Watercolor sketch","watercolor",{size:13,p1:.7,p3:.9,fxGrain:.05});add2("art","pencil-study","Pencil study","pencil",{size:9,p2:.8,fxVignette:.12});add2("art","ink-wash","Ink drawing","ink",{size:9,p2:.45,fxGrain:.08});add2("art","charcoal-life","Charcoal","charcoal",{size:12,fxGrain:.15},{pro:!0});add2("art","chalk-art","Chalk on board","chalk",{size:10,fxVignette:.3},{pro:!0});add2("art","cathedral","Cathedral window","stained",{size:30,fxBloom:.6,fxBloomSize:.6,fxVignette:.4},{pro:!0});add2("art","roman-mosaic","Roman mosaic","mosaic",{size:14,p1:.3,p2:.5,sat:1,bright:.15,fxGrain:.12,fxVignette:.2});add2("art","seurat","Sunday afternoon","pointillism",{size:10,p3:.7,fxGrain:.06});add2("art","paper-layers","Cut paper","papercut",{p1:6,p2:.9,fxGrain:.08});add2("art","embroidery","Embroidery","stitch",{size:14,contrast:.2,fxVignette:.15});add2("art","brick-build","Brick build","bricks-toy",{size:22,fxVignette:.2});add2("art","architect","Architect\u2019s plan","blueprint",{size:9,p2:1,fxGrain:.1,fxVignette:.25});add2("art","liquid-metal","Liquid metal","chrome",{p1:.35,fxBloom:.4,fxVignette:.3},{pro:!0});add2("retro","pixel-hero","Pixel hero","pixel",{size:9,autoN:14,p1:.5});add2("retro","c64-loader","Home computer","c64",{size:10,fxScan:.3,fxCurve:.2,fxVignette:.3},{pro:!0});add2("retro","mac-1984","Desktop 1984","dither-atkinson",{size:3,fxVignette:.1});add2("retro","cga-dos","DOS game","dither-cga",{size:4,fxScan:.25,fxCurve:.2},{pro:!0});add2("retro","teletext","Teletext","quadrants",{colorMode:"palette",palette:"rgb3",size:16,sat:1.5,fxScan:.2,fxBloom:.3});add2("retro","vhs-rental","Rental tape","vhs",{p1:.7,p2:.8,p3:.9,fxGrain:.2,fxVignette:.35,fxScan:.2,fxScanSize:.25});add2("retro","super8","Home movie","oldprint",{p1:.3,p3:.8,fxGrain:.35,fxDust:.5,fxFlicker:.3,fxJitter:.15,fxVignette:.3});add2("retro","polaroid","Instant photo","crossprocess",{p1:.7,fxFrame:.6,fxGrain:.15,fxVignette:.3,fxBloom:.2});add2("retro","daguerreotype","Silver plate","bleach",{p1:1,sat:0,fxVignette:.6,fxGrain:.25,fxDust:.4,fxTint:.25,fxTintColor:"#b9a27a"});add2("retro","3d-cinema","3D cinema","anaglyph",{p1:.8,fxGrain:.12,fxVignette:.25});add2("retro","thermal-cam","Thermal camera","thermal",{p1:.4,fxBlur:.15,fxScan:.12,fxNoise:.06});add2("glitch","signal-lost","Signal lost","slices",{p1:.6,p3:.6,fxSplit:.4,fxNoise:.12,fxScan:.25});add2("glitch","cyber-split","Cyber split","rgbsplit",{p1:.7,p2:.5,fxBloom:.4,fxScan:.2,fxVignette:.3});add2("glitch","moshed","Moshed","datamosh",{p1:.8,fxChroma:.3,fxGrain:.1},{pro:!0});add2("glitch","sorted-sky","Melting light","pixelsort",{p1:.9,p2:.3,fxBloom:.25},{pro:!0});add2("glitch","holo","Hologram","hologram",{fxBloom:.7,fxBloomSize:.6,fxScan:.3,fxFlicker:.2},{pro:!0});add2("glitch","dead-channel","Dead channel","static",{p1:.5,p2:.7,fxScan:.3,fxCurve:.3,fxVignette:.5});add2("glitch","broken-screen","Cracked screen","shatter",{p1:.3,p3:.9,fxSplit:.25,fxGlitch:.3},{pro:!0});add2("glitch","corrupt","Corrupted file","brokenblocks",{p1:.7,p2:.6,fxGlitch:.5,fxPoster:.2},{pro:!0});add2("glitch","ghost-tv","Ghost signal","badtv",{p1:.7,p3:.7,fxScan:.35,fxNoise:.12,fxBloom:.3});add2("dream","soft-glow","Soft glow","dream",{p1:.6,p2:1,fxVignette:.2,fxGrain:.08});add2("dream","rainy-window","Rainy window","rain",{p1:.5,p2:.8,fxVignette:.3,fxBloom:.25},{pro:!0});add2("dream","shower-glass","Privacy glass","fluted",{size:24,p1:.45,p2:.3,fxBloom:.2});add2("dream","underwater","Underwater","water",{p1:.7,p2:.8,fxTint:.3,fxTintColor:"#2bb5c9",fxVignette:.35,fxBloom:.25});add2("dream","prism-light","Prism light","prism",{p1:.9,p2:.5,fxBloom:.35},{pro:!0});add2("dream","miniature","Miniature world","tiltshift",{p1:.9,p2:.3,detail:.9,fxSharpen:.3});add2("dream","mandala","Mandala","kaleido",{p1:8,p2:.6,fxBloom:.3,fxVignette:.3});add2("dream","vapor","Vaporwave","gradmap",{map:"vaporwave",p1:.3,fxScan:.2,fxBloom:.5,fxChroma:.2,fxGrain:.1});add2("dream","sunset-map","Sunset tones","gradmap",{map:"synth-sunset",p1:.25,fxBloom:.35,fxGrain:.12,fxVignette:.25});add2("dream","aura-haze","Aura haze","gradmap",{map:"aura-cosmic",p1:.1,fxBlur:.35,fxBloom:.6,fxGrain:.2});add2("dream","night-city","Neon city","neon",{p2:1.2,fxBloom:.7,fxBloomSize:.7,fxChroma:.15},{pro:!0});add2("dream","frost","Frosted","frosted",{p1:.7,p2:.5,p3:.8,fxBloom:.3});var presetById=__name(id=>ART_PRESETS.find(p=>p.id===id)||null,"presetById"),presetIsPro=__name(p=>!!p.pro||!!styleById(p.style)?.pro,"presetIsPro");function withPreset(art,id){let p=presetById(id);if(!p)return art;let d=artDefaults(),next=withStyle(art,p.style);for(let k of FX_KEYS)next[k]=d[k];return Object.assign(next,p.set),next.preset=p.id,p.set.map&&(next.mapColors=[]),next}__name(withPreset,"withPreset");var TAB_KEY="hueloop:edit:art-tab",FAV_KEY="hueloop:edit:art-favs",read=__name(k=>{try{return localStorage.getItem(k)}catch{return null}},"read"),write=__name((k,v)=>{try{localStorage.setItem(k,v)}catch{}},"write"),stripCss=__name(colors=>{let n=colors.length;return`linear-gradient(90deg, ${colors.map((c,i)=>`${c} ${(i/n*100).toFixed(2)}% ${((i+1)/n*100).toFixed(2)}%`).join(", ")})`},"stripCss");function group(controls,cls="ed-art-group"){return{el:h("div",{class:cls},controls.map(c=>c.el)),controls,sync(s){for(let c of controls){let show=!c.when||c.when(s);c.el.hidden=!show,show&&c.sync?.(s)}}}}__name(group,"group");var FAMILY_BLURB={text:"Rebuilds your picture from letters and symbols, picked one by one to match its light and its shapes.",pixel:"Rebuilds your picture from pixels, tiles, bricks or beads, in its own colors or a palette.",print:"Prints your picture the way a press does: dots, lines and inks that build its tones.",lines:"Draws your picture with lines and marks that swell where it is light.",sketch:"Redraws your picture by hand: its edges as lines, its darks as shading.",color:"Reads the light of your picture through new colors.",glitch:"Breaks your picture up like a bad signal: shifted colors, torn lines, moving noise.",glass:"Shows your picture through glass, water or mirrors that bend it.",blur:"Puts part of your picture out of focus, the way a lens does.",paint:"Paints your picture: brush marks, washes and paper."},PRO_PERKS=__name(()=>{let n=STYLES.filter(x=>x.pro).length;return[`All ${STYLES.length} styles and ${ART_PRESETS.length} presets: the ${n} Pro styles unlocked`,"Videos in 1440p and 4K, at 60 frames a second, and longer loops","Unlimited exports: no daily limit","Every Pro background in the studio, with no watermark","Every style we add, included"]},"PRO_PERKS");function createArtView({store,media,isPro,upgrade=null,snapshot,getText,onReset,rightHost=null,unlock=null,getTime=null}){let A=__name(s=>s.art,"A"),showAi=null,pickSub=null;onDepth(()=>showAi?.()),onSelect(()=>showAi?.());let cur=__name(()=>styleById(store.state.art.style),"cur"),styleDef=__name(k=>()=>cur()?.set[k]??artDefaults()[k],"styleDef"),S=__name((k,label,min,max,step=.01,extra={})=>slider(store,{path:`art.${k}`,label,min,max,step,def:styleDef(k),...extra}),"S"),favs=new Set;try{favs=new Set(JSON.parse(read(FAV_KEY)||"[]").filter(x=>typeof x=="string"))}catch{favs=new Set}let saveFavs=__name(()=>write(FAV_KEY,JSON.stringify([...favs])),"saveFavs"),thumbs={sty:null,failed:!1,snap:null,key:"",queue:[],raf:0,serial:0,base:"",timer:0},visible=!1,byEl=new Map,io=typeof IntersectionObserver=="function"?new IntersectionObserver(entries=>{for(let e of entries){let t=byEl.get(e.target);t&&(t.seen=e.isIntersecting,t.seen?enqueue(t):t.painted&&(t.cv.width=2,t.cv.height=2,t.painted="",t.el.classList.remove("has-pic")))}},{rootMargin:"500px"}):null;function enqueue(t){!thumbs.snap||t.painted===thumbs.key||t.queued||(t.queued=!0,thumbs.queue.push(t),thumbs.raf||(thumbs.raf=requestAnimationFrame(pump)))}__name(enqueue,"enqueue");function pump(){thumbs.raf=0;let t0=performance.now();for(;thumbs.queue.length&&performance.now()-t0<12;){let t=thumbs.queue.shift();t.queued=!1,!(!visible||io&&!t.seen||t.painted===thumbs.key)&&paint2(t)}thumbs.queue.length&&(thumbs.raf=requestAnimationFrame(pump))}__name(pump,"pump");function engine(){if(thumbs.failed)return null;if(thumbs.sty&&!thumbs.sty.gl.isContextLost())return thumbs.sty;try{thumbs.sty=new Stylize}catch{thumbs.failed=!0,thumbs.sty=null}return thumbs.sty}__name(engine,"engine");function paint2(t){let snap=thumbs.snap,sty=engine();if(!snap||!sty)return;let side=snap.width;try{sty.render(snap,t.art,{width:side,height:side,time:1.3,scale:side/300,id:thumbs.key}),t.cv.width!==side&&(t.cv.width=side,t.cv.height=side);let ctx=t.cv.getContext("2d");ctx.clearRect(0,0,side,side),ctx.drawImage(sty.canvas,0,0,side,side),t.painted=thumbs.key,t.el.classList.add("has-pic")}catch(e){console.error(e)}}__name(paint2,"paint");function refreshSnap(){if(clearTimeout(thumbs.timer),!visible||!media())return;let side=Math.round(150*Math.min(2,window.devicePixelRatio||1)),snap=snapshot(side);if(snap){thumbs.snap=snap,thumbs.key=`t${++thumbs.serial}`,thumbs.base=baseKey(store.state);for(let t of byEl.values())(!io||t.seen)&&enqueue(t)}}__name(refreshSnap,"refreshSnap");let baseKey=__name(s=>JSON.stringify({...s,art:0,video:0}),"baseKey");function snapLater(s){!visible||!media()||thumbs.snap&&baseKey(s)===thumbs.base||(clearTimeout(thumbs.timer),thumbs.timer=setTimeout(refreshSnap,thumbs.snap?500:0))}__name(snapLater,"snapLater");function tile2({key,name,pro:pro2,art,title,onPick}){let cv=h("canvas",{class:"ed-art-pic",width:2,height:2}),pickBtn=h("button",{type:"button",class:"ed-art-pick",title:title||name,onclick:onPick},cv,h("span",{class:"ed-art-name"},h("span",{class:"ed-art-label"},name),pro2?h("span",{class:"ed-pro-tag"},"Pro"):null)),favBtn=key?h("button",{type:"button",class:"ed-art-fav",title:"Save to your list","aria-label":`Save ${name}`,onclick:__name(()=>{favs.has(key)?favs.delete(key):favs.add(key),saveFavs(),favBtn.classList.toggle("on",favs.has(key)),filter()},"onclick")},icon("bookmark",13)):null;favBtn?.classList.toggle("on",favs.has(key));let el=h("div",{class:"ed-art-tile"},pickBtn,favBtn),t={el,cv,art,key,name:name.toLowerCase(),seen:!1,queued:!1,painted:""};return byEl.set(el,t),io?.observe(el),t}__name(tile2,"tile");let pickStyle=__name(id=>store.update(s=>{s.art=withStyle(s.art,id)},{path:"art.style"}),"pickStyle"),pickPreset=__name(id=>store.update(s=>{s.art=withPreset(s.art,id)},{path:"art.style"}),"pickPreset");function pair(art,side){let before=snapshot(side),sty=engine();if(!before||!sty)return null;let after=document.createElement("canvas");after.width=side,after.height=side;try{sty.render(before,art,{width:side,height:side,time:1.3,scale:side/620,id:`u${++thumbs.serial}`}),after.getContext("2d").drawImage(sty.canvas,0,0,side,side)}catch{return null}return{before,after}}__name(pair,"pair");function choose(kind,id){let preset=kind==="preset"?presetById(id):null,st=styleById(preset?preset.style:id),apply=__name(()=>(kind==="preset"?pickPreset:pickStyle)(id),"apply");if(!(!!st&&(preset?presetIsPro(preset):!!st.pro)&&!isPro()))return apply();let art=kind==="preset"?withPreset(artDefaults(),id):withStyle(artDefaults(),id),side=Math.round(Math.min(720,520*Math.min(2,window.devicePixelRatio||1))),pics=media()?pair(art,side):null,name0=preset?preset.name:st.name;if(!pics||!unlock)return upgrade?.(`\u201C${name0}\u201D is a Pro style.`);let fam=FAMILIES.find(f=>f.id===st.fam),name=preset?preset.name:st.name,others=STYLES.filter(x=>x.pro).length-1;unlock.open({kind:"style",name,tags:[fam?.label,preset?st.name:null,"Pro"].filter(Boolean),title:`Unlock ${name} and ${others} other Pro styles`,text:`${FAMILY_BLURB[st.fam]||""} This is your own picture: drag the bar to compare.`,before:pics.before,after:pics.after,perks:PRO_PERKS(),reason:`\u201C${name}\u201D is a Pro style.`})}__name(choose,"choose");let noneTile=tile2({key:"",name:"None",art:artDefaults(),title:"Your picture without a style",onPick:__name(()=>store.update(s=>{s.art={...withStyle(s.art,""),...Object.fromEntries(FX_KEYS.map(k=>[k,artDefaults()[k]]))}},{path:"art.style"}),"onPick")});noneTile.fam="*";let styleTiles=STYLES.map(st=>{let t=tile2({key:`s:${st.id}`,name:st.name,pro:!!st.pro,art:withStyle(artDefaults(),st.id),onPick:__name(()=>choose("style",st.id),"onPick")});return t.id=st.id,t.fam=st.fam,t.search=`${st.name} ${FAMILIES.find(f=>f.id===st.fam)?.label||""}`.toLowerCase(),t}),presetTiles=ART_PRESETS.map(p=>{let t=tile2({key:`p:${p.id}`,name:p.name,pro:presetIsPro(p),art:withPreset(artDefaults(),p.id),onPick:__name(()=>choose("preset",p.id),"onPick")});return t.id=p.id,t.fam=p.group,t.search=`${p.name} ${styleById(p.style)?.name||""} ${PRESET_GROUPS.find(g2=>g2.id===p.group)?.label||""}`.toLowerCase(),t}),filters={styles:{fam:"all",q:""},presets:{fam:"all",q:""}};function browser(kind,tiles,families,placeholder){let f=filters[kind],input=h("input",{type:"search",class:"ed-art-search",placeholder,"aria-label":placeholder,spellcheck:"false"});input.addEventListener("input",()=>{f.q=input.value.trim().toLowerCase(),f.q&&f.fam!=="saved"&&(f.fam="all"),filter()});let chip=__name((id,label,ic)=>h("button",{type:"button",class:`filter-chip${ic?" fav-chip":""}`,"data-f":id,onclick:__name(()=>{f.fam=id,filter()},"onclick")},ic?icon(ic,12):null,label),"chip"),chips=[chip("all","All"),chip("saved","Saved","bookmark"),...families.map(x=>chip(x.id,x.label))],empty2=h("p",{class:"note ed-art-empty",hidden:!0}),grid=h("div",{class:"ed-art-grid"},kind==="styles"?noneTile.el:null,tiles.map(t=>t.el)),lucky=h("button",{type:"button",class:"btn small ed-art-lucky",title:"Pick one at random",onclick:__name(()=>{let shown2=tiles.filter(t2=>!t2.el.hidden),t=shown2[Math.floor(Math.random()*shown2.length)];t&&(choose(kind==="styles"?"style":"preset",t.id),t.el.scrollIntoView({block:"nearest",behavior:"smooth"}))},"onclick")},icon("dice",15),"Surprise me");return{el:h("div",{class:"ed-art-browser"},h("div",{class:"ed-art-find"},input,lucky),h("div",{class:"ed-chips ed-art-chips"},chips),empty2,grid),chips,empty:empty2,tiles,f}}__name(browser,"browser");let stylesPane=browser("styles",styleTiles,FAMILIES,`Search ${STYLES.length} styles`),presetsPane=browser("presets",presetTiles,PRESET_GROUPS,`Search ${ART_PRESETS.length} presets`);function filter(){for(let pane of[stylesPane,presetsPane]){let{f}=pane,n=0;for(let t of pane.tiles){let ok=(f.fam==="all"||(f.fam==="saved"?favs.has(t.key):t.fam===f.fam))&&(!f.q||t.search.includes(f.q));t.el.hidden=!ok,ok&&n++}pane===stylesPane&&(noneTile.el.hidden=f.fam!=="all"||!!f.q),pane.chips.forEach(c=>c.classList.toggle("active",c.dataset.f===f.fam)),pane.empty.hidden=n>0,pane.empty.textContent=f.fam==="saved"&&!f.q?"Nothing saved yet: tap the bookmark on any tile to keep it here.":"Nothing matches that search."}}__name(filter,"filter");function markTiles(s){let a=A(s);noneTile.el.classList.toggle("active",!a.style&&!fxOn(a));for(let t of styleTiles)t.el.classList.toggle("active",t.id===a.style);for(let t of presetTiles)t.el.classList.toggle("active",t.id===a.preset)}__name(markTiles,"markTiles");function paletteBlock(when){let groups=[...ART_PALETTE_GROUPS,{id:"hl",label:"Hueloop"},{id:"custom",label:"Your own"}],grp="",groupOf=__name(id=>id==="auto"?"auto":id==="custom"?"custom":id.startsWith("hl:")?"hl":ART_PALETTES.find(p=>p.id===id)?.group||"retro","groupOf"),chips=groups.map(g2=>h("button",{type:"button",class:"filter-chip","data-g":g2.id,onclick:__name(()=>{grp=g2.id,g2.id==="auto"&&store.set("art.palette","auto"),g2.id==="custom"&&makeOwn(),paintGrid()},"onclick")},g2.label)),grid=h("div",{class:"ed-grade-grid"}),swatches=h("div",{class:"ed-art-swatches"}),makeOwn=__name(()=>{let a=store.state.art;if(a.palette==="custom"&&a.paletteColors.length>=2)return;let from=paletteColors(a,thumbs.sty?.auto).slice(0,12);store.setMany({"art.palette":"custom","art.paletteColors":from.length>=2?[...from]:["#000000","#ffffff"]},{path:"art.palette"})},"makeOwn");function paintGrid(){chips.forEach(c=>c.classList.toggle("active",c.dataset.g===grp));let list=grp==="hl"?PALETTES.map(p=>({id:`hl:${p.id}`,name:p.name,colors:p.colors})):grp==="auto"||grp==="custom"?[]:ART_PALETTES.filter(p=>p.group===grp);grid.replaceChildren(...list.map(p=>h("button",{type:"button",class:"ed-grade","data-id":p.id,title:`${p.name}: ${p.colors.length} colors`,onclick:__name(()=>store.set("art.palette",p.id),"onclick")},h("span",{class:"ed-grade-strip",style:{background:stripCss(p.colors)}}),h("span",{class:"ed-grade-name"},p.name)))),grid.hidden=!list.length,mark2(store.state)}__name(paintGrid,"paintGrid");function mark2(s){for(let b of grid.children)b.classList.toggle("active",b.dataset.id===A(s).palette)}__name(mark2,"mark");function paintSwatches(s){let cols=A(s).paletteColors,own=A(s).palette==="custom";if(swatches.hidden=!own,!own)return;let setAt=__name((i,v,commit)=>{let next=[...store.state.art.paletteColors];next[i]=v,store.set("art.paletteColors",next,{commit})},"setAt");swatches.children.length!==cols.length+1?swatches.replaceChildren(...cols.map((c,i)=>{let inp=h("input",{type:"color",value:c,"aria-label":`Color ${i+1}`});inp.addEventListener("input",()=>setAt(i,inp.value,!1)),inp.addEventListener("change",()=>store.commit());let x=cols.length>2?h("button",{type:"button",class:"ed-art-swatch-x",title:"Remove this color","aria-label":`Remove color ${i+1}`,onclick:__name(()=>store.set("art.paletteColors",store.state.art.paletteColors.filter((_,k)=>k!==i)),"onclick")},icon("close",9)):null;return h("span",{class:"ed-art-swatch"},inp,x)}),h("button",{type:"button",class:"ed-art-swatch-add",title:"Add a color","aria-label":"Add a color",disabled:cols.length>=16,onclick:__name(()=>store.set("art.paletteColors",[...store.state.art.paletteColors,"#808080"]),"onclick")},icon("plus",13))):cols.forEach((c,i)=>{let inp=swatches.children[i].querySelector("input");inp&&document.activeElement!==inp&&inp.value!==c&&(inp.value=c)})}__name(paintSwatches,"paintSwatches");let count=S("autoN",CONTROLS.autoN[0],2,16,1,{hint:CONTROLS.autoN[4],when:__name(s=>A(s).palette==="auto","when")}),autoNote=note("The colors are taken from your own picture.",{when:__name(s=>A(s).palette==="auto","when")}),edit=button("Change these colors",{iconName:"pencil",onClick:__name(()=>{grp="custom",makeOwn(),paintGrid()},"onClick"),when:__name(s=>A(s).palette!=="custom"&&A(s).palette!=="auto","when")}),inner=group([custom(h("div",{class:"ed-chips"},chips)),custom(grid),autoNote,count,custom(swatches),edit],"ed-art-palette");return{el:inner.el,when,sync(s){let g2=groupOf(A(s).palette);(!grp||g2!==grp&&(g2==="custom"||g2==="auto"||grp==="custom"||grp==="auto"))&&(grp=g2,paintGrid()),inner.sync(s),grid.hidden=grp==="auto"||grp==="custom",mark2(s),paintSwatches(s)}}}__name(paletteBlock,"paletteBlock");function mapBlock(when){let grp="",chips=PALETTE_GROUPS.map(g2=>h("button",{type:"button",class:"filter-chip","data-g":g2.id,onclick:__name(()=>{grp=g2.id,paintGrid()},"onclick")},g2.label)),grid=h("div",{class:"ed-grade-grid"});function paintGrid(){chips.forEach(c=>c.classList.toggle("active",c.dataset.g===grp)),grid.replaceChildren(...PALETTES.filter(p=>p.group===grp).map(p=>h("button",{type:"button",class:"ed-grade","data-id":p.id,title:p.name,onclick:__name(()=>store.setMany({"art.map":p.id,"art.mapColors":[]},{path:"art.map"}),"onclick")},h("span",{class:"ed-grade-strip",style:{background:paletteCss(p)}}),h("span",{class:"ed-grade-name"},p.name))));for(let b of grid.children)b.classList.toggle("active",b.dataset.id===store.state.art.map)}return __name(paintGrid,"paintGrid"),{el:h("div",{class:"ed-art-palette"},h("div",{class:"ed-chips"},chips),grid),when,sync(s){grp||(grp=PALETTES.find(p=>p.id===A(s).map)?.group||PALETTE_GROUPS[0].id,paintGrid());for(let b of grid.children)b.classList.toggle("active",b.dataset.id===A(s).map)}}}__name(mapBlock,"mapBlock");function looksRow(item){let keys=[...new Set(item.looks.flatMap(l=>Object.keys(l.set)))],btns=item.looks.map(l=>{let b=h("button",{type:"button",class:"ed-art-look",title:l.name,"aria-label":l.name,onclick:__name(()=>store.setMany(Object.fromEntries(Object.entries(l.set).map(([k,v])=>[`art.${k}`,v])),{path:"art.colors"}),"onclick")},h("span",{class:"ed-art-look-light"}),h("span",{class:"ed-art-look-shape"}));return b.style.background=l.set.paper||"#111",b.style.setProperty("--light",l.set.ink2||l.set.ink||"#fff"),b.style.setProperty("--shape",l.set.ink||"#000"),b}),el=h("div",{class:"ed-art-looks-wrap"},h("div",{class:"ctl-label"},item.label||"Colors"),h("div",{class:"ed-art-looks"},btns));return custom(el,{sync:__name(s=>{let a=A(s);item.looks.forEach((l,i)=>btns[i].classList.toggle("active",keys.every(k=>l.set[k]===void 0||String(a[k]).toLowerCase()===String(l.set[k]).toLowerCase())))},"sync")})}__name(looksRow,"looksRow");function controlsFor(item,st){if(typeof item=="object")return item.looks?[looksRow(item)]:item.min===void 0?[color(store,{path:`art.${item.k}`,label:item.label})]:item.options?[segmented(store,{path:`art.${item.k}`,label:item.label,hint:item.hint,options:item.options.map((label,i)=>({value:item.min+i*(item.step||1),label}))})]:[S(item.k,item.label,item.min,item.max,item.step??.01,{hint:item.hint})];if(CONTROLS[item]){let[label,min,max,step,hint]=CONTROLS[item];return[S(item,label,min,max,step,{hint,center:item==="sat"?1:void 0})]}if(item==="chars")return[select(store,{path:"art.chars",label:"Characters",options:CHARSETS.map(c=>({value:c.id,label:c.label}))}),textField(store,{path:"art.text",label:"Your characters, from light to dark",max:200,when:__name(s=>A(s).chars==="custom","when")})];if(item==="text")return[textField(store,{path:"art.text",label:"Your words",rows:2,max:600})];if(item==="font")return[select(store,{path:"art.font",label:"Font",options:FONTS})];if(item==="algo")return[select(store,{path:"art.algo",label:"Pattern",options:DITHER_ALGOS,hint:"How the steps between colors are made"})];if(item==="palette")return[paletteBlock()];if(item==="map")return[mapBlock()];if(item==="bg")return[select(store,{path:"art.bg",label:"Behind",options:BG_MODES,hint:"What shows between the marks"}),S("bgAmount",CONTROLS.bgAmount[0],0,1,.01,{when:__name(s=>A(s).bg==="dim"||A(s).bg==="blur","when")}),S("bgSoft",CONTROLS.bgSoft[0],0,1,.01,{when:__name(s=>A(s).bg==="blur","when")}),S("markGlow",CONTROLS.markGlow[0],0,1,.01,{hint:CONTROLS.markGlow[4]}),S("markSplit",CONTROLS.markSplit[0],0,1,.01,{hint:CONTROLS.markSplit[4]}),select(store,{path:"art.blend",label:"Blend",options:BLENDS,hint:"How the marks are laid over what is behind: Screen, Lighter and Color dodge make them glow over a picture"}),S("markOpacity",CONTROLS.markOpacity[0],0,1,.01,{hint:CONTROLS.markOpacity[4]}),S("coverage",CONTROLS.coverage[0],.05,1,.01,{hint:CONTROLS.coverage[4],when:__name(()=>["glyph","cell","shape"].includes(st.prog),"when")})];if(item==="colors"){let hasBg=st.ui.includes("bg");return[segmented(store,{path:"art.colorMode",label:"Colors",options:COLOR_MODES}),color(store,{path:"art.ink",label:"Ink",when:__name(s=>A(s).colorMode==="mono","when")}),paletteBlock(s=>A(s).colorMode==="palette"),mapBlock(s=>A(s).colorMode==="map"),S("lift",CONTROLS.lift[0],0,1,.01,{hint:CONTROLS.lift[4],when:__name(s=>A(s).colorMode==="source"&&st.prog!=="glyph"&&hasBg,"when")}),color(store,{path:"art.paper",label:"Paper",when:__name(s=>!hasBg||A(s).bg==="paper","when")}),toggle(store,{path:"art.invert",label:"Invert",hint:"Swap light and dark: marks where the picture is dark"})]}return[]}__name(controlsFor,"controlsFor");function shuffle(){let st=cur();if(!st)return;let skip=["size","amount","bright","contrast","sat","bgAmount","aspect","cover","autoN","animSpeed","animAmount"],out={};for(let item of st.ui){let m=typeof item=="object"?item.min===void 0?null:item:CONTROLS[item]?{k:item,min:CONTROLS[item][1],max:CONTROLS[item][2],step:CONTROLS[item][3]}:null;if(!m||skip.includes(m.k)||m.k==="seed")continue;let base=st.set[m.k]??artDefaults()[m.k],span=m.max-m.min,step=m.step||.01,v=Math.min(m.max,Math.max(m.min,base+(Math.random()-.5)*span*.7));out[`art.${m.k}`]=+(Math.round(v/step)*step).toFixed(4)}out["art.seed"]=Math.floor(Math.random()*50),store.setMany(out,{path:"art.shuffle"}),store.commit()}__name(shuffle,"shuffle");let esc=__name(t=>t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"),"esc"),fileName=__name(()=>slug((media()?.name||"picture").replace(/\.\w+$/,""))||"picture","fileName");function page(colors){let t=getText({colors});return!t||!t.lines.some(l=>l.trim())?(toast("There is no text to copy from this style",{error:!0}),null):t}__name(page,"page");async function copyText(){let t=page(!1);if(t)try{await navigator.clipboard.writeText(t.lines.join(`
`)),toast(`Copied: ${t.cols} \xD7 ${t.rows} characters`)}catch{toast("The browser did not allow copying: save it as a file instead",{error:!0})}}__name(copyText,"copyText");async function saveText(){let t=page(!1);t&&await downloadBlob(new Blob([`${t.lines.join(`
`)}
`],{type:"text/plain;charset=utf-8"}),`${fileName()}-hueloop.txt`)&&toast("Text saved")}__name(saveText,"saveText");async function saveHtml(){let a=store.state.art,own=a.colorMode==="source"||a.colorMode==="palette",t=page(own);if(!t)return;let rows=t.lines.map((line2,y)=>{if(!t.rgb)return esc(line2);let chars=Array.from(line2),out="",run2="",last="",flush=__name(()=>{run2&&(out+=last?`<span style="color:${last}">${esc(run2)}</span>`:esc(run2)),run2=""},"flush");return chars.forEach((ch,x)=>{let k=(y*t.cols+x)*3,q=__name(v=>Math.min(255,Math.round(v/17)*17).toString(16).padStart(2,"0"),"q"),c=ch===" "||x>=t.cols?last:`#${q(t.rgb[k])}${q(t.rgb[k+1])}${q(t.rgb[k+2])}`;c!==last&&flush(),last=c,run2+=ch}),flush(),out}),font=(FONTS.find(f=>f.value===a.font)||FONTS[0]).css.replace("SIZEpx","10px"),paper=a.bg==="paper"?a.paper:"#000000",html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fileName())}</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: ${paper}; }
  pre { margin: 0; padding: 16px; font: ${font}; line-height: ${(.6/Math.max(.35,a.aspect)).toFixed(3)}; color: ${a.ink}; white-space: pre; }
</style>
</head>
<body>
<pre>${rows.join(`
`)}</pre>
</body>
</html>
`;await downloadBlob(new Blob([html],{type:"text/html;charset=utf-8"}),`${fileName()}-hueloop.html`)&&toast("Web page saved")}__name(saveHtml,"saveHtml");let tuneHost=h("div",{class:"ed-art-tune"}),tuneFor=null,tune=null;function buildTune(st){if(!st){let go=h("button",{type:"button",class:"btn small ed-art-choose",onclick:__name(()=>setTab("styles"),"onclick")},icon("grid",15),"Choose a style");tuneHost.replaceChildren(h("div",{class:"ed-art-none"},h("span",{class:"ed-art-none-ic"},icon("brush",22)),h("strong",null,"No style yet"),h("p",{class:"note"},"Pick a style or a preset on the left: its settings show here, and change the picture as you move them.")),go),tune=null;return}let fam=FAMILIES.find(f=>f.id===st.fam)?.label||"",setMotion=__name(on=>{let a=store.state.art;if(!on){store.setMany({"art.play":!1,"art.freeze":Math.round((getTime?.()??1.3)*100)/100},{path:"art.play"});return}artCanMove(a)?store.set("art.play",!0):ANIM_PROGS.includes(st.prog)?store.setMany({"art.play":!0,"art.anim":"shimmer","art.animAmount":.25,"art.animSpeed":1},{path:"art.play"}):toast("This style has no motion of its own. In Finish, Glitch, Jitter, Rolling band or Flicker make it move.",{ms:5200})},"setMotion"),motionBtns=[["still","Still","still"],["motion","Motion","motion"]].map(([id,label,ic])=>h("button",{type:"button",class:"seg-btn","data-m":id,title:id==="still"?"A picture: the style holds still":"The style moves: export it as a video loop",onclick:__name(()=>setMotion(id==="motion"),"onclick")},icon(ic,13),label)),motionSeg=h("div",{class:"segmented ed-art-motion",role:"group","aria-label":"Still or motion"},motionBtns),motionCtl={el:motionSeg,sync:__name(s=>{let moving2=A(s).play!==!1&&artCanMove(A(s));motionBtns[0].classList.toggle("active",!moving2),motionBtns[1].classList.toggle("active",moving2)},"sync")},head=h("div",{class:"ed-art-head"},h("div",{class:"ed-art-title"},h("strong",null,st.name),h("span",{class:"ed-art-fam"},fam),st.pro?h("span",{class:"ed-pro-tag"},"Pro"):null),motionSeg,h("div",{class:"ed-tools"},h("button",{type:"button",class:"btn small",title:"Another take on this style",onclick:shuffle},icon("dice",15),"Shuffle"),h("button",{type:"button",class:"btn small",title:"This style as it started",onclick:__name(()=>pickStyle(st.id),"onclick")},icon("reset",15),"Reset"))),list=[],inside=[motionCtl];st.pro&&list.push(note("A Pro style: saving with it needs Pro.",{when:__name(()=>!isPro(),"when")}));let moving=__name(x=>A(x).play!==!1&&artCanMove(A(x)),"moving");if(ANIM_PROGS.includes(st.prog)){let s=section({id:"art-anim",title:"Motion",open:!0,items:[select(store,{path:"art.anim",label:"Kind",options:ANIMS,hint:"How the marks move: export it as a video"}),S("animAmount",CONTROLS.animAmount[0],0,1,.01,{when:__name(x=>A(x).anim!=="none","when"),hint:"A touch keeps the picture as it is; more makes the motion stronger"}),S("animSpeed",CONTROLS.animSpeed[0],.1,4,.05,{when:__name(x=>A(x).anim!=="none","when")}),note("On a photo, export \u201CLoop (MP4)\u201D to keep the motion.",{when:__name(x=>A(x).anim!=="none"&&media()?.kind!=="video","when")})]});s.el.classList.add("ed-motion-sec"),list.push({el:s.el,when:moving}),inside.push(...s.controls)}{let on=__name(x=>A(x).area!=="all","on"),shaped=__name(x=>["side","circle","band"].includes(A(x).area),"shaped"),lined=__name(x=>A(x).area==="side"||A(x).area==="band","lined"),sel=__name(x=>A(x).area==="select","sel"),AS=__name((k,label,min,max,step,extra={})=>slider(store,{path:`art.${k}`,label,min,max,step,def:artDefaults()[k],...extra}),"AS"),statusEl=h("p",{class:"note ed-depth-note"}),bar=h("i",{class:"ed-depth-bar"}),retry=h("button",{type:"button",class:"btn small",hidden:!0,onclick:__name(()=>retryDepth(),"onclick")},"Try again"),aiBox=h("div",{class:"ed-depth"},h("div",{class:"ed-depth-track"},bar),statusEl,retry);showAi=__name(()=>{let a=A(store.state),d=depthState(),sl=selectState(),status,text2,prog=Math.max(d.status==="working"?d.progress:0,sl.progress<1?sl.progress:0);if(a.area==="select"){let k=sl.manual;status=k.status==="working"?"working":k.status==="error"?"error":k.status==="ready"?"ready":"none",text2=k.status==="working"?sl.progress>0&&sl.progress<.99?`Downloading the AI model, ${Math.round(sl.progress*100)}% (about 14 MB, once)\u2026`:"Finding what you picked\u2026":k.status==="error"?`The AI couldn\u2019t run here: ${k.error}`:k.status==="ready"?"Selected. Click more to add, or Remove and click to take parts away.":"Click what you want on the picture: the AI finds all of it, with its edges."}else{let k=sl.subject,traced=k.status==="ready";status=d.status==="error"?"error":d.status==="working"||k.status==="working"?"working":d.status==="ready"?"ready":"none",areaByDepth(a)?text2=d.status==="working"?d.progress>0&&d.progress<.99?`Downloading the AI model, ${Math.round(d.progress*100)}% (about 27 MB, once)\u2026`:"Finding what is near and what is far\u2026":d.status==="error"?`The AI couldn\u2019t run here: ${d.error}`:k.status==="working"?sl.progress>0&&sl.progress<.99?`Tracing its edges: downloading, ${Math.round(sl.progress*100)}% (about 14 MB, once)\u2026`:"Tracing its edges\u2026":d.status==="ready"?traced?"Found and traced. Depth cut takes in more or less. Not right? Use Selection and click what you want.":"Found by depth. Depth cut takes in more or less; for exact edges, use Selection and click what you want.":"The AI finds the subject on your picture, in your browser.":(status=d.status==="error"?"error":d.status==="working"?"working":d.status==="ready"?"ready":"none",text2=d.status==="working"?d.progress>0&&d.progress<.99?`Downloading the AI model, ${Math.round(d.progress*100)}% (about 27 MB, once)\u2026`:"Finding what is near and what is far\u2026":d.status==="error"?`The AI couldn\u2019t run here: ${d.error}`:d.status==="ready"?"Depth found.":"The AI works out the depth of your picture, in your browser."),k.status==="working"&&(prog=Math.max(prog,.6))}aiBox.dataset.status=status,retry.hidden=status!=="error"||a.area==="select",bar.style.transform=`scaleX(${status==="ready"?1:Math.max(.05,prog||0)})`,statusEl.textContent=text2},"showAi");let pickLabel=h("span",null,"Select on the picture"),pickBtn=h("button",{type:"button",class:"btn ed-pick-btn",onclick:__name(()=>selectUi.set({on:!(selectUi.on&&selectUi.kind==="select"),kind:"select"}),"onclick")},icon("target",15),pickLabel),modeBtns=[["add","Add"],["remove","Remove"]].map(([m,label])=>h("button",{type:"button",class:"seg-btn","data-sm":m,onclick:__name(()=>selectUi.set({mode:m,on:!0,kind:"select"}),"onclick")},label)),modeSeg=h("div",{class:"segmented ed-pick-mode"},modeBtns),undoPt=h("button",{type:"button",class:"btn small",title:"Take back the last click",onclick:__name(()=>{let pts=parsePts(A(store.state).areaPts);pts.pop(),store.set("art.areaPts",pts.map(p=>`${p[0].toFixed(3)},${p[1].toFixed(3)},${p[2]}`).join(";"))},"onclick")},icon("undo",14),"Last click"),clearPts=h("button",{type:"button",class:"btn small",onclick:__name(()=>store.set("art.areaPts",""),"onclick")},icon("close",14),"Clear"),pickBox=h("div",{class:"ed-pick"},pickBtn,modeSeg,h("div",{class:"ed-pick-row"},undoPt,clearPts),h("p",{class:"note"},"Click the picture to pick a thing; click again to add more. Remove, or Alt-click, takes parts away.")),brushLabel=h("span",null,"Paint on the picture"),brushBtn=h("button",{type:"button",class:"btn ed-pick-btn",onclick:__name(()=>selectUi.set({on:!(selectUi.on&&selectUi.kind==="paint"),kind:"paint"}),"onclick")},icon("brush",15),brushLabel),brushModes=[["add","Paint"],["remove","Erase"]].map(([m,label])=>h("button",{type:"button",class:"seg-btn","data-bm":m,onclick:__name(()=>selectUi.set({mode:m,on:!0,kind:"paint"}),"onclick")},label)),brushSize=h("input",{type:"range",min:"0.02",max:"0.5",step:"0.01",value:String(selectUi.brush),class:"ed-brush-size","aria-label":"Brush size"});brushSize.addEventListener("input",()=>{selectUi.brush=Number(brushSize.value)});let clearBrush=h("button",{type:"button",class:"btn small",onclick:__name(()=>{store.set("art.areaPaint",""),store.commit?.()},"onclick")},icon("close",14),"Clear"),brushBox=h("div",{class:"ed-pick"},brushBtn,h("div",{class:"segmented ed-pick-mode"},brushModes),h("label",{class:"ed-brush-row"},h("span",null,"Brush size"),brushSize),h("div",{class:"ed-pick-row"},clearBrush),h("p",{class:"note"},"Drag on the picture to paint where the style shows. Erase, or hold Alt, takes it away.")),lightLabel=h("span",null,"Add a light"),lightBtn=h("button",{type:"button",class:"btn ed-pick-btn",onclick:__name(()=>selectUi.set({on:!(selectUi.on&&selectUi.kind==="light"),kind:"light"}),"onclick")},icon("sun",15),lightLabel),clearLights=h("button",{type:"button",class:"btn small",onclick:__name(()=>{store.set("art.areaLights",""),store.commit?.()},"onclick")},icon("close",14),"Remove the lights"),lightBox=h("div",{class:"ed-pick"},lightBtn,h("div",{class:"ed-pick-row"},clearLights),h("p",{class:"note"},"Click the picture to place a light, up to 4. The style reads the brighter picture, so letters and dots gather round each light.")),showPick=__name(()=>{let selecting=selectUi.on&&selectUi.kind==="select";pickBtn.classList.toggle("active",selecting),pickLabel.textContent=selecting?"Done selecting":"Select on the picture",modeBtns.forEach(b=>b.classList.toggle("active",b.dataset.sm===selectUi.mode));let painting=selectUi.on&&selectUi.kind==="paint";brushBtn.classList.toggle("active",painting),brushLabel.textContent=painting?"Done painting":"Paint on the picture",brushModes.forEach(b=>b.classList.toggle("active",b.dataset.bm===selectUi.mode)),clearBrush.disabled=!A(store.state).areaPaint;let lighting=selectUi.on&&selectUi.kind==="light";lightBtn.classList.toggle("active",lighting);let nl=lightPts(A(store.state)).length;lightLabel.textContent=lighting?"Done placing lights":nl?`Add a light (${nl} of 4)`:"Add a light",clearLights.disabled=!nl;let n=parsePts(A(store.state).areaPts).length;undoPt.disabled=!n,clearPts.disabled=!n},"showPick");pickSub&&selectUi.subs.delete(pickSub),pickSub=showPick,selectUi.subs.add(showPick);let onSeg=segmented(store,{path:"art.area",label:"On",options:AREAS.slice(0,5),hint:"All over the picture, on the subject or behind it (found by AI), on what you select, or where you paint"}),shapeSeg=segmented(store,{path:"art.area",label:"In a shape",options:AREAS.slice(5),hint:"Only on one side of a line, in a circle or in a band"});onSeg.el.classList.add("ed-where-on");let lightBtns=[["all","Everything"],["lights","Lights"],["shadows","Shadows"]].map(([v,label])=>h("button",{type:"button",class:"seg-btn","data-lv":v,onclick:__name(()=>{let a=A(store.state);if(v==="all")store.setMany({"art.lights":0,"art.lightsFlip":!1},{path:"art.lights"});else{let out={"art.lights":a.lights>0?a.lights:.45,"art.lightsFlip":v==="shadows"};st.ui.includes("bg")&&a.bg==="paper"&&(out["art.bg"]="picture"),store.setMany(out,{path:"art.lights"})}store.commit?.()},"onclick")},label)),lightSeg={el:h("div",{class:"ctl ctl-seg"},h("label",{class:"ctl-label",title:"Show the style only on the bright parts of the picture, or only on the dark ones"},"By light"),h("div",{class:"segmented"},lightBtns)),sync:__name(x=>{let cur2=A(x).lights>0?A(x).lightsFlip?"shadows":"lights":"all";lightBtns.forEach(b=>b.classList.toggle("active",b.dataset.lv===cur2))},"sync")},s=section({id:"art-where",title:"Where it shows",open:!0,items:[onSeg,shapeSeg,lightSeg,S("lights","Brighter than",.05,.95,.01,{when:__name(x=>A(x).lights>0,"when"),hint:"How bright a part must be for the style to show there (darker than, for Shadows)"}),S("lightsSoft","Soft edge",0,1,.01,{when:__name(x=>A(x).lights>0,"when")}),custom(aiBox,{when:__name(x=>needsDepth(A(x))||sel(x),"when"),sync:__name(()=>showAi?.(),"sync")}),custom(pickBox,{when:sel,sync:showPick}),custom(brushBox,{when:__name(x=>A(x).area==="paint","when"),sync:showPick}),AS("areaCut","Depth cut",-.45,.45,.01,{when:__name(x=>areaByDepth(A(x)),"when"),hint:"Move the cut nearer (less is the subject) or farther (more is the subject)"}),AS("areaX","Across",0,1,.01,{when:shaped,hint:"Where it is, from left to right"}),AS("areaY","Down",0,1,.01,{when:shaped,hint:"Where it is, from top to bottom"}),AS("areaAngle","Angle",-180,180,1,{when:lined}),AS("areaSize","Size",0,1,.01,{when:__name(x=>A(x).area==="circle"||A(x).area==="band","when")}),AS("areaSoft","Soft edge",0,1,.01,{when:on}),toggle(store,{path:"art.areaFlip",label:"Flip",hint:"The other side of the line, or outside the area",when:shaped}),S("rest","Darken the rest",0,1,.01,{when:__name(x=>on(x)||A(x).lights>0,"when"),hint:"Where the style doesn\u2019t show, the picture goes darker, so the style stands out"}),S("restSoft","Blur the rest",0,1,.01,{when:__name(x=>on(x)||A(x).lights>0,"when"),hint:"Where the style doesn\u2019t show, the picture goes out of focus, so the style is the only sharp thing"}),toggle(store,{path:"art.areaFlip",label:"Outside the selection",hint:"The style on everything but what you picked",when:sel}),toggle(store,{path:"art.areaFlip",label:"Outside the painted part",hint:"The style on everything but what you painted",when:__name(x=>A(x).area==="paint","when")})]});list.push({el:s.el}),inside.push(...s.controls);let ds=section({id:"art-depth",title:"Depth",open:!1,items:[note("The AI works out how near each part of your picture is (in your browser), then:"),AS("areaFall","Fade with distance",0,1,.01,{hint:"The style is strongest on what is near, and fades on what is far"}),AS("areaFog","Fog",0,1,.01,{hint:"What is far fades into a color"}),color(store,{path:"art.areaFogColor",label:"Fog color",when:__name(x=>A(x).areaFog>0,"when")}),AS("areaPara","Parallax",0,1,.01,{hint:"Near things sway more than far ones, as if the picture had depth. It moves: switch to Motion and export a loop"}),note("Parallax moves: pick Motion at the top, and export \u201CLoop (MP4)\u201D to keep it.",{when:__name(x=>A(x).areaPara>0,"when")})]});list.push({el:ds.el}),inside.push(...ds.controls);let ls=section({id:"art-lights",title:"Lights",open:!1,items:[custom(lightBox,{sync:showPick}),AS("areaLightSize","Size",0,1,.01,{when:__name(x=>lightPts(A(x)).length>0,"when")}),AS("areaLightAmount","Brightness",0,2,.01,{when:__name(x=>lightPts(A(x)).length>0,"when")}),color(store,{path:"art.areaLightColor",label:"Color",when:__name(x=>lightPts(A(x)).length>0,"when")})]});list.push({el:ls.el}),inside.push(...ls.controls)}for(let item of st.ui)list.push(...controlsFor(item,st));st.prog==="glyph"&&list.push(custom(h("div",{class:"ed-art-text"},h("div",{class:"subhead"},"As real text"),h("div",{class:"ed-tools"},h("button",{type:"button",class:"btn small",title:"Copy the characters, to paste anywhere",onclick:copyText},icon("text",15),"Copy"),h("button",{type:"button",class:"btn small",title:"Save a plain text file",onclick:saveText},icon("save",15),".txt"),h("button",{type:"button",class:"btn small",title:"Save a web page, with its colors",onclick:saveHtml},icon("globe",15),".html")),h("p",{class:"note"},"The same picture as characters you can paste into a message, a README or a web page.")))),list.push(button("Remove the style",{iconName:"close",onClick:__name(()=>store.update(s=>{s.art=withStyle(s.art,"")},{path:"art.style"}),"onClick")}));let all=[...list,...inside];tune={sync(s){for(let c of all){let show2=!c.when||c.when(s);c.el.hidden=!show2,show2&&c.sync?.(s)}}},tuneHost.replaceChildren(head,...list.map(c=>c.el))}__name(buildTune,"buildTune");let F=__name((k,label,min,max,step=.01,extra={})=>slider(store,{path:`art.${k}`,label,min,max,step,def:artDefaults()[k],...extra}),"F"),fsec=__name((id,title,items,open=!1)=>section({id:`art-fx-${id}`,title,items,open}),"fsec"),finishSecs=[fsec("light","Light",[F("fxStreak","Light streaks",0,1,.01,{hint:"The lights of the picture smear one way, like a long exposure"}),F("fxStreakLen","Streak length",0,1,.01,{when:__name(s=>A(s).fxStreak>0,"when")}),F("fxStreakAngle","Streak angle",-180,180,1,{when:__name(s=>A(s).fxStreak>0,"when")}),F("fxStreakColor","Streak colors",0,1,.01,{when:__name(s=>A(s).fxStreak>0,"when"),hint:"The colors of the streaks pulled a little apart"}),F("fxBloom","Bloom",-1,1,.01,{hint:"Right: bright parts glow into the rest. Left: bright parts toned down"}),F("fxBloomSize","Bloom size",0,1,.01,{when:__name(s=>A(s).fxBloom>0,"when")}),F("fxGlow","Soft glow",-1,1,.01,{hint:"Right: a dreamy haze over everything. Left: crisper, with more punch in the details"}),F("fxSharpen","Sharpen",-1,1,.01,{hint:"Right: sharper. Left: softer"}),F("fxBlur","Blur",-1,1,.01,{hint:"Right: blurred. Left: sharper"}),F("fxVignette","Corners",-1,1,.01,{hint:"Right: dark corners. Left: light corners"})],!0),fsec("screen","Screen",[F("fxScan","Scan lines",0,1,.01,{hint:"The lines of an old picture tube"}),F("fxScanSize","Line size",0,1,.01,{when:__name(s=>A(s).fxScan>0,"when")}),F("fxCurve","Curved glass",-1,1,.01,{hint:"Right: bent like the front of an old TV. Left: bulging out, like a fisheye"}),F("fxMask","Color mask",0,1,.01,{hint:"The red, green and blue stripes of a tube"}),F("fxDots","Dot grid",0,1),F("fxInterlace","Interlace",0,1),F("fxHalftone","Print dots",0,1),F("fxPixel","Pixelate",0,1)]),fsec("signal","Signal",[F("fxChroma","Color fringe",-1,1,.01,{hint:"Red and blue edges, stronger toward the corners (left: the other way round)"}),F("fxSplit","RGB split",-1,1,.01,{hint:"The colors pulled apart sideways (left: the other way)"}),F("fxGlitch","Glitch",0,1,.01,{hint:"Bands that jump sideways (it moves in a video)"}),F("fxJitter","Jitter",0,1),F("fxRoll","Rolling band",0,1),F("fxFlicker","Flicker",0,1)]),fsec("texture","Texture",[F("fxGrain","Grain",0,1),F("fxNoise","Static",0,1),F("fxDust","Dust and scratches",0,1),F("fxDiffuse","Diffuse",0,1,.01,{hint:"Pixels scattered a little, like ground glass"}),F("fxFragment","Fragment",0,1,.01,{hint:"Four copies of the picture, a little apart"}),F("fxThreshold","Threshold",0,.95,.01,{hint:"Black or white, nothing between (0: off)"}),F("fxFrame","White border",0,1)]),fsec("color","Color",[F("fxBright","Brightness",-1,1),F("fxContrast","Contrast",-1,1),F("fxSat","Saturation",0,2,.01,{center:1}),F("fxHue","Hue",-180,180,1,{unit:"\xB0"}),F("fxTint","Tint",0,1),color(store,{path:"art.fxTintColor",label:"Tint color",when:__name(s=>A(s).fxTint>0,"when")}),F("fxPoster","Posterize",0,1),toggle(store,{path:"art.fxInvert",label:"Invert"}),segmented(store,{path:"art.fxMirror",label:"Mirror",options:[{value:"none",label:"Off"},{value:"h",label:"Across"},{value:"v",label:"Down"},{value:"quad",label:"Both"}]})])],finishCtl=finishSecs.flatMap(s=>s.controls),finishReset=button("Reset the finish",{iconName:"reset",onClick:__name(()=>store.setMany(Object.fromEntries(FX_KEYS.map(k=>[`art.${k}`,artDefaults()[k]])),{path:"art.fx"}),"onClick")}),finishPane=h("div",{class:"ed-art-finish"},h("p",{class:"note"},"What goes over the picture last: on top of any style, or on its own."),finishSecs.map(s=>s.el),finishReset.el),TABS=[{id:"styles",label:"Styles"},{id:"presets",label:"Presets"},{id:"tune",label:"Tune"},{id:"finish",label:"Finish"}],tab=TABS.some(t=>t.id===read(TAB_KEY))?read(TAB_KEY):"styles",rtab="tune",two=!1,tabBtns=TABS.map(t=>h("button",{type:"button",class:"seg-btn","data-t":t.id,onclick:__name(()=>setTab(t.id),"onclick")},t.label)),empty=h("p",{class:"note ed-art-nomedia"},"Open a photo or a video to see every style on it."),root=h("div",{class:"ed-art"},h("div",{class:"segmented ed-art-tabs"},tabBtns),empty,stylesPane.el,presetsPane.el,tuneHost,finishPane),rBtns=[["tune","Tune"],["finish","Finish"]].map(([id,label])=>h("button",{type:"button",class:"seg-btn","data-t":id,onclick:__name(()=>setRight(id),"onclick")},label)),rBody=h("div",{class:"ed-art-rbody"}),rightEl=h("div",{class:"ed-art ed-art-right"},h("div",{class:"segmented ed-art-tabs"},rBtns),rBody);rightHost?.append(rightEl);let wide=window.matchMedia("(min-width: 1181px)");function show(){tabBtns.forEach(b=>b.classList.toggle("active",b.dataset.t===tab)),rBtns.forEach(b=>b.classList.toggle("active",b.dataset.t===rtab)),stylesPane.el.hidden=tab!=="styles",presetsPane.el.hidden=tab!=="presets",tuneHost.hidden=two?rtab!=="tune":tab!=="tune",finishPane.hidden=two?rtab!=="finish":tab!=="finish"}__name(show,"show");function place(){two=!!rightHost&&wide.matches,two?(rBody.append(tuneHost,finishPane),(tab==="tune"||tab==="finish")&&(rtab=tab,tab="styles")):root.append(tuneHost,finishPane),tabBtns[2].hidden=two,tabBtns[3].hidden=two,document.body.classList.toggle("art-two",two),show(),sync2(store.state)}__name(place,"place"),wide.addEventListener("change",place);function setTab(id){if(two&&(id==="tune"||id==="finish"))return setRight(id);tab=id,write(TAB_KEY,id),show(),sync2(store.state)}__name(setTab,"setTab");function setRight(id){rtab=id,show(),sync2(store.state)}__name(setRight,"setRight");function sync2(s){let a=A(s);empty.hidden=!!media(),tabBtns[2].classList.toggle("dot",!!a.style),tabBtns[3].classList.toggle("dot",fxOn(a)),rBtns[1].classList.toggle("dot",fxOn(a)),markTiles(s);let st=styleById(a.style);if(tuneFor!==(st?st.id:"")&&(tuneFor=st?st.id:"",buildTune(st)),(two?rtab==="tune":tab==="tune")&&tune?.sync(s),two?rtab==="finish":tab==="finish")for(let c of finishCtl){let show2=!c.when||c.when(s);c.el.hidden=!show2,show2&&c.sync?.(s)}snapLater(s)}return __name(sync2,"sync"),filter(),place(),{items:[custom(root,{sync:sync2})],shown(on){if(visible=on,on)if(!thumbs.snap||baseKey(store.state)!==thumbs.base)refreshSnap();else for(let t of byEl.values())(!io||t.seen)&&enqueue(t)},mediaChanged(){thumbs.snap=null,thumbs.base="";for(let t of byEl.values())t.painted="";visible&&refreshSnap(),sync2(store.state)},reset:onReset,presetName:__name(()=>presetById(store.state.art.preset)?.name||"","presetName")}}__name(createArtView,"createArtView");var SAMPLES=[{id:"jelly-city",name:"Jellyfish city"},{id:"planet-sea",name:"Planet sea"},{id:"moon-stairs",name:"Moon stairs"},{id:"monolith",name:"Monolith"},{id:"whale",name:"Sky whale"},{id:"rings",name:"Rings of light"},{id:"door",name:"Door to the stars"},{id:"falling",name:"Falling"},{id:"sunflowers",name:"Sunflowers"},{id:"island",name:"Floating island"},{id:"sphere",name:"Glass sphere"},{id:"monorail",name:"Cloud train"},{id:"dancer",name:"Dancer"},{id:"astronaut",name:"Astronaut"},{id:"tokyo",name:"Tokyo rain"},{id:"jellyfish",name:"Jellyfish"},{id:"concert",name:"Concert"},{id:"statue",name:"Marble bust"},{id:"portrait",name:"Portrait"},{id:"peony",name:"Peony"},{id:"car",name:"Night drive"},{id:"neon",name:"Neon portrait"},{id:"cat",name:"Cat"},{id:"skater",name:"Skater"},{id:"cafe",name:"Caf\xE9"},{id:"mountain",name:"Mountain lake"},{id:"wave",name:"Wave"}],sampleUrl=__name(id=>`/samples/edit/${id}.webp`,"sampleUrl"),sampleThumb=__name(id=>`/samples/edit/${id}-thumb.webp`,"sampleThumb"),sampleById=__name(id=>SAMPLES.find(s=>s.id===id)||SAMPLES[0],"sampleById");track("view_edit");rememberTool("edit");var KEY="hueloop:edit:v1",artLoop={seconds:5},VIEW_KEY="hueloop:edit:view",PHOTO_MAX_BYTES=60*1024*1024,PHOTO_MAX_SIDE=4096,VIDEO_MAX_BYTES=800*1024*1024,VIDEO_MAX_SECONDS=600,VIDEO_TYPES=/^video\/(mp4|quicktime|webm|x-m4v)$|\.(mp4|m4v|mov|webm)$/i,IMAGE_TYPES=/^image\/|\.(heic|heif|avif|webp|png|jpe?g|gif|bmp)$/i,$=__name(id=>document.getElementById(id),"$"),read2=__name(k=>{try{return localStorage.getItem(k)}catch{return null}},"read"),write2=__name((k,v)=>{try{localStorage.setItem(k,v)}catch{}},"write"),clock=__name(s=>{let t=Math.max(0,s||0),m=Math.floor(t/60),sec=t-m*60;return`${m}:${sec<10?"0":""}${sec.toFixed(1)}`},"clock"),_EditStore=class _EditStore{constructor(initial){this.state=hydrateEdit(initial),this.listeners=new Set,this.past=[],this.future=[],this.lastSnapshot=JSON.stringify(this.state),this.timer=null}view(){return this.state}subscribe(fn){this.listeners.add(fn)}emit(info){for(let fn of this.listeners)fn(this.state,info)}set(path,value,{commit=!0}={}){setPath(this.state,path,value),this.emit({path}),commit&&this.scheduleCommit()}setMany(entries,{commit=!0,path="*"}={}){for(let[p,v]of Object.entries(entries))setPath(this.state,p,v);this.emit({path}),commit&&this.scheduleCommit()}update(fn,{commit=!0,path="*"}={}){fn(this.state),this.emit({path}),commit&&this.commit()}scheduleCommit(){clearTimeout(this.timer),this.timer=setTimeout(()=>this.commit(),350)}commit(){clearTimeout(this.timer);let snap=JSON.stringify(this.state);snap!==this.lastSnapshot&&(this.past.push(this.lastSnapshot),this.past.length>120&&this.past.shift(),this.future=[],this.lastSnapshot=snap,this.emit({path:"#history"}))}undo(){this.commit(),this.past.length&&(this.future.push(this.lastSnapshot),this.lastSnapshot=this.past.pop(),this.state=hydrateEdit(JSON.parse(this.lastSnapshot)),this.emit({path:"*"}))}redo(){this.future.length&&(this.past.push(this.lastSnapshot),this.lastSnapshot=this.future.pop(),this.state=hydrateEdit(JSON.parse(this.lastSnapshot)),this.emit({path:"*"}))}get canUndo(){return this.past.length>0||JSON.stringify(this.state)!==this.lastSnapshot}get canRedo(){return this.future.length>0}};__name(_EditStore,"EditStore");var EditStore=_EditStore;function plain(e){let d=editDefaults();return{...d,format:e.format,frame:e.frame,video:e.video,film:{...d.film,camera:e.film.camera}}}__name(plain,"plain");function showFatal(message){document.body.classList.add("ready"),$("stage").replaceChildren(h("div",{class:"fatal"},h("h2",null,"Your browser can\u2019t run the editor"),h("p",null,message),h("p",null,"Hueloop needs WebGL 2: any recent Chrome, Edge, Firefox or Safari (15+) works. Check that hardware acceleration is on.")))}__name(showFatal,"showFatal");async function main(){await showBoot();let saved=null;try{saved=JSON.parse(read2(KEY)||"null")}catch{saved=null}let store=new EditStore(saved||editDefaults()),pro2=createPro(),accountDialog=null;createProDialog({pro:pro2,me:__name(()=>accountDialog?.me,"me")}),pro2.refresh().catch(()=>{});let favorites=createFavorites(),account=createAccount({pro:pro2,favorites});accountDialog=createAccountDialog({account,pro:pro2,button:$("account"),app:"edit",onProfile:__name(()=>shareUi.editProfile(),"onProfile")}),account.onChange(()=>{pro2.linkToAccount=account.signedIn?key=>account.linkLicense(key):null,pro2.unlinkFromAccount=account.signedIn?()=>account.unlinkLicense():null,pro2.accountEmail=account.signedIn?account.email:"",pro2.checkPurchase=account.signedIn?()=>account.checkPurchase():null,pro2.signInHint=account.enabled&&!account.signedIn?()=>account.requestSignIn("Sign in with the email you used to buy Pro, and Pro turns on by itself."):null}),account.ready=account.init().catch(()=>({}));let proBtn=$("pro");proBtn.prepend(icon("sparkles",16)),proBtn.addEventListener("click",()=>pro2.upgrade());let isPro=__name(()=>!!pro2.isPro(),"isPro"),unlock=createUnlock({pro:pro2}),syncPro=__name(()=>{proBtn.classList.toggle("active",isPro()),proBtn.querySelector(".label").textContent=isPro()?"Pro":"Go Pro",document.body.classList.toggle("is-pro",isPro()),exportUi?.render()},"syncPro");pro2.onChange(syncPro);let canvas2=h("canvas",{class:"ed-canvas","aria-label":"Your photo or video"}),renderer,develop2;try{renderer=new Renderer(canvas2),develop2=new Develop}catch(e){console.error(e),showFatal(e.message);return}renderer.prewarm?.(),canvas2.addEventListener("webglcontextlost",e=>{e.preventDefault(),toast("Graphics context lost: reload the page if the picture stays blank.",{error:!0,ms:6e3})});let media=null,comparing=!1,dirty=!0,playing=!1,sty=null,styFailed=!1,artTime=0,artDrawn=0,mediaSerial=0,artT0=performance.now();onDepth(()=>{dirty=!0}),onSelect(()=>{dirty=!0});let frameBox=h("div",{class:"ed-frame"},canvas2),pick=h("input",{type:"file",accept:"image/*,video/mp4,video/quicktime,video/webm,.mov,.m4v,.heic,.heif",hidden:!0});document.body.append(pick);let SIGN_IN_WHY="Edit is free with a Hueloop account. Sign in with your email to edit your photos and videos.";async function needAccount(){return await account.ready,account.enabled===!1||account.signedIn?!0:accountDialog.open(SIGN_IN_WHY)}__name(needAccount,"needAccount");async function openPicker(){if(account.signedIn||account.enabled===!1)return pick.click();await needAccount()&&toast("Signed in. Now choose your photo or video",{ms:8e3,action:{label:"Choose",run:__name(()=>pick.click(),"run")}})}__name(openPicker,"openPicker");let sampleTiles=__name(onPick=>SAMPLES.map(sm=>h("button",{type:"button",class:"ed-sample",title:`Start with ${sm.name}`,onclick:__name(()=>onPick(sm.id),"onclick")},h("img",{src:sampleThumb(sm.id),alt:sm.name,width:360,height:450,loading:"lazy",decoding:"async"}),h("span",null,sm.name))),"sampleTiles"),startShow=createBeforeAfter({tryLabel:"Try this look",onTry:__name(it=>openSample(it.sample,it.preset?{preset:it.preset}:{style:it.style}),"onTry")});startShow.start();let empty=h("div",{class:"ed-empty"},h("div",{class:"ed-start"},h("div",{class:"ed-start-head"},h("h1",null,"Turn a photo into something else"),h("p",null,"ASCII, glowing letters and dots, light trails, pixel art, halftone, glitch, paint and 180 more styles, plus film looks and color. It all happens on your device: nothing is uploaded."),h("div",{class:"ed-empty-actions"},h("button",{type:"button",class:"btn primary ed-start-open",onclick:openPicker},icon("upload",16),"Open a photo or video"),h("span",{class:"ed-empty-note"},"or drop a file anywhere"))),startShow.el,h("div",{class:"ed-start-or"},h("span",null,"Or start with one of ours")),h("div",{class:"ed-samples"},sampleTiles(id=>openSample(id))))),hintEl=h("div",{class:"ed-hint"},"Drag to move \xB7 scroll or pinch to zoom \xB7 double-click to reset");$("stage").append(frameBox,empty,hintEl);async function loadPhoto(file,name){if(file.size>PHOTO_MAX_BYTES)throw new Error(`${name} is over ${PHOTO_MAX_BYTES/1024/1024} MB`);let bmp;try{bmp=await createImageBitmap(file,{imageOrientation:"from-image"})}catch{let url=URL.createObjectURL(file);try{let im=new Image;im.src=url,await im.decode(),bmp=im}catch{throw new Error(`${name} can\u2019t be opened in this browser. JPG, PNG and WebP work everywhere.`)}finally{URL.revokeObjectURL(url)}}let w=bmp.width||bmp.naturalWidth,hh=bmp.height||bmp.naturalHeight,k=Math.min(1,PHOTO_MAX_SIDE/Math.max(w,hh)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(w*k)),c.height=Math.max(1,Math.round(hh*k));let ctx=c.getContext("2d");return ctx.imageSmoothingQuality="high",ctx.drawImage(bmp,0,0,c.width,c.height),bmp.close?.(),{kind:"photo",el:c,file,name,w:c.width,h:c.height,duration:0}}__name(loadPhoto,"loadPhoto");async function loadVideo(file,name){if(file.size>VIDEO_MAX_BYTES)throw new Error(`${name} is over ${VIDEO_MAX_BYTES/1024/1024} MB`);let url=URL.createObjectURL(file),v=await openClip(url);if(!v)throw URL.revokeObjectURL(url),new Error(`${name} can\u2019t be played in this browser. MP4 (H.264) works everywhere.`);if(!(v.duration>0)||v.duration>VIDEO_MAX_SECONDS+.5)throw URL.revokeObjectURL(url),new Error(`${name} is ${clock(v.duration)} long: videos can be up to ${VIDEO_MAX_SECONDS/60} minutes`);return{kind:"video",el:v,url,file,name,w:v.videoWidth,h:v.videoHeight,duration:v.duration}}__name(loadVideo,"loadVideo");async function openFile(file){if(!file||!await needAccount())return;let name=file.name||"Untitled",isVid=VIDEO_TYPES.test(file.type)||VIDEO_TYPES.test(name),isImg=!isVid&&(IMAGE_TYPES.test(file.type)||IMAGE_TYPES.test(name));if(!isVid&&!isImg){toast("That file is not a photo or a video",{error:!0});return}isVid&&toast("Opening your video\u2026",{ms:2e3});let next;try{next=isVid?await loadVideo(file,name):await loadPhoto(file,name)}catch(e){toast(e.message||"That file could not be opened",{error:!0,ms:5e3});return}closeMedia(),media=next,mediaSerial++,store.update(s=>{let d=editDefaults();s.frame={...d.frame,fill:s.frame.fill},s.video=d.video,media.kind==="video"&&(s.video.end=Math.min(media.duration,EDIT_VIDEO_MAX))},{path:"open"}),store.past=[],store.future=[],store.lastSnapshot=JSON.stringify(store.state),media.kind==="video"&&(media.el.addEventListener("seeked",()=>dirty=!0),media.el.muted=store.state.video.muted),document.body.classList.add("has-media"),document.body.classList.toggle("has-video",media.kind==="video"),$("file-name").textContent=name,panels.refresh(),transport.refresh(),layout(),dirty=!0,exportUi?.render()}__name(openFile,"openFile");function closeMedia(){media&&(setPlaying(!1),media.kind==="video"&&(media.el.removeAttribute("src"),media.el.load(),URL.revokeObjectURL(media.url)),media=null)}__name(closeMedia,"closeMedia");async function openSample(id,look=null){let sm=sampleById(id);try{let res=await fetch(sampleUrl(sm.id));if(!res.ok)throw new Error("missing");let blob=await res.blob();await openFile(new File([blob],`${sm.name}.webp`,{type:blob.type||"image/webp"})),media&&panels.setView("art");let pr=look?.preset?presetById(look.preset):null,st=look?.style?styleById(look.style):null;media&&pr&&(isPro()||!presetIsPro(pr))?store.update(s=>{s.art=withPreset(s.art,pr.id)},{path:"art.style"}):media&&st&&(isPro()||!st.pro)&&store.update(s=>{s.art=withStyle(s.art,st.id)},{path:"art.style"})}catch{toast("That photo could not be loaded",{error:!0})}}__name(openSample,"openSample");let samplesBtn=$("samples");if(samplesBtn){samplesBtn.prepend(icon("image",15));let pop=h("div",{class:"ed-samples-pop glass",hidden:!0,role:"dialog","aria-label":"Photos to try"},h("div",{class:"ed-samples-pop-head"},"Photos to try"),h("div",{class:"ed-samples"},sampleTiles(id=>{pop.hidden=!0,openSample(id)})));document.body.append(pop),samplesBtn.addEventListener("click",()=>{if(pop.hidden=!pop.hidden,pop.hidden)return;let r=samplesBtn.getBoundingClientRect();pop.style.top=`${Math.round(r.bottom+8)}px`,pop.style.left=`${Math.round(Math.max(8,Math.min(window.innerWidth-pop.offsetWidth-8,r.left)))}px`}),document.addEventListener("pointerdown",e=>{!pop.hidden&&!pop.contains(e.target)&&!samplesBtn.contains(e.target)&&(pop.hidden=!0)}),document.addEventListener("keydown",e=>e.key==="Escape"&&(pop.hidden=!0))}pick.addEventListener("change",()=>{openFile(pick.files[0]),pick.value=""}),$("open-file").prepend(icon("upload",15)),$("open-file").addEventListener("click",openPicker);let stageEl=$("stage");stageEl.addEventListener("dragover",e=>{[...e.dataTransfer?.types||[]].includes("Files")&&(e.preventDefault(),stageEl.classList.add("drop-target"))}),stageEl.addEventListener("dragleave",()=>stageEl.classList.remove("drop-target")),stageEl.addEventListener("drop",e=>{e.preventDefault(),stageEl.classList.remove("drop-target");let f=[...e.dataTransfer?.files||[]][0];f&&openFile(f)}),window.addEventListener("paste",e=>{let f=[...e.clipboardData?.files||[]][0];f&&openFile(f)});let view={w:1,h:1,cssW:1,cssH:1};function layout(){let cs=getComputedStyle(stageEl),pad=window.matchMedia("(max-width: 1000px)").matches?14:28,aw=Math.max(40,stageEl.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-pad*2),ah=Math.max(40,stageEl.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-pad*2),a=media?frameAspect(store.state,media.w,media.h):1,cssW=aw,cssH=aw/a;cssH>ah&&(cssH=ah,cssW=ah*a);let dpr=Math.min(2,window.devicePixelRatio||1),k=Math.min(dpr,1800/Math.max(cssW,cssH)),s=sizeFor(a,Math.round(Math.max(cssW,cssH)*k));view={w:s.width,h:s.height,cssW:Math.round(cssW),cssH:Math.round(cssH)},frameBox.style.width=`${view.cssW}px`,frameBox.style.height=`${view.cssH}px`,dirty=!0}__name(layout,"layout"),new ResizeObserver(layout).observe(stageEl);function span(){return media?.kind==="video"?clipSpan(store.state,media.duration):null}__name(span,"span");function drawBase(e){let sp=span(),t=sp?Math.max(0,(media.el.currentTime-sp.start)/sp.speed):0;try{return drawEdit(renderer,develop2,media.el,e,{width:view.w,height:view.h,time:t,seconds:sp?sp.length:8,still:!sp}),!0}catch(err){return console.error(err),!1}}__name(drawBase,"drawBase");function stylizer(){if(styFailed)return null;if(sty&&!sty.gl.isContextLost())return sty;try{let next=new Stylize;next.canvas.className="ed-art-canvas",next.canvas.setAttribute("aria-hidden","true"),next.canvas.addEventListener("webglcontextlost",ev=>{ev.preventDefault(),dirty=!0}),sty?.canvas.remove(),frameBox.append(next.canvas),sty=next}catch(err){console.error(err),styFailed=!0,sty=null,toast("Stylize can\u2019t start in this browser: the picture is shown without it.",{error:!0,ms:6e3})}return sty}__name(stylizer,"stylizer");function drawArt(e,fresh){let s=artOn(e.art)?stylizer():null;if(s){let sp=span();if(artTime=artMoves(e.art)?sp?Math.max(0,(media.el.currentTime-sp.start)/sp.speed):(performance.now()-artT0)/1e3:e.art.freeze??1.3,fresh&&!comparing){let key=`${mediaSerial}:${JSON.stringify(e.frame)}`;if(keepFor(key),(auraFinds(e.art)&&media.kind!=="video"||needsDepth({...e.art,style:""}))&&requestDepth(canvas2,key),areaByDepth(e.art)){let dm=depthFor(key);dm&&requestSubject(canvas2,key,dm,dm.auto+(e.art.areaCut||0))}else e.art.area==="select"?requestSelection(canvas2,key,e.art.areaPts):e.art.area==="paint"&&paint.load(e.art.areaPaint,view.w/Math.max(1,view.h))}try{s.render(fresh?canvas2:null,e.art,{width:view.w,height:view.h,time:artTime,loop:sp?0:artLoop.seconds,showMask:selectUi.on&&selectUi.kind!=="light"&&!comparing,id:`${mediaSerial}:${JSON.stringify([e.light,e.color,e.film.stock,e.film.lut,e.looks.map,e.frame.fit])}`})}catch(err){console.error(err)}}frameBox.classList.toggle("art-on",!!s)}__name(drawArt,"drawArt");function draw(){if(!media)return;let e=comparing?plain(store.state):store.state;drawBase(e)&&drawArt(e,!0)}__name(draw,"draw");function snapshot(side){if(!media||!drawBase(store.state))return null;let c=document.createElement("canvas");c.width=side,c.height=side;let k=side/Math.min(view.w,view.h);return c.getContext("2d").drawImage(canvas2,(side-view.w*k)/2,(side-view.h*k)/2,view.w*k,view.h*k),dirty=!0,c}__name(snapshot,"snapshot");function artText(opts){return!media||!artOn(store.state.art)?null:(draw(),sty&&!sty.gl.isContextLost()?sty.text(opts):null)}__name(artText,"artText");function frame(now){if(requestAnimationFrame(frame),selectUi.on&&panels.view!=="art"&&selectUi.set({on:!1}),media?.kind==="video"&&playing){let sp=span(),v=media.el;(v.currentTime>=sp.end-.02||v.currentTime<sp.start-.05||v.ended)&&(v.currentTime=sp.start,v.paused&&v.play().catch(()=>{})),dirty=!0,transport.tick()}if(!dirty){let a=store.state.art;media&&media.kind!=="video"&&!comparing&&!document.hidden&&now-artDrawn>30&&artMoves(a)&&(artDrawn=now,drawArt(store.state,!1));return}dirty=!1,artDrawn=now,draw()}__name(frame,"frame"),requestAnimationFrame(frame);function setPlaying(on){if(!media||media.kind!=="video"){playing=!1;return}playing=on;let v=media.el;if(on){let sp=span();(v.currentTime<sp.start||v.currentTime>=sp.end-.05)&&(v.currentTime=sp.start),v.playbackRate=sp.speed,v.muted=store.state.video.muted,v.volume=Math.min(1,store.state.video.volume),v.play().catch(()=>{v.muted=!0,v.play().catch(()=>{})})}else v.pause();transport.sync()}__name(setPlaying,"setPlaying");let ptsLayer=h("div",{class:"ed-pts","aria-hidden":"true"});frameBox.append(ptsLayer);let lastArea=store.state.art.area,picking=__name(a=>selectUi.on&&panels.view==="art"&&!!media&&(selectUi.kind==="light"||a.area===(selectUi.kind==="paint"?"paint":"select")),"picking"),syncPick=__name(()=>{let a=store.state.art,on=picking(a);selectUi.on&&!on&&selectUi.set({on:!1}),document.body.classList.toggle("ed-selecting",on),document.body.classList.toggle("ed-painting",on&&selectUi.kind==="paint");let dots=[];on&&selectUi.kind==="select"&&dots.push(...parsePts(a.areaPts).map(p=>h("i",{class:p[2]?"add":"remove",style:`left:${p[0]*100}%;top:${p[1]*100}%`}))),on&&selectUi.kind==="light"&&dots.push(...lightPts(a).map(p=>h("i",{class:"light",style:`left:${p[0]*100}%;top:${p[1]*100}%`}))),ptsLayer.hidden=!dots.length,ptsLayer.replaceChildren(...dots),dirty=!0},"syncPick");selectUi.subs.add(syncPick),paint.onChange(()=>{dirty=!0});let spot=__name(e=>{let r=canvas2.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]},"spot");canvas2.addEventListener("click",e=>{let a=store.state.art;if(!picking(a)||selectUi.kind==="paint")return;let[x,y]=spot(e);if(x<0||x>1||y<0||y>1)return;if(selectUi.kind==="light"){let pts=[...lightPts(a),[x,y]].slice(-4);store.set("art.areaLights",pts.map(p=>`${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(";"));return}let take=selectUi.mode==="remove"||e.altKey||e.shiftKey;store.set("art.areaPts",formatPts([...parsePts(a.areaPts),[x,y,take?0:1]]))});let brushAt=null;canvas2.addEventListener("pointerdown",e=>{!picking(store.state.art)||selectUi.kind!=="paint"||(e.preventDefault(),canvas2.setPointerCapture(e.pointerId),paint.load(store.state.art.areaPaint,view.w/Math.max(1,view.h)),brushAt=spot(e),paint.stroke(brushAt[0],brushAt[1],brushAt[0],brushAt[1],selectUi.brush,selectUi.mode==="remove"||e.altKey))}),canvas2.addEventListener("pointermove",e=>{if(!brushAt)return;let p=spot(e);paint.stroke(brushAt[0],brushAt[1],p[0],p[1],selectUi.brush,selectUi.mode==="remove"||e.altKey),brushAt=p});let endBrush=__name(()=>{brushAt&&(brushAt=null,store.set("art.areaPaint",paint.url()),store.commit?.())},"endBrush");canvas2.addEventListener("pointerup",endBrush),canvas2.addEventListener("pointercancel",endBrush),store.subscribe((s,info)=>{if(dirty=!0,s.art.area!==lastArea&&(s.art.area==="select"&&!parsePts(s.art.areaPts).length&&selectUi.set({on:!0,kind:"select"}),s.art.area==="paint"&&selectUi.set({on:!0,kind:"paint",mode:"add"}),lastArea=s.art.area),s.art.area==="paint"&&paint.load(s.art.areaPaint,view.w/Math.max(1,view.h)),syncPick(),(info.path==="#history"||info.path==="*"||info.path==="open")&&write2(KEY,JSON.stringify(s)),(info.path==="format"||info.path==="*"||info.path==="frame.turn"||info.path==="open")&&layout(),media?.kind==="video"&&/^video\.|^\*$/.test(info.path)){let v=media.el;v.playbackRate=clipSpan(s,media.duration).speed,v.muted=s.video.muted,v.volume=Math.min(1,s.video.volume),transport.refresh()}panels.sync(),syncTop()});let pointers=new Map,gesture=null,framing=__name(()=>panels.view==="frame","framing");canvas2.addEventListener("pointerdown",e=>{if(!media||!framing())return;canvas2.setPointerCapture(e.pointerId),pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});let f=store.state.frame,pts=[...pointers.values()];gesture=pts.length===2?{kind:"pinch",d0:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y),zoom0:f.zoom}:{kind:"pan",x0:e.clientX,y0:e.clientY,fx:f.x,fy:f.y}}),canvas2.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});let pts=[...pointers.values()];if(gesture.kind==="pinch"&&pts.length>=2){let d=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);store.set("frame.zoom",Math.min(5,Math.max(.2,gesture.zoom0*(d/Math.max(1,gesture.d0)))),{commit:!1})}else gesture.kind==="pan"&&store.setMany({"frame.x":gesture.fx+(e.clientX-gesture.x0)/view.cssW,"frame.y":gesture.fy+(e.clientY-gesture.y0)/view.cssH},{commit:!1,path:"frame.x"})});let endPointer=__name(e=>{if(pointers.delete(e.pointerId)){if(!pointers.size)gesture=null,store.commit();else if(gesture?.kind==="pinch"){let[p]=[...pointers.values()],f=store.state.frame;gesture={kind:"pan",x0:p.x,y0:p.y,fx:f.x,fy:f.y}}}},"endPointer");canvas2.addEventListener("pointerup",endPointer),canvas2.addEventListener("pointercancel",endPointer),canvas2.addEventListener("wheel",e=>{if(!media||!framing())return;e.preventDefault();let z=store.state.frame.zoom*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015));store.set("frame.zoom",Math.min(5,Math.max(.2,z)))},{passive:!1}),canvas2.addEventListener("dblclick",()=>framing()&&store.setMany({"frame.x":.5,"frame.y":.5,"frame.zoom":1},{path:"frame.x"}));let compareBtn=$("compare");compareBtn.prepend(icon("eye",15));let setCompare=__name(on=>{comparing=on,compareBtn.classList.toggle("active",on),document.body.classList.toggle("comparing",on),dirty=!0},"setCompare");compareBtn.addEventListener("pointerdown",e=>{e.preventDefault(),setCompare(!0)});for(let ev of["pointerup","pointerleave","pointercancel"])compareBtn.addEventListener(ev,()=>comparing&&setCompare(!1));compareBtn.addEventListener("click",e=>e.preventDefault());let panels=createEditPanels({store,host:$("panel-views"),rail:$("rail"),media:__name(()=>media,"media"),onOpen:openPicker,guard:needAccount,onReset:__name(sec=>resetSection(sec),"onReset"),redraw:__name(()=>dirty=!0,"redraw"),isPro,snapshot,artText,unlock,rightHost:$("panel-right"),artTime:__name(()=>artTime,"artTime")});function resetSection(sec){let d=editDefaults();store.update(s=>{sec==="frame"&&(s.frame={...d.frame}),sec==="adjust"&&(s.light=d.light,s.color=d.color,s.detail=d.detail),sec==="looks"&&(s.looks={...d.looks,map:s.looks.map,mapColors:s.looks.mapColors,mapAmount:s.looks.mapAmount}),sec==="film"&&(s.film={...d.film,camera:s.film.camera}),sec==="art"&&(s.art=artDefaults()),sec==="video"&&(s.video=d.video,media?.kind==="video"&&(s.video.end=Math.min(media.duration,EDIT_VIDEO_MAX)))})}__name(resetSection,"resetSection");let transport=createTransport({host:$("transport"),store,media:__name(()=>media,"media"),isPlaying:__name(()=>playing,"isPlaying"),setPlaying,redraw:__name(()=>dirty=!0,"redraw")}),fmtBtn=$("format"),syncTop=__name(()=>{let f=FORMATS.find(x=>x.id===store.state.format)||FORMATS[0];fmtBtn.replaceChildren(...[h("span",{class:"lp-fmt-dot"}),h("span",{class:"label"},f.label),f.ratio?h("span",{class:"lp-fmt-size"},`${f.ratio[0]}:${f.ratio[1]}`):null].filter(Boolean)),undoBtn.disabled=!store.canUndo,redoBtn.disabled=!store.canRedo},"syncTop");fmtBtn.addEventListener("click",()=>panels.setView("frame"));let undoBtn=$("undo"),redoBtn=$("redo");undoBtn.append(icon("undo",16)),redoBtn.append(icon("redo",16)),undoBtn.addEventListener("click",()=>store.undo()),redoBtn.addEventListener("click",()=>store.redo()),$("export").prepend(icon("download",16));let LOOK_SKIP=["areaPts","areaPaint","areaLights","play","freeze","preset"],encodeLook=__name(art=>{let out={},d=hydrateArt(null);for(let k of Object.keys(d))!LOOK_SKIP.includes(k)&&JSON.stringify(art[k])!==JSON.stringify(d[k])&&(out[k]=art[k]);(out.area==="select"||out.area==="paint")&&delete out.area;let bytes=new TextEncoder().encode(JSON.stringify(out)),bin="";for(let b of bytes)bin+=String.fromCharCode(b);return`e=${btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}`},"encodeLook"),decodeLook=__name(data=>{let m=/^e=([A-Za-z0-9_-]+)$/.exec(data||"");if(!m)return null;let bin=atob(m[1].replace(/-/g,"+").replace(/_/g,"/"));return hydrateArt(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))))},"decodeLook");async function sharePicture(){if(!media)return null;draw();let src=artOn(store.state.art)&&sty&&!sty.gl.isContextLost()?sty.canvas:canvas2,k=Math.min(1,1280/Math.max(src.width,src.height)),c=document.createElement("canvas");c.width=Math.max(64,Math.round(src.width*k)),c.height=Math.max(64,Math.round(src.height*k));let g2=c.getContext("2d");g2.fillStyle="#000",g2.fillRect(0,0,c.width,c.height),g2.drawImage(src,0,0,c.width,c.height);for(let q of[.86,.78,.68,.56,.44]){let url=c.toDataURL("image/webp",q),jpeg=url.startsWith("data:image/webp")?url:c.toDataURL("image/jpeg",q);if(jpeg.length<400*1024)return{url:jpeg,w:c.width,h:c.height}}return null}__name(sharePicture,"sharePicture");let shareUi=createPublishDialog({account,made:{picture:sharePicture,data:__name(()=>encodeLook(store.state.art),"data"),name:__name(()=>presetById(store.state.art.preset)?.name||styleById(store.state.art.style)?.name||"","name"),base:__name(()=>store.state.art.style||"","base"),pro:__name(()=>artIsPro(store.state.art),"pro")}});function shareMade(from){if(!media)return toast("Open a photo first, make something, then share it.");media.kind==="video"&&setPlaying(!1),track(`edit_share_${from}`),shareUi.open()}__name(shareMade,"shareMade"),$("share-made")?.prepend(icon("upload",15)),$("share-made")?.addEventListener("click",()=>shareMade("top"));let shareCard=h("div",{class:"ed-share-card glass",hidden:!0});document.body.append(shareCard);let shareTimer=0;function offerShare(){let off=0;try{off=Number(localStorage.getItem("hueloop:edit:share-off")||0)}catch{}if(Date.now()<off||!account.enabled||!artOn(store.state.art))return;let closeCard=__name(later=>{if(shareCard.classList.remove("show"),clearTimeout(shareTimer),setTimeout(()=>shareCard.hidden=!0,250),later)try{localStorage.setItem("hueloop:edit:share-off",String(Date.now()+3*864e5))}catch{}},"closeCard"),pic=h("span",{class:"ed-share-pic"});sharePicture().then(t=>t&&pic.append(h("img",{src:t.url,alt:""}))).catch(()=>{}),shareCard.replaceChildren(pic,h("div",{class:"ed-share-text"},h("b",null,"That looks great. Share it?"),h("span",null,"Put it on the community wall with your name on it. Others can try your look.")),h("div",{class:"ed-share-btns"},h("button",{type:"button",class:"btn primary small",onclick:__name(()=>{closeCard(!1),shareMade("card")},"onclick")},icon("upload",14),"Share to the community"),h("button",{type:"button",class:"btn small",onclick:__name(()=>closeCard(!0),"onclick")},"Not now")),h("button",{type:"button",class:"icon-btn ed-share-x","aria-label":"Close",onclick:__name(()=>closeCard(!1),"onclick")},icon("close",14))),shareCard.hidden=!1,requestAnimationFrame(()=>shareCard.classList.add("show")),clearTimeout(shareTimer),shareTimer=setTimeout(()=>closeCard(!1),16e3)}__name(offerShare,"offerShare");async function openLook(id){try{let r=await fetch(`/api/community/p/${encodeURIComponent(id)}`),d=await r.json(),art=r.ok&&d.preset?.tag==="made"?decodeLook(d.data):null;if(!art)throw new Error("none");if(styleById(art.style)?.pro&&!isPro()&&(art.style=""),media||await openSample("portrait"),!media)return;store.update(s=>{s.art={...art,areaPts:"",play:!0}},{path:"art.style"}),panels.setView("art"),toast(`\u201C${d.preset.name}\u201D by @${d.preset.creator?.handle||"someone"}: its look is on. Open your own photo to use it.`,{ms:6e3}),fetch(`/api/community/p/${encodeURIComponent(id)}/use`,{method:"POST"}).catch(()=>{})}catch{toast("That look could not be opened",{error:!0})}}__name(openLook,"openLook");let exportUi=createEditExport({store,media:__name(()=>media,"media"),isPro,pro:pro2,account,pause:__name(()=>setPlaying(!1),"pause"),artTime:__name(()=>artTime,"artTime"),onSaved:__name(()=>offerShare(),"onSaved"),onShare:__name(()=>shareMade("export"),"onShare")});$("export").addEventListener("click",()=>{if(!media){toast("Open a photo or a video first"),openPicker();return}exportUi.open()});let feedback=createFeedback({app:"edit",account,context:__name(()=>media?`${media.kind} ${media.w} \xD7 ${media.h}${media.duration?`, ${clock(media.duration)}`:""}, format ${store.state.format}`:"nothing open","context")}),phoneAccount=__name(()=>window.matchMedia("(max-width: 680px)").matches&&account.enabled!==!1?accountDialog?.accountRow():null,"phoneAccount");$("rail").append(themeButton({label:"Theme",extra:phoneAccount}),h("button",{type:"button",class:"rail-btn rail-contact",title:"Contact us: share an idea, report a bug or ask a question",onclick:__name(()=>feedback.open(),"onclick")},icon("comment",20),h("span",{class:"rail-label"},"Contact"))),offerBanner({bottom:matchMedia("(max-width: 1000px)").matches?"70px":"12px"}),sheetGrip($("panel-views"),{key:"edit-panels",onClose:__name(()=>panels.setView(""),"onClose")}),spacePlays(()=>{media?.kind==="video"&&document.querySelector(".ed-x-back")?.hidden!==!1&&setPlaying(!playing)}),window.addEventListener("keydown",e=>{let t=e.target;if(t instanceof HTMLInputElement&&!["range","checkbox","button","color","file"].includes(t.type)||t instanceof HTMLTextAreaElement||t?.isContentEditable)return;let mod=e.metaKey||e.ctrlKey;(t instanceof HTMLInputElement||t?.tagName==="SELECT")&&!mod||(mod&&e.key.toLowerCase()==="z"?(e.preventDefault(),e.shiftKey?store.redo():store.undo()):mod&&e.key.toLowerCase()==="y"?(e.preventDefault(),store.redo()):mod&&e.key.toLowerCase()==="o"?(e.preventDefault(),openPicker()):!mod&&e.key==="\\"?e.repeat||setCompare(!0):!mod&&e.key===" "&&media?.kind==="video"?(e.preventDefault(),setPlaying(!playing)):!mod&&e.key.toLowerCase()==="e"&&media?exportUi.open():!mod&&e.key.toLowerCase()==="o"&&openPicker())}),window.addEventListener("keyup",e=>{e.key==="\\"&&comparing&&setCompare(!1)}),syncPro(),syncTop(),panels.setView(read2(VIEW_KEY)||(window.matchMedia("(max-width: 1000px)").matches?"":"adjust")),panels.sync(),layout(),document.body.classList.add("ready");let wanted=new URLSearchParams(location.search);wanted.has("look")?openLook(wanted.get("look")):wanted.has("sample")&&openSample(wanted.get("sample"),wanted.has("preset")?{preset:wanted.get("preset")}:wanted.has("style")?{style:wanted.get("style")}:null)}__name(main,"main");var VIEWS=[{id:"frame",label:"Frame",icon:"crop"},{id:"adjust",label:"Adjust",icon:"sliders"},{id:"film",label:"Film",icon:"aperture"},{id:"looks",label:"Looks",icon:"sparkles"},{id:"grade",label:"Grade",icon:"palette"},{id:"art",label:"Stylize",icon:"brush"},{id:"video",label:"Video",icon:"film"}];function createEditPanels({store,host,rail,media,onOpen,guard=null,onReset,redraw,isPro,snapshot,artText,unlock,rightHost,artTime}){let views=new Map,controls=[],current="",shown2="",def=__name(path=>getPath(editDefaults(),path),"def"),S=__name((path,label,min,max,step=.01,extra={})=>slider(store,{path,label,min,max,step,def:def(path),...extra}),"S"),railBtns=VIEWS.map(v=>h("button",{type:"button",class:"rail-btn","data-view":v.id,title:v.label,onclick:__name(async()=>{let closing=current===v.id&&!document.body.classList.contains("left-collapsed");!closing&&guard&&!await guard()||setView(closing?"":v.id)},"onclick")},icon(v.icon,20),h("span",{class:"rail-label"},v.label)));rail.prepend(...railBtns);function view(id,title,items){for(let c of items)controls.push(...c.group||[c]);let body=h("div",{class:"view-body ed-pad"},items.map(c=>c.el)),head=h("header",{class:"view-head"},h("div",{class:"view-title-row"},h("h2",{class:"view-title"},title))),el=h("section",{class:"panel-view","data-view":id},head,body);host.append(el),views.set(id,el)}__name(view,"view");let sec=__name((id,title,items,open=!0)=>{let s=section({id:`edit-${id}`,title,items,open});return{el:s.el,group:s.controls}},"sec"),isVideo=__name(()=>media()?.kind==="video","isVideo"),formatTiles=FORMATS.map(f=>{let r=f.ratio||[4,3],k=22/Math.max(r[0],r[1]),shape=h("span",{class:`ed-fmt-shape${f.ratio?"":" free"}`,style:{width:`${Math.round(r[0]*k)}px`,height:`${Math.round(r[1]*k)}px`}});return h("button",{type:"button",class:"ed-fmt",title:f.hint,"data-id":f.id,onclick:__name(()=>store.set("format",f.id),"onclick")},shape,h("span",{class:"ed-fmt-label"},f.label),h("span",{class:"ed-fmt-ratio"},f.ratio?`${f.ratio[0]}:${f.ratio[1]}`:"own"))}),formatGrid=custom(h("div",{class:"ed-fmt-grid"},formatTiles),{sync:__name(s=>formatTiles.forEach(b=>b.classList.toggle("active",b.dataset.id===s.format)),"sync")}),turnRow=custom(h("div",{class:"ed-tools"},h("button",{type:"button",class:"btn small",title:"Turn left 90\xB0",onclick:__name(()=>store.set("frame.turn",(store.state.frame.turn+270)%360),"onclick")},icon("undo",15),"Left"),h("button",{type:"button",class:"btn small",title:"Turn right 90\xB0",onclick:__name(()=>store.set("frame.turn",(store.state.frame.turn+90)%360),"onclick")},icon("redo",15),"Right"),h("button",{type:"button",class:"btn small",title:"Mirror left to right",onclick:__name(()=>store.set("frame.flipX",!store.state.frame.flipX),"onclick")},icon("flip",15),"Flip"),h("button",{type:"button",class:"btn small",title:"Mirror top to bottom",onclick:__name(()=>store.set("frame.flipY",!store.state.frame.flipY),"onclick")},h("span",{class:"ed-rot90"},icon("flip",15)),"Flip \u2195")));view("frame","Frame",[subhead("Format"),formatGrid,segmented(store,{path:"frame.fit",label:"Photo",options:[{value:"cover",label:"Fill the frame"},{value:"contain",label:"Whole photo"}]}),color(store,{path:"frame.fill",label:"Around it",when:__name(s=>s.frame.fit==="contain","when")}),subhead("Crop"),S("frame.zoom","Zoom",.2,4,.01,{unit:"\xD7"}),S("frame.straighten","Straighten",-45,45,.1,{unit:"\xB0"}),S("frame.x","Left \xB7 right",-.5,1.5,.001),S("frame.y","Up \xB7 down",-.5,1.5,.001),turnRow,note("Drag the picture to move it; scroll or pinch to zoom. Double-click it to center it again."),button("Reset the frame",{iconName:"reset",onClick:__name(()=>onReset("frame"),"onClick")})]),view("adjust","Adjust",[sec("light","Light",[S("light.exposure","Exposure",-2,2,.01,{hint:"Brighter or darker, like opening the lens"}),S("light.contrast","Contrast",-1,1),S("light.highlights","Highlights",-1,1,.01,{hint:"Bring back a bright sky, or brighten the light parts"}),S("light.shadows","Shadows",-1,1,.01,{hint:"Open up the dark parts, or deepen them"}),S("light.whites","Whites",-1,1),S("light.blacks","Blacks",-1,1)]),sec("color","Color",[S("color.warmth","Warmth",-1,1,.01,{hint:"Cooler (blue) or warmer (amber)"}),S("color.tint","Tint",-1,1,.01,{hint:"Greener or more magenta"}),S("color.vibrance","Vibrance",-1,1,.01,{hint:"Richer dull colors, gentle on skin"}),S("color.saturation","Saturation",-1,1,.01,{hint:"All colors richer, or all the way to black and white"}),S("color.hue","Hue",-180,180,1,{unit:"\xB0"})]),sec("detail","Detail",[S("detail.sharpen","Sharpen",-1,1,.01,{hint:"Right: sharper. Left: softer"}),S("detail.blur","Soft focus",0,1,.005,{hint:"Blur the whole picture"})]),button("Reset adjustments",{iconName:"reset",onClick:__name(()=>onReset("adjust"),"onClick")})]);let film=createFilmView({store,media,S,sec,redraw});view("film","Film",[sec("camera","Camera",[select(store,{path:"film.camera",label:"Shot in",options:CAMERAS,hint:"Footage shot in a camera\u2019s log profile looks flat and grey: pick the profile to turn it into a finished picture"}),note("Shot flat and grey in a log profile? Pick the camera\u2019s log so it looks right before the film goes on.",{when:__name(st=>st.film.camera==="rec709","when")})]),sec("profiles","Film profiles",[film.profiles]),sec("stock","Film stock",[film.stocks,S("film.stockAmount","Strength",0,1,.01,{when:__name(st=>!!st.film.stock,"when")})]),sec("lut","LUT",[film.luts,S("film.lutAmount","Strength",0,1,.01,{when:__name(st=>!!st.film.lut,"when")}),toggle(store,{path:"film.lutLog",label:"Made for camera log",when:__name(st=>!!st.film.lut,"when"),hint:"On: the LUT turns your camera\u2019s log into the picture (a \u201Clog to Rec.709\u201D or a creative LUT for log). Off: it grades the finished picture."})]),sec("grain","Grain",[S("film.grain","Amount",0,1,.005),S("film.grainSize","Size",.5,3,.05,{when:__name(st=>st.film.grain>0,"when"),hint:"Fine like slow film, or coarse like fast film"}),S("film.grainRough","Roughness",0,1,.01,{when:__name(st=>st.film.grain>0,"when"),hint:"Soft clumps or crisp, sharp specks"}),S("film.grainColor","Color",0,1,.01,{when:__name(st=>st.film.grain>0,"when"),hint:"Grain of one tone, or of colors like color negative film"})]),sec("halation","Halation",[S("film.halation","Amount",0,1,.01,{hint:"The red glow film gives around bright lights and edges"}),S("film.halRadius","Spread",0,1,.01,{when:__name(st=>st.film.halation>0,"when")}),color(store,{path:"film.halColor",label:"Color",when:__name(st=>st.film.halation>0,"when")})]),sec("bloom","Bloom",[S("film.bloom","Amount",0,1,.01,{hint:"Bright parts glowing softly into the rest, like a lens with a little haze"}),S("film.bloomRadius","Spread",0,1,.01,{when:__name(st=>st.film.bloom>0,"when")})]),sec("gate","Projector",[S("film.breath","Breath",0,1,.01,{hint:"Light flickering a little from frame to frame (in a video)"}),S("film.weave","Gate weave",0,1,.01,{hint:"The frame drifting a hair in the projector gate (in a video)"}),S("film.damage","Damage",0,1,.01,{hint:"Dust and fine scratches, new every frame in a video"}),S("film.overscan","Overscan",0,1,.01,{hint:"Show the whole film frame with its rounded edges and the dark film around it"})],!1),sec("response","Response",[S("film.compression","Compression",0,1,.01,{hint:"Highlights roll off softly, the way negative film holds a bright sky"}),S("film.vignette","Vignette",0,1,.01,{hint:"Darker corners, like an old lens"})]),button("Reset film",{iconName:"reset",onClick:__name(()=>onReset("film"),"onClick")})]);let textures=chipGrid(store,"looks.texture",TEXTURE_CHOICES);view("looks","Looks",[sec("finish","Finish",[S("looks.fade","Fade",0,1,.01,{hint:"A matte look: lifted blacks, softer whites"}),S("looks.chroma","Color fringe",0,1,.01,{hint:"Red and blue edges, like an old lens"})]),sec("texture","Texture",[textures,S("looks.textureAmount","Amount",0,1,.01,{when:__name(st=>st.looks.texture!=="none","when")})]),sec("leak","Light leak",[S("looks.leak","Light leak",0,1,.01,{hint:"Warm light bleeding in from one edge (it drifts in a video)"}),color(store,{path:"looks.leakColor",label:"Color",when:__name(st=>st.looks.leak>0,"when")}),S("looks.leakAngle","From",0,360,1,{unit:"\xB0",when:__name(st=>st.looks.leak>0,"when")}),S("looks.leakSeed","Shape",0,20,1,{when:__name(st=>st.looks.leak>0,"when"),integer:!0})],!1),sec("motion","Motion and screen",[S("looks.motion","Motion blur",0,3,.01,{hint:"Streak the picture along one direction, like a camera swept past it"}),S("looks.motionAngle","Direction",0,180,1,{unit:"\xB0",when:__name(st=>st.looks.motion>0,"when")}),S("looks.crt","CRT screen",0,1,.01,{hint:"Show it on an old picture tube: phosphor lines and glow"})],!1),button("Reset looks",{iconName:"reset",onClick:__name(()=>onReset("looks"),"onClick")})]);let group2="film",chips=PALETTE_GROUPS.map(g2=>h("button",{type:"button",class:"filter-chip","data-g":g2.id,onclick:__name(()=>{group2=g2.id,paintGrid()},"onclick")},g2.label)),grid=h("div",{class:"ed-grade-grid"}),none=h("button",{type:"button",class:"ed-grade",title:"No color grade",onclick:__name(()=>store.setMany({"looks.map":"","looks.mapColors":[]},{path:"looks.map"}),"onclick")},h("span",{class:"ed-grade-strip none"}),h("span",{class:"ed-grade-name"},"None"));function paintGrid(){chips.forEach(c=>c.classList.toggle("active",c.dataset.g===group2)),grid.replaceChildren(none,...PALETTES.filter(p=>p.group===group2).map(p=>h("button",{type:"button",class:"ed-grade","data-id":p.id,title:p.name,onclick:__name(()=>store.setMany({"looks.map":p.id,"looks.mapColors":[...p.colors],...store.state.looks.map?{}:{"looks.mapAmount":.6}},{path:"looks.map"}),"onclick")},h("span",{class:"ed-grade-strip",style:{background:paletteCss(p)}}),h("span",{class:"ed-grade-name"},p.name)))),syncGrid(store.state)}__name(paintGrid,"paintGrid");function syncGrid(s){for(let b of grid.children)b.classList.toggle("active",(b.dataset.id||"")===s.looks.map)}__name(syncGrid,"syncGrid"),view("grade","Color grade",[note("Read the picture\u2019s light through a palette, from its shadows to its highlights: the colors of a film, a night in neon or a pastel morning."),custom(h("div",{class:"ed-chips"},chips)),custom(grid,{sync:syncGrid}),S("looks.mapAmount","Strength",0,1,.01,{when:__name(s=>!!s.looks.map,"when")})]),paintGrid();let art=createArtView({store,media,isPro,upgrade:__name(r=>pro.upgrade(r),"upgrade"),snapshot,getText:artText,unlock,rightHost,getTime:artTime});view("art","Stylize",art.items);let span=custom(h("p",{class:"note ed-span"}),{sync:__name(s=>{let m=media();if(m?.kind!=="video")return;let sp=clipSpan(s,m.duration);span.el.textContent=`Plays ${clock(sp.start)} \u2192 ${clock(sp.end)} of ${clock(m.duration)}: ${sp.length.toFixed(1)} s${sp.speed!==1?` at ${sp.speed}\xD7`:""}. Drag the ends of the bar under the video to trim it. An export is up to ${EDIT_VIDEO_MAX} seconds.`},"sync")});view("video","Video",[custom(h("p",{class:"note ed-novideo"},"Open a video to trim it, change its speed and its sound."," ",h("button",{type:"button",class:"link-btn",onclick:onOpen},"Open a video")),{when:__name(()=>!isVideo(),"when")}),span,segmented(store,{path:"video.speed",label:"Speed",options:[.5,1,1.5,2].map(v=>({value:v,label:`${v}\xD7`})),when:isVideo}),S("video.speed","Speed",.25,4,.05,{unit:"\xD7",when:isVideo}),toggle(store,{path:"video.muted",label:"Mute",when:isVideo}),S("video.volume","Volume",0,2,.01,{when:__name(s=>isVideo()&&!s.video.muted,"when"),hint:"Up to twice as loud in the export"}),button("Reset trim, speed and sound",{iconName:"reset",onClick:__name(()=>onReset("video"),"onClick"),when:isVideo})]);function setView(id){let collapse=!id;if(document.body.classList.toggle("left-collapsed",collapse),railBtns.forEach(b=>b.classList.toggle("active",!collapse&&b.dataset.view===id)),document.body.classList.toggle("art-open",!collapse&&id==="art"),document.body.classList.toggle("ed-framing",!collapse&&id==="frame"),collapse){shown2="",art.shown(!1);return}current=id,shown2=id;for(let[k,el]of views)el.classList.toggle("active",k===id);write2(VIEW_KEY,id),film.shown(id==="film"),art.shown(id==="art")}__name(setView,"setView");function sync2(){let s=store.state;for(let c of controls){let show=!c.when||c.when(s);c.el.hidden=!show,show&&c.sync?.(s)}}__name(sync2,"sync");function refresh(){railBtns.forEach(b=>b.classList.toggle("dim",b.dataset.view==="video"&&!isVideo())),film.mediaChanged(),art.mediaChanged(),sync2()}return __name(refresh,"refresh"),{setView,sync:sync2,refresh,get view(){return shown2}}}__name(createEditPanels,"createEditPanels");function chipGrid(store,path,options){let btns=options.map(o=>h("button",{type:"button",class:"ed-chip",title:o.label,onclick:__name(()=>store.set(path,o.value),"onclick")},o.label));return custom(h("div",{class:"ed-chip-grid"},btns),{sync:__name(s=>btns.forEach((b,i)=>b.classList.toggle("active",options[i].value===getPath(s,path))),"sync")})}__name(chipGrid,"chipGrid");function createFilmView({store,media,redraw}){let profBtns=PROFILES.map(p=>h("button",{type:"button",class:"ed-prof",title:p.hint,onclick:__name(()=>{let next={...editDefaults().film,camera:store.state.film.camera,lut:store.state.film.lut,lutAmount:store.state.film.lutAmount,lutLog:store.state.film.lutLog,...p.film};store.setMany(Object.fromEntries(Object.entries(next).map(([k,v])=>[`film.${k}`,v])),{path:"film.profile"})},"onclick")},h("span",{class:"ed-prof-name"},p.name),h("span",{class:"ed-prof-hint"},p.short))),profiles=custom(h("div",{class:"ed-prof-grid"},profBtns),{sync:__name(s=>profBtns.forEach((b,i)=>b.classList.toggle("active",Object.entries(PROFILES[i].film).every(([k,v])=>s.film[k]===v))),"sync")}),tiles=[{id:"",name:"None"},...STOCKS].map(st=>{let cv=h("canvas",{class:"ed-stock-pic",width:96,height:96});return{b:h("button",{type:"button",class:"ed-stock","data-id":st.id,title:st.name,onclick:__name(()=>store.setMany({"film.stock":st.id,...store.state.film.stock?{}:{"film.stockAmount":1}},{path:"film.stock"}),"onclick")},cv,h("span",{class:"ed-stock-name"},st.name)),cv,id:st.id}}),stocks=custom(h("div",{class:"ed-stock-grid"},tiles.map(t=>t.b)),{sync:__name(s=>{tiles.forEach(t=>t.b.classList.toggle("active",t.id===s.film.stock)),queueThumbs(s)},"sync")}),thumbDev=null,thumbKey="",mediaId=0,visible=!1,timer=0,thumbStateKey=__name(s=>JSON.stringify([mediaId,s.light,s.color,s.frame.turn,s.frame.flipX,s.frame.flipY,s.film.camera,s.film.lut,s.film.lutAmount,s.film.lutLog,s.film.compression,s.looks.fade]),"thumbStateKey");function queueThumbs(s){if(!visible||!media())return;let key=thumbStateKey(s);key!==thumbKey&&(clearTimeout(timer),timer=setTimeout(()=>paintThumbs(key),thumbKey?220:0))}__name(queueThumbs,"queueThumbs");function paintThumbs(key){let m=media();if(!m||!visible)return;try{(!thumbDev||thumbDev.gl.isContextLost())&&(thumbDev=new Develop)}catch{return}thumbKey=key;let s=store.state;thumbDev.setSource(m.el,{force:!0});let turned=s.frame.turn/90%2===1,sw=turned?m.h:m.w,sh=turned?m.w:m.h,side=Math.round(96*Math.min(2,window.devicePixelRatio||1)),k=side/Math.min(sw,sh),w=Math.max(side,Math.round(sw*k)),hh=Math.max(side,Math.round(sw===sh?side:sh*k)),lut=cachedLut(s.film.lut);for(let t of tiles){let e={...s,film:{...s.film,stock:t.id,stockAmount:1,grain:0,halation:0,bloom:0,damage:0,overscan:0},looks:{...s.looks,leak:0}},pic=thumbDev.render(e,w,hh,{still:!0,px:1,lut});t.cv.width!==side&&(t.cv.width=side,t.cv.height=side),t.cv.getContext("2d").drawImage(pic,(w-side)/2,(hh-side)/2,side,side,0,0,side,side)}}__name(paintThumbs,"paintThumbs");let input=h("input",{type:"file",accept:".cube",multiple:!0,hidden:!0}),list=h("div",{class:"ed-lut-list"}),importBtn=h("button",{type:"button",class:"btn small ed-lut-add",onclick:__name(()=>input.click(),"onclick")},icon("plus",15),"Import a .cube LUT");input.addEventListener("change",async()=>{let files=[...input.files];input.value="";let last=null;for(let f of files)try{last=await addLut(f)}catch(e){toast(e.message||`${f.name} could not be read`,{error:!0,ms:5e3})}last&&(store.setMany({"film.lut":last.id,...store.state.film.lut?{}:{"film.lutAmount":1}},{path:"film.lut"}),toast(`${last.name} added`)),paintLuts()});function paintLuts(){let cur=store.state.film.lut,items=lutList();list.replaceChildren(...items.map(l=>h("div",{class:`ed-lut${l.id===cur?" active":""}`},h("button",{type:"button",class:"ed-lut-pick",title:`Use ${l.name}`,onclick:__name(()=>pick(l.id===cur?"":l.id),"onclick")},h("span",{class:"ed-lut-dot"}),h("span",{class:"ed-lut-name"},l.name),h("span",{class:"ed-lut-size"},`${l.size}\xB3`)),h("button",{type:"button",class:"icon-btn ed-lut-x",title:`Remove ${l.name}`,"aria-label":`Remove ${l.name}`,onclick:__name(async()=>{await removeLut(l.id),store.state.film.lut===l.id&&store.set("film.lut",""),paintLuts()},"onclick")},icon("close",13))))),items.length||list.append(h("p",{class:"note"},"Bring your own look: a .cube LUT from Resolve, Premiere, After Effects or your camera maker. It stays in this browser."))}__name(paintLuts,"paintLuts");function pick(id){store.set("film.lut",id)}__name(pick,"pick");let lutShown="",luts=custom(h("div",{class:"ed-luts"},importBtn,input,list),{sync:__name(s=>{lutShown!==s.film.lut&&(lutShown=s.film.lut,paintLuts(),s.film.lut&&!cachedLut(s.film.lut)&&getLut(s.film.lut).then(l=>{!l&&store.state.film.lut===s.film.lut&&(toast("That LUT is no longer in this browser",{error:!0}),store.set("film.lut","")),thumbKey="",queueThumbs(store.state),redraw()}))},"sync")});return paintLuts(),{profiles,stocks,luts,shown(on){visible=on,on&&queueThumbs(store.state)},mediaChanged(){mediaId++,thumbKey="",queueThumbs(store.state)}}}__name(createFilmView,"createFilmView");function createTransport({host,store,media,isPlaying,setPlaying,redraw}){let playBtn=h("button",{type:"button",class:"icon-btn ed-play","aria-label":"Play or pause (space)",onclick:__name(()=>setPlaying(!isPlaying()),"onclick")}),time=h("span",{class:"ed-time"}),track2=h("div",{class:"ed-track"}),sel=h("div",{class:"ed-track-sel"}),hA=h("div",{class:"ed-handle start",title:"Start: drag to trim","aria-label":"Start"}),hB=h("div",{class:"ed-handle end",title:"End: drag to trim","aria-label":"End"}),head=h("div",{class:"ed-playhead"});track2.append(sel,head,hA,hB);let muteBtn=h("button",{type:"button",class:"icon-btn ed-mute","aria-label":"Sound on or off",onclick:__name(()=>store.set("video.muted",!store.state.video.muted),"onclick")});host.append(playBtn,time,track2,muteBtn);let dur=__name(()=>media()?.duration||1,"dur"),pct=__name(t=>`${(Math.max(0,Math.min(1,t/dur()))*100).toFixed(3)}%`,"pct"),at=__name(clientX=>{let r=track2.getBoundingClientRect();return Math.max(0,Math.min(1,(clientX-r.left)/Math.max(1,r.width)))*dur()},"at"),drag=null,begin=__name(kind=>e=>{media()&&(e.preventDefault(),e.stopPropagation(),drag=kind,track2.setPointerCapture(e.pointerId),move(e))},"begin"),move=__name(e=>{if(!drag)return;let m=media(),t=at(e.clientX),v=store.state.video;if(drag==="start"){let end2=v.end>0?v.end:m.duration,start3=Math.max(0,Math.min(t,end2-.2));store.set("video.start",start3,{commit:!1}),seek(m.el,start3).then(redraw)}else if(drag==="end"){let end2=Math.min(m.duration,Math.max(t,v.start+.2));store.set("video.end",end2,{commit:!1}),seek(m.el,Math.max(v.start,end2-.04)).then(redraw)}else seek(m.el,t).then(()=>{redraw(),tick()})},"move");hA.addEventListener("pointerdown",begin("start")),hB.addEventListener("pointerdown",begin("end")),track2.addEventListener("pointerdown",e=>{e.target===hA||e.target===hB||(isPlaying()&&setPlaying(!1),begin("seek")(e))}),track2.addEventListener("pointermove",move);let end=__name(()=>{drag&&(drag=null,store.commit())},"end");track2.addEventListener("pointerup",end),track2.addEventListener("pointercancel",end);function tick(){let m=media();m?.kind==="video"&&(head.style.left=pct(m.el.currentTime),time.textContent=`${clock(m.el.currentTime)} / ${clock(m.duration)}`)}__name(tick,"tick");function sync2(){playBtn.replaceChildren(icon(isPlaying()?"pause":"play",18));let muted=store.state.video.muted;muteBtn.replaceChildren(icon(muted?"eyeOff":"music",17)),muteBtn.classList.toggle("off",muted),muteBtn.title=muted?"Sound off: turn it on":"Sound on: turn it off"}__name(sync2,"sync");function refresh(){let m=media();if(host.hidden=m?.kind!=="video",host.hidden)return;let sp=clipSpan(store.state,m.duration);sel.style.left=pct(sp.start),sel.style.width=`calc(${pct(sp.end)} - ${pct(sp.start)})`,hA.style.left=pct(sp.start),hB.style.left=pct(sp.end),sync2(),tick()}return __name(refresh,"refresh"),{refresh,tick,sync:sync2}}__name(createTransport,"createTransport");function createEditExport({store,media,isPro,pro:pro2,account,pause,artTime,onSaved,onShare}){let prefs={kind:"png",long:0,short:1080,fps:30,seconds:5},busy2=!1,abort=null,kindSeg=h("div",{class:"segmented"}),sizeSeg=h("div",{class:"segmented wrap"}),fpsSeg=h("div",{class:"segmented"}),lenSeg=h("div",{class:"segmented"}),lenRow=h("div",{class:"ctl ctl-seg"},h("label",{class:"ctl-label"},"Length"),lenSeg),sizeRow=h("div",{class:"ctl ctl-seg"},h("label",{class:"ctl-label"},"Size"),sizeSeg),fpsRow=h("div",{class:"ctl ctl-seg"},h("label",{class:"ctl-label"},"Frames a second"),fpsSeg),how=h("p",{class:"note"}),quota=h("p",{class:"note quota-note"}),bar=h("div",{class:"progress",hidden:!0},h("div",{class:"progress-track"},h("div",{class:"progress-bar"})),h("span",{class:"progress-text"},"0%")),goBtn=h("button",{type:"button",class:"btn primary wide"}),shareRow=h("button",{type:"button",class:"btn wide ed-ex-share",onclick:__name(()=>{close(),onShare?.()},"onclick")},icon("upload",15),"Share to the community"),cancelBtn=h("button",{type:"button",class:"btn wide",hidden:!0,onclick:__name(()=>abort?.abort(),"onclick")},"Cancel"),closeBtn=h("button",{type:"button",class:"icon-btn ed-x-close","aria-label":"Close",onclick:__name(()=>close(),"onclick")},icon("close",16)),dlg=h("div",{class:"ed-x glass",role:"dialog","aria-modal":"true","aria-label":"Export"},closeBtn,h("h2",{class:"ed-x-title"},"Export"),h("div",{class:"ctl ctl-seg"},h("label",{class:"ctl-label"},"As"),kindSeg),sizeRow,fpsRow,lenRow,how,quota,bar,goBtn,cancelBtn,shareRow),back=h("div",{class:"ed-x-back",hidden:!0,onclick:__name(e=>e.target===back&&!busy2&&close(),"onclick")},dlg);document.body.append(back),goBtn.addEventListener("click",()=>run2());let seg=__name((host,items,value,onPick)=>{host.replaceChildren(...items.map(it=>h("button",{type:"button",class:`seg-btn${it.value===value?" active":""}${it.locked?" locked":""}`,title:it.title||it.label,onclick:__name(()=>it.locked?pro2?.upgrade(it.why):onPick(it.value),"onclick")},it.label,it.locked?h("span",{class:"ed-pro-tag"},"Pro"):null)))},"seg");function render(){let m=media();if(!m||back.hidden)return;let video=m.kind==="video",e=store.state,styled=artOn(e.art),moving=!video&&styled&&artMoves(e.art);if(video&&prefs.kind!=="mp4"&&!prefs.kindChosen&&(prefs.kind="mp4"),!video&&prefs.kind==="mp4"&&(prefs.kind="png"),prefs.kind==="loop"&&!moving&&(prefs.kind="png"),seg(kindSeg,[...video?[{value:"mp4",label:"Video (MP4)"}]:[],...moving?[{value:"loop",label:"Loop (MP4)",title:"A short video of the style moving"}]:[],{value:"png",label:video?"Picture (PNG)":"PNG"},{value:"jpg",label:video?"Picture (JPG)":"JPG"}],prefs.kind,v=>{prefs.kind=v,prefs.kindChosen=!0,render()}),lenRow.hidden=prefs.kind!=="loop",prefs.kind==="mp4"||prefs.kind==="loop"){let loop=prefs.kind==="loop",opts=[720,1080,1440,2160].map(s2=>({value:s2,label:s2===2160?"4K":`${s2}p`,locked:s2>1080&&!isPro(),why:"Pro exports videos at 1440p and 4K."}));prefs.shortChosen||(prefs.short=[720,1080,1440,2160].filter(s2=>s2<=Math.max(720,Math.min(m.w,m.h))&&(isPro()||s2<=1080)).pop()),!isPro()&&prefs.short>1080&&(prefs.short=1080),seg(sizeSeg,opts,prefs.short,v=>{prefs.short=v,prefs.shortChosen=!0,render()}),seg(fpsSeg,[24,30,60].map(f=>({value:f,label:String(f),locked:f>30&&!isPro(),why:"Pro exports videos at 60 frames a second."})),prefs.fps,v=>{prefs.fps=v,render()}),fpsRow.hidden=!1;let s=exportSize(e,m.w,m.h,{short:prefs.short});if(loop)!isPro()&&prefs.seconds>8&&(prefs.seconds=8),artLoop.seconds=prefs.seconds,seg(lenSeg,[3,5,8,12,20].map(n=>({value:n,label:`${n} s`,locked:n>8&&!isPro(),why:"Pro exports loops of 12 and 20 seconds."})),prefs.seconds,v=>{prefs.seconds=v,artLoop.seconds=v,render()}),how.textContent=`An MP4 of your photo with the style moving, ${s.width} \xD7 ${s.height}, ${prefs.seconds} seconds at ${prefs.fps} frames a second. It is made frame by frame, so it can take a little while.`;else{let sp=clipSpan(e,m.duration),sound=!e.video.muted&&e.video.volume>0;how.textContent=`An MP4, ${s.width} \xD7 ${s.height}, ${sp.length.toFixed(1)} seconds at ${prefs.fps} frames a second${sound?", with its sound":", without sound"}. It is made frame by frame, so it can take a little while.`}}else{let own=Math.max(m.w,m.h),cap=Math.min(isPro()?8192:FREE_IMAGE_SIDE,styled?ART_MAX_SIDE:8192),full=Math.min(cap,Math.max(1080,own)),sizes=[...new Set([1080,2160,full].filter(x=>x<=full))].sort((a,b)=>a-b);(!prefs.long||!sizes.includes(prefs.long))&&(prefs.long=full),seg(sizeSeg,sizes.map(v=>({value:v,label:v===full?`Full (${v})`:`${v}`})),prefs.long,v=>{prefs.long=v,render()}),fpsRow.hidden=!0;let s=exportSize(e,m.w,m.h,{long:prefs.long});how.textContent=`A ${prefs.kind.toUpperCase()} picture, ${s.width} \xD7 ${s.height}${video?", of the frame you are on":""}${styled&&e.art.bg==="clear"&&prefs.kind==="png"?", see-through where the style leaves it empty":""}.`}styled&&artIsPro(e.art)&&!isPro()&&(how.textContent+=` \u201C${styleById(e.art.style).name}\u201D is a Pro style: exporting with it needs Pro.`);let q="";if(!isPro()&&account)if(account.enabled&&!account.signedIn)q=`Sign in to export: ${FREE_EXPORTS_DAY} free exports a day, no watermark.`;else{let left=account.remaining?.();left&&(q=`${left.day} of ${FREE_EXPORTS_DAY} free exports left today.`)}quota.textContent=q,quota.hidden=!q,goBtn.replaceChildren(icon("download",16),busy2?"Exporting\u2026":"Download"),goBtn.hidden=busy2,cancelBtn.hidden=!busy2}__name(render,"render");function open(){pause(),back.hidden=!1,render()}__name(open,"open");function close(){back.hidden=!0}__name(close,"close");function setProgress(v){bar.hidden=v==null,v!=null&&(bar.querySelector(".progress-bar").style.width=`${Math.round(v*100)}%`,bar.querySelector(".progress-text").textContent=`${Math.round(v*100)}%`)}__name(setProgress,"setProgress");async function reserve(kind){if(!account||isPro())return{ok:!0,pro:!0};let r;try{if(r=account.guest?{ok:!1,reason:"signin"}:await account.reserveExport(kind),r.reason==="signin"){if(!await account.requestSignIn(`Sign in to export. ${FREE_EXPORTS_DAY} free exports a day, no watermark.`))return null;if(isPro())return{ok:!0,pro:!0};r=await account.reserveExport(kind)}}catch(e){return toast(e.message||"Couldn\u2019t start the export",{error:!0}),null}return r.ok?r:(pro2?.upgrade(r.reason==="month"?"You\u2019ve used this month\u2019s free exports. Pro exports are unlimited.":"You\u2019ve used today\u2019s free exports: they come back tomorrow. Pro exports are unlimited."),null)}__name(reserve,"reserve");async function run2(){let m=media();if(!m||busy2)return;let e=JSON.parse(JSON.stringify(store.state)),video=prefs.kind==="mp4"||prefs.kind==="loop";if(artOn(e.art)&&artIsPro(e.art)&&!isPro()){pro2?.upgrade(`\u201C${styleById(e.art.style).name}\u201D is a Pro style. Go Pro to export with it, or pick another style.`);return}let ticket=await reserve(video?"video":"image");if(!ticket)return;busy2=!0,abort=new AbortController,render(),setProgress(0);let name=slug((m.name||"edit").replace(/\.\w+$/,""))||"edit",saved=!1;try{let out;if(prefs.kind==="loop"){let s=exportSize(e,m.w,m.h,{short:prefs.short});out=await exportLoop(m.el,e,{...s,fps:prefs.fps,seconds:prefs.seconds,onProgress:setProgress,signal:abort.signal})}else if(video){let s=exportSize(e,m.w,m.h,{short:prefs.short});out=await exportClip(m.url,m.file,e,{...s,fps:prefs.fps,onProgress:setProgress,signal:abort.signal})}else{let s=exportSize(e,m.w,m.h,{long:prefs.long});out=await exportPhoto(m.el,e,{...s,format:prefs.kind,artTime:artTime(),artLoop:m.kind==="video"?0:artLoop.seconds}),setProgress(1)}saved=await downloadBlob(out.blob,`${name}-hueloop.${out.ext}`),saved&&toast(video?`Video saved: ${out.width} \xD7 ${out.height}${out.sound?", with sound":""}`:`Picture saved: ${out.width} \xD7 ${out.height}`),saved&&close(),saved&&setTimeout(()=>onSaved?.(),900)}catch(err){err.name!=="AbortError"?(console.error(err),toast(err.message||"The export failed",{error:!0,ms:6e3})):toast("Export cancelled")}finally{saved||await account?.releaseExport?.(ticket),busy2=!1,abort=null,setProgress(null),render()}}return __name(run2,"run"),window.addEventListener("keydown",ev=>{ev.key==="Escape"&&!back.hidden&&!busy2&&close()}),{open,render}}__name(createEditExport,"createEditExport");main().catch(e=>{throw document.body.classList.add("ready"),e});
