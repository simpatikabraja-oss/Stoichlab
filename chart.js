export function drawChart(canvas, points, xLabel, yLabel) {
  if (!canvas || !points?.length) return;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(280, rect.width);
  const height = Math.max(180, rect.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const pad = { l: 58, r: 16, t: 18, b: 38 };
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  let minX = Math.min(...points.map(p => p.x));
  let maxX = Math.max(...points.map(p => p.x));
  let minY = Math.min(...points.map(p => p.y));
  let maxY = Math.max(...points.map(p => p.y));
  if (minX === maxX) maxX += 1;
  if (minY === maxY) maxY += 1;
  maxY += (maxY - minY) * 0.08;
  minY = Math.max(0, minY - (maxY - minY) * 0.06);

  const x = value => pad.l + (value - minX) / (maxX - minX) * plotW;
  const y = value => pad.t + plotH - (value - minY) / (maxY - minY) * plotH;
  ctx.font = '10px "IBM Plex Mono"';
  ctx.fillStyle = "#82958d";
  ctx.strokeStyle = "rgba(180,220,205,.10)";
  ctx.lineWidth = 1;

  for (let i = 0; i <= 4; i++) {
    const yy = pad.t + plotH * i / 4;
    const value = maxY - (maxY - minY) * i / 4;
    ctx.beginPath();
    ctx.moveTo(pad.l, yy);
    ctx.lineTo(width - pad.r, yy);
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(value.toLocaleString("id-ID", { maximumFractionDigits: 3 }), pad.l - 8, yy);
  }

  ctx.beginPath();
  points.forEach((point, i) => i ? ctx.lineTo(x(point.x), y(point.y)) : ctx.moveTo(x(point.x), y(point.y)));
  ctx.strokeStyle = "#64c9c4";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = "#82958d";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText(xLabel, pad.l + plotW / 2, height - 2);
  ctx.save();
  ctx.translate(11, pad.t + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = "top";
  ctx.fillText(yLabel, 0, 0);
  ctx.restore();
}
