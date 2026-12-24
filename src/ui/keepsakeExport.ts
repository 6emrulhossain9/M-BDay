import { config, getDisplayName } from '@/config';
import { FORTUNES, STRINGS, type Lang } from '@/strings';

export interface KeepsakeOptions {
  lang: Lang;
  fortuneId: number | null;
  openedLanternCount: number;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  isZh: boolean,
): string[] {
  const tokens = isZh ? Array.from(text) : text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const tok of tokens) {
    const candidate = line ? (isZh ? `${line}${tok}` : `${line} ${tok}`) : tok;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = tok;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Renders a 1200x1680 commemorative Lantern Night birthday card completely
 * offline using bundled fonts and native Canvas 2D, then downloads it as PNG.
 */
export async function downloadKeepsakeCard({
  lang,
  fortuneId,
  openedLanternCount,
}: KeepsakeOptions): Promise<void> {
  if (typeof document === 'undefined') return;
  const W = 1200;
  const H = 1680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  try {
    if ('fonts' in document) {
      await Promise.all([
        document.fonts.load('400 108px "Ma Shan Zheng"', '生日快乐岁岁平安年年有今日福上签'),
        document.fonts.load('600 44px "Cormorant Garamond"', config.name),
        document.fonts.load('400 32px "Noto Serif SC"', '亲爱的生日快乐'),
      ]);
    }
  } catch {
    // Continue with available fonts
  }

  // 1. Moonlit midnight-teal sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#040b12');
  sky.addColorStop(0.38, '#0a1c27');
  sky.addColorStop(0.76, '#132d38');
  sky.addColorStop(1, '#06121b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 2. Fine deterministic starfield
  let seed = 20261229;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 110; i += 1) {
    const sx = 64 + rnd() * (W - 128);
    const sy = 64 + rnd() * 340;
    const sr = 0.8 + rnd() * 2.1;
    ctx.fillStyle = `rgba(244, 232, 206, ${0.25 + rnd() * 0.6})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Full moon + atmospheric halo
  const moonX = W * 0.78;
  const moonY = 205;
  const halo = ctx.createRadialGradient(moonX, moonY, 32, moonX, moonY, 260);
  halo.addColorStop(0, 'rgba(244, 224, 178, 0.34)');
  halo.addColorStop(0.45, 'rgba(130, 178, 174, 0.12)');
  halo.addColorStop(1, 'rgba(10, 28, 39, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 260, moonY - 260, 520, 520);

  const moonDisc = ctx.createRadialGradient(moonX - 18, moonY - 18, 10, moonX, moonY, 76);
  moonDisc.addColorStop(0, '#fff9e8');
  moonDisc.addColorStop(0.7, '#ebd8a6');
  moonDisc.addColorStop(1, '#c5b07e');
  ctx.beginPath();
  ctx.arc(moonX, moonY, 76, 0, Math.PI * 2);
  ctx.fillStyle = moonDisc;
  ctx.fill();

  // 4. Drifting miniature sky lanterns in top left/right
  const lanterns: Array<[number, number, number]> = [
    [168, 165, 1.15],
    [250, 240, 0.75],
    [136, 290, 0.65],
    [1015, 310, 0.8],
    [940, 128, 0.6],
  ];
  for (const [lx, ly, ls] of lanterns) {
    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 42 * ls);
    lg.addColorStop(0, 'rgba(255, 208, 124, 0.5)');
    lg.addColorStop(1, 'rgba(242, 138, 62, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 42 * ls, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d96c38';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 12 * ls, 16 * ls, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe5a3';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 4 * ls, 6 * ls, 7 * ls, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Distant misty mountains and moon bridge at bottom
  ctx.fillStyle = 'rgba(19, 44, 54, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, H - 180);
  ctx.quadraticCurveTo(260, H - 255, 520, H - 190);
  ctx.quadraticCurveTo(840, H - 265, W, H - 175);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // 6. Double antique-gold museum border
  ctx.strokeStyle = 'rgba(228, 184, 97, 0.7)';
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 46, W - 92, H - 92);
  ctx.strokeStyle = 'rgba(228, 184, 97, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 62, W - 124, H - 124);

  // 7. Calligraphy header
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f5db9e';
  ctx.font = '400 108px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.fillText('生日快乐', W / 2, 236);

  ctx.fillStyle = '#fbf5e8';
  ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`A Lantern Night for ${getDisplayName()}`, W / 2, 310);

  ctx.fillStyle = 'rgba(245, 219, 158, 0.82)';
  ctx.font = '400 26px "Cormorant Garamond", "Noto Serif SC", serif';
  const subText =
    lang === 'zh'
      ? `十二月二十九日 · 已点亮 ${openedLanternCount} 盏心愿灯`
      : `December 29 · ${openedLanternCount} Lantern Wishes Lit`;
  ctx.fillText(subText, W / 2, 358);

  // 8. Xuan-paper letter panel
  const cardX = 108;
  const cardY = 408;
  const cardW = W - 216;
  const cardH = 1136;

  ctx.save();
  ctx.shadowColor = 'rgba(2, 8, 15, 0.55)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 18;
  const paper = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  paper.addColorStop(0, '#fbf5e8');
  paper.addColorStop(0.65, '#f2e4c7');
  paper.addColorStop(1, '#e4cfa8');
  ctx.fillStyle = paper;
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.restore();

  ctx.strokeStyle = '#c99b49';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = 'rgba(168, 24, 43, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cardX + 20, cardY + 20, cardW - 40, cardH - 40);

  // 9. Letter text
  const copy = STRINGS[lang].finale;
  const isZh = lang === 'zh';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a8182b';
  ctx.font = '600 38px "Cormorant Garamond", "Noto Serif SC", serif';
  ctx.fillText(copy.letterGreeting, cardX + 74, cardY + 112);

  ctx.fillStyle = '#261914';
  ctx.font = isZh
    ? '400 30px "Noto Serif SC", serif'
    : '400 32px "Cormorant Garamond", Georgia, serif';
  const maxLineW = cardW - 148;
  let y = cardY + 178;

  for (const para of copy.letterParagraphs) {
    const lines = wrapTextLines(ctx, para, maxLineW, isZh);
    for (const ln of lines) {
      ctx.fillText(ln, cardX + 74, y);
      y += 48;
    }
    y += 22;
  }

  // 10. Drawn bamboo fortune highlight (if she drew a fortune)
  if (fortuneId !== null && FORTUNES[fortuneId]) {
    const f = FORTUNES[fortuneId];
    const boxY = Math.max(y + 8, cardY + 620);
    ctx.fillStyle = 'rgba(168, 24, 43, 0.06)';
    ctx.fillRect(cardX + 96, boxY, cardW - 192, 134);
    ctx.strokeStyle = 'rgba(168, 24, 43, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cardX + 96, boxY, cardW - 192, 134);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#a8182b';
    ctx.font = '400 46px "Ma Shan Zheng", "Noto Serif SC", serif';
    ctx.fillText(`上上签 · ${f.titleZh}`, W / 2, boxY + 66);

    ctx.fillStyle = '#5d4336';
    ctx.font = isZh
      ? '400 25px "Noto Serif SC", serif'
      : 'italic 27px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(isZh ? f.zh : f.en, W / 2, boxY + 112);
  }

  // 11. Divider, motto, crimson seal stamp, and signature
  const footerLineY = cardY + cardH - 252;
  ctx.strokeStyle = 'rgba(168, 24, 43, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX + 120, footerLineY);
  ctx.lineTo(cardX + cardW - 120, footerLineY);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8182b';
  ctx.font = '400 50px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.fillText(copy.mottoZh, W / 2, footerLineY + 68);

  ctx.fillStyle = '#5d4336';
  ctx.font = 'italic 28px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(copy.mottoEn, W / 2, footerLineY + 114);

  // Cinnabar seal stamp on the left, signature on the right
  const sealX = cardX + 78;
  const sealY = cardY + cardH - 110;
  ctx.strokeStyle = '#a8182b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(sealX, sealY, 54, 54);
  ctx.fillStyle = 'rgba(168, 24, 43, 0.08)';
  ctx.fillRect(sealX, sealY, 54, 54);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a8182b';
  ctx.font = '400 36px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.fillText('福', sealX + 27, sealY + 29);

  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#261914';
  ctx.font = '600 35px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`— ${config.fromName}`, cardX + cardW - 76, cardY + cardH - 72);

  // 12. Trigger download
  const link = document.createElement('a');
  link.download = 'lantern-night-keepsake.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
