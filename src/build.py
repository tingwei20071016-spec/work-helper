import json, os, sys
from PIL import Image, ImageDraw
out=os.path.abspath(sys.argv[1]); os.makedirs(out+'/icons',exist_ok=True)
def icon(n):
    s=n/512; im=Image.new('RGB',(n,n),'#2f4a63'); d=ImageDraw.Draw(im)
    # three stacked crates
    def box(x,y,w,h,c):
        d.rounded_rectangle([x*s,y*s,(x+w)*s,(y+h)*s],radius=18*s,fill=c)
        d.rectangle([(x+w/2-14)*s,(y)*s,(x+w/2+14)*s,(y+40)*s],fill='#2f4a63')
    box(96,272,150,130,'#e59a10'); box(266,272,150,130,'#f3c160'); box(181,128,150,130,'#e59a10')
    d.rounded_rectangle([80*s,418*s,432*s,436*s],radius=8*s,fill='#eef1f4')
    return im
for n,name in [(180,'apple-touch-icon.png'),(192,'icon-192.png'),(512,'icon-512.png')]:
    icon(n).save(f'{out}/icons/{name}')
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
body=open('庫存盤點.html',encoding='utf-8').read()
head='''<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="工作助手">
<meta name="theme-color" content="#eef1f4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#12171d" media="(prefers-color-scheme: dark)">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}[hidden]{display:none!important}</style>
'''
body=body.replace('<meta name="claude:viewport-fit-sides" content="cover">\n','')
i=body.index('</style>')+len('</style>')
html=head+body[:i]+'\n</head>\n<body>\n'+body[i:]+'''
<script src="config.js?v=8"></script>
<script src="sync.js?v=8"></script>
<script>
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));}
</script>
</body>
</html>
'''
open(out+'/index.html','w',encoding='utf-8').write(html)
json.dump({"name":"工作助手","short_name":"工作助手","lang":"zh-Hant","start_url":"./","scope":"./","display":"standalone",
 "background_color":"#eef1f4","theme_color":"#2f4a63",
 "icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]},
 open(out+'/manifest.webmanifest','w',encoding='utf-8'),ensure_ascii=False,indent=2)
open(out+'/sw.js','w').write('''// 離線快取：第一次開啟後，沒有網路也能使用
const CACHE='inv-v9';
const FILES=['./','./index.html','./manifest.webmanifest','./config.js','./sync.js','./icons/apple-touch-icon.png','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('push',e=>{let d={};try{d=e.data.json();}catch(x){d={body:e.data&&e.data.text()};}
  e.waitUntil(self.registration.showNotification(d.title||'工作助手',{body:d.body||'辛苦了！要記得準時吃飯喔',icon:'icons/icon-192.png',badge:'icons/icon-192.png'}));});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(ws=>ws.length?ws[0].focus():clients.openWindow('./')));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  if(new URL(e.request.url).origin!==self.location.origin) return; // Google、Firebase 等外部連線不經過快取
  // 先用網路取得最新版，失敗（離線）時改用快取
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
});
''')

import shutil
shutil.copy('sync.js',out+'/sync.js')
import os.path
if not os.path.exists(out+'/config.js'):
    open(out+'/config.js','w',encoding='utf-8').write("""// 你的 Google 設定（之後由 Claude 幫你填）。這些值本來就是公開的，安全性靠 Google 後台的網址限制。
window.APP_CONFIG = {
  firebase: null,      // 家人共用庫存：Firebase 網頁應用程式設定
  googleMapsKey: ""    // 門牌定位：Google Maps API 金鑰
};
""")

