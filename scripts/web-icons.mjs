// 웹 빌드(dist/index.html)에 홈 화면 아이콘·앱 정보를 넣는다.
// 아이콘 주소 끝에 버전을 붙여 휴대폰·브라우저가 예전 아이콘을 계속 쓰지 않게 한다.
// 실행: expo export 다음에 node scripts/web-icons.mjs
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const v = createHash('md5').update(readFileSync(new URL('../assets/icon.png', import.meta.url))).digest('hex').slice(0, 8);
const tags = [
  `<link rel="icon" href="/asset-app/favicon.ico?v=${v}"/>`,
  `<link rel="apple-touch-icon" href="/asset-app/apple-touch-icon.png?v=${v}"/>`,
  `<link rel="manifest" href="/asset-app/manifest.webmanifest?v=${v}"/>`,
  '<meta name="apple-mobile-web-app-title" content="Leafy Wealth"/>',
  '<meta name="apple-mobile-web-app-capable" content="yes"/>',
  '<meta name="theme-color" content="#0f1b3d"/>',
  '<meta name="google" content="notranslate"/>',
  // 아이폰 사파리: 페이지 전체가 당겨지거나 키보드 때문에 밀려 올라가지 않게 고정 (스크롤은 앱 안쪽 화면만)
  '<style>html,body{height:100%;margin:0;overflow:hidden;overscroll-behavior:none}body{position:fixed;inset:0;width:100%}body{font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",Roboto,"Segoe UI",sans-serif}#root{height:100%;display:flex}input[type=date]::-webkit-date-and-time-value{text-align:left}input[type=date]::-webkit-calendar-picker-indicator{display:none}</style>',
  // 손가락으로 확대·두 번 탭 확대 막기 (앱처럼). 아이폰 사파리는 user-scalable을 무시해서 제스처도 막는다
  '<style>html,body{touch-action:pan-x pan-y}*{touch-action:manipulation}</style>',
  '<script>(function(){var s=function(e){e.preventDefault()};["gesturestart","gesturechange","gestureend"].forEach(function(n){document.addEventListener(n,s,{passive:false})});document.addEventListener("touchmove",function(e){if(e.touches.length>1||(e.scale&&e.scale!==1))e.preventDefault()},{passive:false})})();</script>',
  // 새 버전 자동 적용: 앱을 열거나 다시 볼 때 새 빌드가 있으면 새 주소로 다시 열어 저장된 예전 페이지를 건너뛴다
  '<script>(function(){try{var u=new URL(location.href);if(u.searchParams.has("_v")){u.searchParams.delete("_v");history.replaceState(history.state,"",u.pathname+u.search+u.hash)}}catch(e){}var busy=false;function cur(){var s=document.querySelector(\'script[src*="/web/entry-"]\');return s&&s.getAttribute("src")}function check(){if(busy||document.visibilityState!=="visible")return;busy=true;fetch("/asset-app/?_c="+Date.now(),{cache:"no-store"}).then(function(r){return r.text()}).then(function(t){var m=t.match(/src="([^"]*\\/web\\/entry-[^"]+)"/);var c=cur();if(m&&c&&m[1]!==c){var v=new URL(location.href);v.searchParams.set("_v",Date.now());location.replace(v.toString())}}).catch(function(){}).then(function(){busy=false})}document.addEventListener("visibilitychange",check);window.addEventListener("focus",check);setTimeout(check,3000);setInterval(check,300000)})();</script>',
  // 배포 직후 예전 화면이 지워진 화면 파일(팁 등)을 불러오다 실패하면 새 버전으로 다시 연다 (까만 화면 방지)
  '<script>(function(){function again(){try{var k="__chunk_reload",n=Date.now(),l=+sessionStorage.getItem(k)||0;if(n-l<15000)return;sessionStorage.setItem(k,String(n))}catch(e){}var v=new URL(location.href);v.searchParams.set("_v",Date.now());location.replace(v.toString())}window.addEventListener("error",function(e){var t=e.target;if(t&&t.tagName==="SCRIPT"&&/\\/_expo\\/static\\/js\\//.test(t.src||""))again()},true);window.addEventListener("unhandledrejection",function(e){var m=String(e.reason&&(e.reason.message||e.reason)||"");if(/Loading (CSS )?chunk|Failed to fetch dynamically|Importing a module script failed|_expo\\/static\\/js/i.test(m))again()})})();</script>',
].join('');
const file = new URL('index.html', dist);
let html = readFileSync(file, 'utf8').replace(/<link rel="icon"[^>]*>/, '');
// 한국어 페이지로 표시해서 크롬이 '번역하시겠습니까?'를 띄우지 않게
html = html.replace(/<html[^>]*>/, '<html lang="ko" translate="no">');
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, shrink-to-fit=no" />');
html = html.replace('</head>', `${tags}</head>`);
writeFileSync(file, html);
console.log(`web icons added (v=${v})`);
