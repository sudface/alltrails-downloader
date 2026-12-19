'use strict';

function drawOverview(canvas, geojson) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const features = geojson.type === 'FeatureCollection' ? geojson.features : [geojson];
  const lines = features.flatMap(({ geometry }) =>
    geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates);
  const [originLon, originLat] = lines[0][0];
  const wrap = degrees => ((degrees + 540) % 360) - 180;
  const longitudeScale = Math.max(0.000001, Math.cos(originLat * Math.PI / 180));
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  const projected = lines.map(line => line.map(([lon, lat]) => {
    const x = wrap(lon - originLon) * longitudeScale;
    const y = originLat - lat;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
    return [x, y];
  }));
  const { width, height } = canvas;
  const scale = Math.min((width - 56) / Math.max(right - left, 0.00001),
                         (height - 86) / Math.max(bottom - top, 0.00001));
  const px = x => width / 2 + (x - (left + right) / 2) * scale;
  const py = y => (height - 20) / 2 + (y - (top + bottom) / 2) * scale;
  ctx.strokeStyle = '#d9e4de';
  ctx.beginPath();
  for (let x = 0; x < width; x += 48) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
  for (let y = 0; y < height; y += 48) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
  ctx.stroke();
  ctx.beginPath();
  for (const line of projected) {
    ctx.moveTo(px(line[0][0]), py(line[0][1]));
    for (const [x, y] of line) ctx.lineTo(px(x), py(y));
  }
  ctx.strokeStyle = '#195843';
  ctx.lineWidth = 5;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px(0), py(0), 6, 0, 2 * Math.PI);
  ctx.fillStyle = '#195843';
  ctx.fill();
  ctx.font = '19px system-ui';
  ctx.fillText('↑ N', 12, 24);
  ctx.fillText(originLat.toFixed(3) + '°, ' + originLon.toFixed(3) + '°', 12, height - 10);
}
