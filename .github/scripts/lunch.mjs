// 每天中午 12 點（台灣時間）推播「辛苦了！要記得準時吃飯喔」給所有開啟提醒的手機
import fs from 'node:fs';
import vm from 'node:vm';
import webpush from 'web-push';

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync('config.js', 'utf8'), ctx);
const C = ctx.window.APP_CONFIG;
const MSG = process.env.MSG || '辛苦了！要記得準時吃飯喔';

// GitHub 排程常會提早或延後幾分鐘；提早的話就等到台灣 12:00（UTC 04:00）
if (process.env.GITHUB_EVENT_NAME === 'schedule') {
  const t = new Date(); t.setUTCHours(4, 0, 0, 0);
  const wait = t - Date.now();
  if (wait > 0 && wait < 30 * 60 * 1000) await new Promise(r => setTimeout(r, wait));
}

webpush.setVapidDetails('https://tingwei20071016-spec.github.io/work-helper/', C.vapidPublicKey, process.env.VAPID_PRIVATE_KEY);
const base = `https://firestore.googleapis.com/v1/projects/${C.firebase.projectId}/databases/(default)/documents/families/${C.familyCode}/meta`;
const key = `key=${C.firebase.apiKey}`;
const res = await fetch(`${base}?pageSize=300&${key}`);
if (!res.ok) throw new Error('讀取訂閱失敗 ' + res.status + ' ' + await res.text());
const docs = ((await res.json()).documents || []).filter(d => d.name.split('/').pop().startsWith('sub_'));
console.log(`共有 ${docs.length} 支手機開啟提醒`);
let ok = 0;
for (const d of docs) {
  const id = d.name.split('/').pop();
  try {
    const sub = JSON.parse(d.fields.sub.stringValue);
    await webpush.sendNotification(sub, JSON.stringify({ title: '工作助手', body: MSG }), { TTL: 3600, urgency: 'high' });
    ok++;
  } catch (e) {
    console.log(id, '傳送失敗', e.statusCode || '', e.body || e.message);
    if (e.statusCode === 404 || e.statusCode === 410) {
      await fetch(`${base}/${id}?${key}`, { method: 'DELETE' });
      console.log(id, '這支手機已取消提醒，已移除');
    }
  }
}
console.log(`成功傳送 ${ok} 則`);
