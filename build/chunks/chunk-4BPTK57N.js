/*g2*/
import{__name}from"./chunk-E2KFFBTD.js";function savedPro(){try{return["backdrop:license:v1","backdrop:license:account"].some(k=>!!JSON.parse(localStorage.getItem(k)||"null")?.active)}catch{return!1}}__name(savedPro,"savedPro");function markPro(on=savedPro()){document.documentElement.classList.toggle("is-pro",on)}__name(markPro,"markPro");export{savedPro,markPro};
