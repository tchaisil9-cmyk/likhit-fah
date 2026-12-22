import type { AncestorRecord, ThemeMode } from '../types/game';
import { formatCurrency } from './currency';

export interface ShareCardOptions {
  record: AncestorRecord;
  theme?: ThemeMode;
  portraitSvgElement?: SVGSVGElement | null;
  portraitSvgString?: string;
}

function loadSvgAsImage(svgMarkup: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    try {
      const normalized = svgMarkup.includes('xmlns=')
        ? svgMarkup
        : svgMarkup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      const blob = new Blob([normalized], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

function wrapThaiText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const tokens = text.split(/(\s+)/);
  const lines: string[] = [];
  let line = '';
  for (const token of tokens) {
    const test = line + token;
    if (ctx.measureText(test).width > maxWidth && line.trim().length > 0) {
      lines.push(line.trim());
      line = token.trimStart();
      if (lines.length === maxLines - 1) break;
    } else {
      line = test;
    }
  }
  const restStart = lines.join(' ').length;
  const remaining = text.slice(restStart).trim();
  if (lines.length < maxLines && (line.trim() || remaining)) {
    let finalLine = line.trim() || remaining;
    if (ctx.measureText(finalLine).width > maxWidth) {
      while (finalLine.length > 4 && ctx.measureText(`${finalLine}…`).width > maxWidth) {
        finalLine = finalLine.slice(0, -1);
      }
      finalLine = `${finalLine}…`;
    }
    lines.push(finalLine);
  }
  return lines;
}

function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + dx * 38, y);
  ctx.lineTo(x, y);
  ctx.lineTo(x, y + dy * 38);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + dx * 12, y + dy * 12);
  ctx.lineTo(x + dx * 28, y + dy * 12);
  ctx.moveTo(x + dx * 12, y + dy * 12);
  ctx.lineTo(x + dx * 12, y + dy * 28);
  ctx.stroke();
  ctx.restore();
}

export async function renderEpitaphShareCard(
  options: ShareCardOptions,
): Promise<string> {
  const { record, theme = 'xuan', portraitSvgElement, portraitSvgString } = options;
  const width = 900;
  const height = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');

  const isInk = theme === 'ink';
  const bgTop = isInk ? '#191614' : '#f7f0e2';
  const bgBot = isInk ? '#0f0d0c' : '#e6d8be';
  const ink = isInk ? '#f1e7d3' : '#231c16';
  const muted = isInk ? '#b6a68d' : '#6c5a46';
  const gold = isInk ? '#d9b15f' : '#9c7328';
  const cinnabar = isInk ? '#cf4338' : '#a82820';
  const panelBg = isInk ? 'rgba(38, 32, 27, 0.86)' : 'rgba(255, 250, 239, 0.8)';
  const border = isInk ? '#574635' : '#baa383';

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle Xuan paper fiber speckles
  ctx.save();
  ctx.globalAlpha = isInk ? 0.05 : 0.06;
  ctx.fillStyle = isInk ? '#e8d7b9' : '#6b5336';
  for (let i = 0; i < 650; i += 1) {
    const px = ((i * 197) % width);
    const py = ((i * 353) % height);
    ctx.fillRect(px, py, (i % 3) + 1, 1);
  }
  ctx.restore();

  // Outer frames
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, width - 64, height - 64);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(46, 46, width - 92, height - 92);

  drawCornerFlourish(ctx, 56, 56, 1, 1, gold);
  drawCornerFlourish(ctx, width - 56, 56, -1, 1, gold);
  drawCornerFlourish(ctx, 56, height - 56, 1, -1, gold);
  drawCornerFlourish(ctx, width - 56, height - 56, -1, -1, gold);

  // Top Header
  ctx.fillStyle = cinnabar;
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px serif';
  ctx.fillText('ลิขิตฟ้า · ป้ายจารึกชะตา', width / 2, 118);

  ctx.fillStyle = muted;
  ctx.font = '24px sans-serif';
  ctx.fillText(
    `รุ่นที่ ${record.generation} แห่งตระกูล${record.familyName} · ${record.eraSummary}`,
    width / 2,
    158,
  );

  // Portrait frame
  const pSize = 270;
  const pX = width / 2 - pSize / 2;
  const pY = 192;
  ctx.save();
  ctx.fillStyle = panelBg;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.fillRect(pX - 10, pY - 10, pSize + 20, pSize + 20);
  ctx.strokeRect(pX - 10, pY - 10, pSize + 20, pSize + 20);

  let svgMarkup = portraitSvgString ?? '';
  if (!svgMarkup && portraitSvgElement) {
    svgMarkup = new XMLSerializer().serializeToString(portraitSvgElement);
  }
  if (svgMarkup) {
    const img = await loadSvgAsImage(svgMarkup);
    if (img) {
      ctx.drawImage(img, pX, pY, pSize, pSize);
    }
  } else {
    ctx.fillStyle = muted;
    ctx.font = 'bold 88px serif';
    ctx.fillText(record.familyName.slice(0, 1) || '命', width / 2, pY + 165);
  }
  ctx.restore();

  // Name & Lifespan
  ctx.fillStyle = ink;
  ctx.font = 'bold 50px sans-serif';
  ctx.fillText(record.fullName, width / 2, 535);

  ctx.fillStyle = muted;
  ctx.font = '26px sans-serif';
  ctx.fillText(
    `ชาตะปีที่ ${record.birthYear} — มรณะปีที่ ${record.deathYear} (สิริอายุ ${record.ageAtDeath} ปี)`,
    width / 2,
    580,
  );

  // Epitaph Plaque + Red Seal Stamp
  ctx.fillStyle = panelBg;
  ctx.strokeStyle = cinnabar;
  ctx.lineWidth = 2.5;
  ctx.fillRect(88, 616, width - 176, 130);
  ctx.strokeRect(88, 616, width - 176, 130);

  // Red seal badge
  ctx.save();
  ctx.translate(154, 681);
  ctx.rotate(-0.08);
  ctx.fillStyle = cinnabar;
  ctx.fillRect(-44, -44, 88, 88);
  ctx.strokeStyle = '#f8e9d6';
  ctx.lineWidth = 2;
  ctx.strokeRect(-37, -37, 74, 74);
  ctx.fillStyle = '#fff5ea';
  ctx.font = 'bold 34px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((record.epitaphHanzi || '天命').slice(0, 2), 0, 2);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = muted;
  ctx.font = '22px sans-serif';
  ctx.fillText('ฉายาจารึกชะตา', 226, 658);

  ctx.fillStyle = cinnabar;
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(record.epitaphTitle, 226, 706);

  // Score highlight
  ctx.textAlign = 'center';
  ctx.fillStyle = gold;
  ctx.font = 'bold 54px serif';
  ctx.fillText(`${record.score.toLocaleString('en-US')} แต้มลิขิตฟ้า`, width / 2, 820);

  // Key stats grid
  const stats = [
    { label: 'ตำแหน่งสูงสุด', value: record.officeTitle || record.originTitle },
    { label: 'ทรัพย์สมบัติสุดท้าย', value: formatCurrency(record.finalWealth, { compact: true }) },
    { label: 'คุณธรรม / กรรม', value: record.karmaLabel },
    { label: 'สาเหตุการสิ้นอายุขัย', value: record.causeOfDeath },
  ];

  stats.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = 88 + col * 372;
    const sy = 856 + row * 102;
    ctx.fillStyle = panelBg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.fillRect(sx, sy, 352, 86);
    ctx.strokeRect(sx, sy, 352, 86);
    ctx.textAlign = 'left';
    ctx.fillStyle = muted;
    ctx.font = '20px sans-serif';
    ctx.fillText(item.label, sx + 18, sy + 30);
    ctx.fillStyle = ink;
    ctx.font = 'bold 23px sans-serif';
    const [valLine] = wrapThaiText(ctx, item.value, 316, 1);
    ctx.fillText(valLine || item.value, sx + 18, sy + 64);
  });

  // Greatest achievement / highlights
  ctx.textAlign = 'center';
  ctx.fillStyle = gold;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`“${record.highestAchievement}”`, width / 2, 1106);

  if (record.highlights.length > 0) {
    ctx.fillStyle = muted;
    ctx.font = '21px sans-serif';
    const summaryLine = record.highlights.slice(0, 2).join(' · ');
    const lines = wrapThaiText(ctx, summaryLine, width - 190, 2);
    lines.forEach((ln, i) => {
      ctx.fillText(ln, width / 2, 1146 + i * 30);
    });
  }

  // Footer
  ctx.fillStyle = muted;
  ctx.font = '20px serif';
  ctx.fillText('ลิขิตฟ้า · ชะตาเหนือแผ่นดิน', width / 2, height - 66);

  return canvas.toDataURL('image/png');
}

export async function downloadEpitaphPng(options: ShareCardOptions): Promise<string> {
  const dataUrl = await renderEpitaphShareCard(options);
  if (typeof document !== 'undefined') {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `tianming-gen${options.record.generation}-${options.record.familyName}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
  return dataUrl;
}
