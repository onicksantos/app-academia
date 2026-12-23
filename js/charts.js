// Gráfico de linha em SVG, sem dependências (funciona offline).
// points: [{ t: timestamp ms, y: number, label?: string }]; target: linha tracejada da meta

function niceStep(range, ticks) {
  const raw = range / Math.max(1, ticks);
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const norm = raw / mag;
  const step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return step * mag;
}

const fmtNum = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));
const fmtDate = (t) => {
  const d = new Date(t);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export function lineChart(points, { color = '#ff7a1a', unit = '', height = 220, highlightMax = true, target = null } = {}) {
  const pts = points.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.y));
  if (!pts.length) return '<div class="chart-empty">Sem dados ainda</div>';

  const W = 360;
  const H = height;
  const pad = { l: 34, r: 12, t: 14, b: 24 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;

  const shown = [...pts.map((p) => p.y), ...(target ? [target] : [])];
  let minY = Math.min(...shown);
  let maxY = Math.max(...shown);
  if (minY === maxY) {
    minY -= Math.max(1, Math.abs(minY) * 0.05);
    maxY += Math.max(1, Math.abs(maxY) * 0.05);
  }
  const step = niceStep(maxY - minY, 4);
  minY = Math.floor(minY / step) * step;
  maxY = Math.ceil(maxY / step) * step;

  const minT = pts[0].t;
  const maxT = pts[pts.length - 1].t;
  const spanT = maxT - minT;
  const x = (t) => pad.l + (spanT ? ((t - minT) / spanT) * iw : iw / 2);
  const y = (v) => pad.t + ih - ((v - minY) / (maxY - minY)) * ih;

  let grid = '';
  for (let v = minY; v <= maxY + step / 2; v += step) {
    grid += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/>`;
    grid += `<text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end" class="axis">${fmtNum(v)}</text>`;
  }

  const labelIdx = pts.length <= 5 ? pts.map((_, i) => i) : [0, Math.floor((pts.length - 1) / 2), pts.length - 1];
  let xl = '';
  for (const i of labelIdx) {
    const anchor = i === 0 && pts.length > 1 ? 'start' : i === pts.length - 1 && pts.length > 1 ? 'end' : 'middle';
    xl += `<text x="${x(pts[i].t)}" y="${H - 6}" text-anchor="${anchor}" class="axis">${fmtDate(pts[i].t)}</text>`;
  }

  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  const area = `${path} L${x(maxT).toFixed(1)},${pad.t + ih} L${x(minT).toFixed(1)},${pad.t + ih} Z`;
  const maxVal = Math.max(...pts.map((p) => p.y));
  const gid = `g${Math.random().toString(36).slice(2, 8)}`;

  const dots = pts
    .map((p) => {
      const isMax = highlightMax && p.y === maxVal;
      return `<circle cx="${x(p.t)}" cy="${y(p.y)}" r="${isMax ? 5 : 3.5}" fill="${isMax ? '#ffd43b' : color}" class="pt"><title>${fmtDate(p.t)}: ${fmtNum(p.y)} ${unit}</title></circle>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" preserveAspectRatio="xMidYMid meet">
    <defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="${color}" stop-opacity="0.35"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/>
    </linearGradient></defs>
    ${grid}${xl}
    <path d="${area}" fill="url(#${gid})"/>
    <path d="${path}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${target ? `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(target)}" y2="${y(target)}" class="target"/>` : ''}
    ${dots}
  </svg>`;
}
