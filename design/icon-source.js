// 앱 아이콘 원본(SVG 생성). A안 "자산 구성 도넛"을 쓴다. 다시 만들 때: Playwright로 svg(..)를 PNG로 렌더링
// 시안 SVG (1024 기준). bg=true면 배경 포함, fgOnly=true면 안드로이드 전경(투명 배경, 안전영역 안)
const ring = (cx, cy, r, w, segs, gap) => {
  const C = 2 * Math.PI * r; let off = 0;
  return segs.map(([p, c]) => { const len = C * p; const s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="butt" stroke-dasharray="${len - gap} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"/>`; off += len; return s; }).join('');
};
const A = (scale = 1, mono) => { // 도넛: 자산 구성 그래프
  const r = 250 * scale, w = 150 * scale;
  const segs = mono ? [[0.62, '#000'], [0.24, '#000'], [0.14, '#000']] : [[0.62, '#3b82f6'], [0.24, '#f43f5e'], [0.14, '#22c55e']];
  return ring(512, 512, r, w, segs, 34 * scale);
};
const B = (scale = 1, mono) => { // 막대 성장 + 원화
  const c = mono ? ['#000', '#000', '#000'] : ['#93c5fd', '#60a5fa', '#ffffff'];
  const x = [300, 452, 604].map(v => 512 + (v - 512) * scale), wd = 120 * scale, base = 512 + 250 * scale;
  const h = [180, 300, 440].map(v => v * scale);
  return x.map((xx, i) => `<rect x="${xx - wd / 2 + 60 * scale}" y="${base - h[i]}" width="${wd}" height="${h[i]}" rx="${28 * scale}" fill="${c[i]}"/>`).join('');
};
const Cc = (scale = 1, mono) => { // 지갑
  const s = v => 512 + (v - 512) * scale;
  const body = mono ? '#000' : '#ffffff', flap = mono ? '#000' : '#fde68a';
  return `<rect x="${s(232)}" y="${s(330)}" width="${560 * scale}" height="${400 * scale}" rx="${70 * scale}" fill="${body}"/>
  <rect x="${s(560)}" y="${s(452)}" width="${232 * scale}" height="${156 * scale}" rx="${50 * scale}" fill="${flap}"/>
  <circle cx="${s(640)}" cy="${s(530)}" r="${30 * scale}" fill="${mono ? '#fff' : '#1e3a8a'}"/>`;
};
const BG = { A: '#0f1b3d', B: '#1d4ed8', C: '#1e3a8a' };
const svg = (k, inner, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ''}${inner}</svg>`;
module.exports = { A, B, C: Cc, BG, svg };
