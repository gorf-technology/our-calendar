'use strict';
// =====================================================================
// 둘만의 공유 캘린더 — 서비스 워커 v1.2.0 (2026-12-13)
// index.html 과 같은 버전 묶음: 둘을 함께 올리고 SW_VERSION 과 index.html 의 APP_VERSION 을 같게 유지.
// 캐시 없음(fetch 를 가로채지 않음) — 화면 파일은 늘 네트워크에서 받음.
// 하는 일: 아침 알림 표시(push), 알림 누르면 그 캘린더 열기(notificationclick)
//   서버는 Declarative Web Push 형식({"web_push":8030,"notification":{...}})으로 보냄.
//   iOS 18.4+ 는 이 형식을 직접 표시하고(여기 push 이벤트가 안 올 수 있음), 그 밖의 브라우저는 여기서 읽어 표시
// =====================================================================
const SW_VERSION = '1.2.0';

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

function inScope(url) {
  try { return new URL(url, self.registration.scope).href.indexOf(self.registration.scope) === 0; } catch (x) { return false; }
}

self.addEventListener('push', function (e) {
  var m = null;
  try { m = e.data ? e.data.json() : null; } catch (x) { m = null; }
  var n = (m && m.notification) || {};
  var url = inScope(n.navigate) ? n.navigate : self.registration.scope;
  // 알림은 반드시 띄움(웹 푸시 약속: 보이지 않는 푸시 금지)
  e.waitUntil(self.registration.showNotification(n.title || '둘만의 캘린더', {
    body: n.body || (m ? '' : '새 알림이 있어요'),
    tag: n.tag || 'cal',
    lang: n.lang || 'ko-KR',
    dir: n.dir || 'ltr',
    silent: n.silent === true,
    icon: 'apple-touch-icon.png',
    data: { url: url }
  }));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && inScope(e.notification.data.url)) ? e.notification.data.url : self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) {
        return c.focus().then(function (fc) { return (fc || c).navigate ? (fc || c).navigate(url).catch(function () {}) : null; });
      }
    }
    return self.clients.openWindow(url);
  }));
});
