// 앱 아이콘 원본: 오르락내리락하다 위로 솟구치는 차트 화살표. Playwright로 svg(art(..))를 PNG로 렌더링
// 앱 아이콘 B: 오르락내리락하다 위로 솟구치는 차트 화살표 (1024 기준)
const BG = '#0f1b3d';
const pts = [[200, 700], [330, 575], [430, 655], [545, 500], [645, 590], [812, 262]];
function art(scale = 1, mono = false) {
  const s = ([x, y]) => [512 + (x - 512) * scale, 512 + (y - 512) * scale];
  const P = pts.map(s);
  const [ex, ey] = P[P.length - 1], [px, py] = P[P.length - 2];
  const ang = Math.atan2(ey - py, ex - px), L = 150 * scale, W = 125 * scale;
  // 화살촉: 끝점에서 뒤로 L, 좌우로 W/2
  const bx = ex - Math.cos(ang) * L, by = ey - Math.sin(ang) * L;
  const nx = -Math.sin(ang) * W / 2, ny = Math.cos(ang) * W / 2;
  const tip = [ex + Math.cos(ang) * 30 * scale, ey + Math.sin(ang) * 30 * scale];
  const head = `M${tip[0]},${tip[1]} L${bx + nx},${by + ny} L${bx - nx},${by - ny} Z`;
  // 선은 화살촉 밑동까지만
  const line = [...P.slice(0, -1), [bx + Math.cos(ang) * 20 * scale, by + Math.sin(ang) * 20 * scale]].map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
  const base = 512 + (800 - 512) * scale;
  const area = `${P.slice(0, -1).map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')} L${bx},${by} L${bx},${base} L${P[0][0]},${base} Z`;
  const c = mono ? '#000' : 'url(#g)';
  // 차트 눈금선: 가로선 4개 + 바닥 축 (단색 아이콘에는 넣지 않음)
  const gx0 = 512 + (170 - 512) * scale, gx1 = 512 + (860 - 512) * scale;
  const grid = mono ? '' : [300, 420, 540, 660].map((y) => { const yy = 512 + (y - 512) * scale; return `<line x1="${gx0}" x2="${gx1}" y1="${yy}" y2="${yy}" stroke="#ffffff" stroke-opacity=".10" stroke-width="${6 * scale}" stroke-dasharray="${18 * scale} ${16 * scale}"/>`; }).join('')
    + `<line x1="${gx0}" x2="${gx1}" y1="${base}" y2="${base}" stroke="#ffffff" stroke-opacity=".28" stroke-width="${8 * scale}" stroke-linecap="round"/>`
    + `<line x1="${gx0}" x2="${gx0}" y1="${512 + (240 - 512) * scale}" y2="${base}" stroke="#ffffff" stroke-opacity=".28" stroke-width="${8 * scale}" stroke-linecap="round"/>`;
  return `${mono ? '' : `<defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f87171"/><stop offset="1" stop-color="#ef4444"/></linearGradient>
  <linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ef4444" stop-opacity=".28"/><stop offset="1" stop-color="#f87171" stop-opacity="0"/></linearGradient></defs>
  ${grid}<path d="${area}" fill="url(#a)"/>`}
  <path d="${line}" fill="none" stroke="${c}" stroke-width="${64 * scale}" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${head}" fill="${mono ? '#000' : '#ef4444'}" stroke="${mono ? '#000' : '#ef4444'}" stroke-width="${18 * scale}" stroke-linejoin="round"/>`;
}
const svg = (inner, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ''}${inner}</svg>`;
module.exports = { art, svg, BG };
