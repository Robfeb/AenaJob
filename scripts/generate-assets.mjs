import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'assets');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function hexToRgba(hex, alpha = 255) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b, alpha];
}

class PixelCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.png = new PNG({ width, height });
    this.png.data.fill(0);
  }

  setPixel(x, y, rgba) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
    const idx = (iy * this.width + ix) * 4;
    if (rgba[3] === 0) return;
    if (rgba[3] === 255) {
      this.png.data[idx] = rgba[0];
      this.png.data[idx + 1] = rgba[1];
      this.png.data[idx + 2] = rgba[2];
      this.png.data[idx + 3] = 255;
    } else {
      const a = rgba[3] / 255;
      const inv = 1 - a;
      this.png.data[idx] = Math.round(rgba[0] * a + this.png.data[idx] * inv);
      this.png.data[idx + 1] = Math.round(rgba[1] * a + this.png.data[idx + 1] * inv);
      this.png.data[idx + 2] = Math.round(rgba[2] * a + this.png.data[idx + 2] * inv);
      this.png.data[idx + 3] = Math.min(255, Math.round(this.png.data[idx + 3] + rgba[3] * (1 - this.png.data[idx + 3] / 255)));
    }
  }

  getPixel(x, y) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return [0, 0, 0, 0];
    const idx = (iy * this.width + ix) * 4;
    return [
      this.png.data[idx],
      this.png.data[idx + 1],
      this.png.data[idx + 2],
      this.png.data[idx + 3],
    ];
  }

  fillRect(x, y, w, h, rgba) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.setPixel(x + dx, y + dy, rgba);
      }
    }
  }

  drawLine(x0, y0, x1, y1, rgba) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      this.setPixel(ix0, iy0, rgba);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  fillCircle(cx, cy, r, rgba) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r) {
          this.setPixel(cx + dx, cy + dy, rgba);
        }
      }
    }
  }

  fillIsoDiamond(cx, topY, halfW, halfH, colorFn) {
    for (let dy = 0; dy < halfH * 2; dy++) {
      const normY = dy < halfH ? dy / halfH : (halfH * 2 - 1 - dy) / halfH;
      const span = Math.floor(normY * halfW);
      for (let dx = -span; dx <= span; dx++) {
        this.setPixel(cx + dx, topY + dy, colorFn(dx, dy, span));
      }
    }
  }

  // Draws an isometric box centered horizontally at cx, bottom tip at baseY
  drawIsoBox(cx, baseY, halfW, halfH, heightPx, colors) {
    const topY = baseY - heightPx - halfH * 2;
    const midY = topY + halfH;
    const bottomDiamondY = topY + halfH * 2;

    // Top face
    this.fillIsoDiamond(cx, topY, halfW, halfH, (dx, dy, span) => {
      if (Math.abs(dx) >= span - 1 || dy === 0 || dy === halfH * 2 - 1) return colors.outline;
      if (dy < halfH && dx < 0) return colors.topLight ?? colors.top;
      return colors.top;
    });

    // Left vertical face
    for (let dx = -halfW; dx <= 0; dx++) {
      const yStart = Math.round(midY + ((dx + halfW) / halfW) * halfH);
      for (let h = 0; h < heightPx; h++) {
        const isEdge = dx === -halfW || dx === 0 || h === heightPx - 1;
        this.setPixel(cx + dx, yStart + h, isEdge ? colors.outline : colors.left);
      }
    }

    // Right vertical face
    for (let dx = 0; dx <= halfW; dx++) {
      const yStart = Math.round(bottomDiamondY - (dx / halfW) * halfH);
      for (let h = 0; h < heightPx; h++) {
        const isEdge = dx === halfW || dx === 0 || h === heightPx - 1;
        this.setPixel(cx + dx, yStart + h, isEdge ? colors.outline : colors.right);
      }
    }
  }

  blitFrom(src, sx, sy, sw, sh, dx, dy) {
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const p = src.getPixel(sx + x, sy + y);
        if (p[3] > 0) this.setPixel(dx + x, dy + y, p);
      }
    }
  }

  blitScaled(src, sx, sy, sw, sh, dx, dy, scale) {
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const p = src.getPixel(sx + x, sy + y);
        if (p[3] > 0) {
          this.fillRect(dx + x * scale, dy + y * scale, scale, scale, p);
        }
      }
    }
  }

  blitPngScaled(pngObj, sx, sy, sw, sh, dx, dy, scale) {
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const idx = ((sy + y) * pngObj.width + (sx + x)) * 4;
        const a = pngObj.data[idx + 3];
        if (a > 0) {
          const p = [pngObj.data[idx], pngObj.data[idx + 1], pngObj.data[idx + 2], a];
          this.fillRect(dx + x * scale, dy + y * scale, scale, scale, p);
        }
      }
    }
  }

  addOutline(rx, ry, rw, rh, outlineRgba) {
    const toOutline = [];
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) {
        const p = this.getPixel(x, y);
        if (p[3] === 0) {
          const n =
            this.getPixel(x - 1, y)[3] > 0 ||
            this.getPixel(x + 1, y)[3] > 0 ||
            this.getPixel(x, y - 1)[3] > 0 ||
            this.getPixel(x, y + 1)[3] > 0;
          if (n) toOutline.push([x, y]);
        }
      }
    }
    for (const [x, y] of toOutline) {
      this.setPixel(x, y, outlineRgba);
    }
  }

  save(filePath) {
    ensureDir(path.dirname(filePath));
    const buf = PNG.sync.write(this.png);
    fs.writeFileSync(filePath, buf);
  }
}

const PAL = {
  outline: hexToRgba('#1b2230'),
  black: hexToRgba('#10141f'),
  white: hexToRgba('#f6f8fc'),
  cream: hexToRgba('#e8edf2'),
  creamDark: hexToRgba('#cfd8e3'),
  terrazzoA: hexToRgba('#dfe6ee'),
  terrazzoB: hexToRgba('#d1dbe6'),
  terrazzoSpeck: hexToRgba('#aebccb'),
  slabLeft: hexToRgba('#94a6bc'),
  slabRight: hexToRgba('#6d8099'),
  aenaBlue: hexToRgba('#005596'),
  aenaBlueLight: hexToRgba('#1e78be'),
  aenaBlueDark: hexToRgba('#003a68'),
  aenaGreen: hexToRgba('#54b948'),
  aenaGreenLight: hexToRgba('#7ad46e'),
  aenaGreenDark: hexToRgba('#388530'),
  slate: hexToRgba('#45556c'),
  slateLight: hexToRgba('#5b6d87'),
  slateDark: hexToRgba('#2e3a4d'),
  amber: hexToRgba('#f5b82e'),
  amberDark: hexToRgba('#c98614'),
  red: hexToRgba('#e64545'),
  redDark: hexToRgba('#a82828'),
  cyanGlow: hexToRgba('#7ae7ff'),
  metalLight: hexToRgba('#cdd7e2'),
  metal: hexToRgba('#96a5b8'),
  metalDark: hexToRgba('#5d6c80'),
  wood: hexToRgba('#b87d4b'),
  woodDark: hexToRgba('#80512c'),
  plantLight: hexToRgba('#60cc52'),
  plant: hexToRgba('#3d9e38'),
  plantDark: hexToRgba('#256924'),
  skin: hexToRgba('#f2c29b'),
  skinShadow: hexToRgba('#d49a70'),
  hairDark: hexToRgba('#2c221e'),
  hairMid: hexToRgba('#42332c'),
  oscarShirt: hexToRgba('#2673cc'),
  oscarShirtLight: hexToRgba('#4992e8'),
  oscarShirtDark: hexToRgba('#184d8c'),
  pants: hexToRgba('#2c3647'),
  pantsDark: hexToRgba('#1d2430'),
  hiVis: hexToRgba('#d8f235'),
  hiVisDark: hexToRgba('#a3bd1c'),
  touristCoral: hexToRgba('#f06449'),
  touristCoralDark: hexToRgba('#ba422b'),
  touristYellow: hexToRgba('#f7cb45'),
  touristYellowDark: hexToRgba('#c4981d'),
  touristTeal: hexToRgba('#2eb8ac'),
  touristTealDark: hexToRgba('#1e8279'),
  shadow: hexToRgba('#0e1624', 90),
};

// 1. FLOOR TILES (64 x 40 per frame, 6 frames across = 384 x 40)
function generateFloorTiles() {
  const frameW = 64;
  const frameH = 40;
  const count = 6;
  const canvas = new PixelCanvas(frameW * count, frameH);

  const variants = [
    // 0: Terrazzo terminal floor
    {
      top: (dx, dy, span) => {
        if (Math.abs(dx) >= span - 1 || dy === 0 || dy === 31) return PAL.creamDark;
        const hash = Math.abs((dx * 7 + dy * 13) % 19);
        if (hash === 0) return PAL.terrazzoSpeck;
        return (dx + dy) % 2 === 0 ? PAL.terrazzoA : PAL.terrazzoB;
      },
      left: PAL.slabLeft,
      right: PAL.slabRight,
    },
    // 1: Aena Blue corridor accent
    {
      top: (dx, dy, span) => {
        if (Math.abs(dx) >= span - 1 || dy === 0 || dy === 31) return PAL.aenaBlueDark;
        return dy < 16 && dx < 0 ? PAL.aenaBlueLight : PAL.aenaBlue;
      },
      left: PAL.aenaBlue,
      right: PAL.aenaBlueDark,
    },
    // 2: Safe / Coffee / Checkpoint green-tinted tile
    {
      top: (dx, dy, span) => {
        if (Math.abs(dx) >= span - 1 || dy === 0 || dy === 31) return PAL.aenaGreenDark;
        if (Math.abs(dx) < 10 && dy > 10 && dy < 22) return PAL.aenaGreenLight;
        return PAL.aenaGreen;
      },
      left: PAL.aenaGreen,
      right: PAL.aenaGreenDark,
    },
    // 3: Queue carpet / Dark slate
    {
      top: (dx, dy, span) => {
        if (Math.abs(dx) >= span - 1 || dy === 0 || dy === 31) return PAL.slateDark;
        return (dx + dy) % 3 === 0 ? PAL.slateLight : PAL.slate;
      },
      left: PAL.slate,
      right: PAL.slateDark,
    },
    // 4: Exit Elevator landing (amber & green stripe)
    {
      top: (dx, dy, span) => {
        if (Math.abs(dx) >= span - 1 || dy === 0 || dy === 31) return PAL.amberDark;
        if (Math.abs(dx) >= span - 4 || dy <= 2 || dy >= 29) return PAL.amber;
        return (dx + dy) % 4 < 2 ? PAL.aenaGreenLight : PAL.aenaGreen;
      },
      left: PAL.amber,
      right: PAL.amberDark,
    },
    // 5: Reflective polished tile
    {
      top: (dx, dy, span) => {
        if (Math.abs(dx) >= span - 1 || dy === 0 || dy === 31) return PAL.creamDark;
        if (dx + dy > -6 && dx + dy < 2) return PAL.white;
        return PAL.cream;
      },
      left: PAL.slabLeft,
      right: PAL.slabRight,
    },
  ];

  variants.forEach((v, i) => {
    const ox = i * frameW;
    const cx = ox + 32;
    canvas.fillIsoDiamond(cx, 0, 31, 16, v.top);
    // 6px slab front left & right
    for (let dx = -31; dx <= 0; dx++) {
      const yEdge = Math.round(16 + ((dx + 31) / 31) * 15);
      for (let h = 1; h <= 6; h++) {
        canvas.setPixel(cx + dx, yEdge + h, h === 6 ? PAL.outline : v.left);
      }
    }
    for (let dx = 0; dx <= 31; dx++) {
      const yEdge = Math.round(31 - (dx / 31) * 15);
      for (let h = 1; h <= 6; h++) {
        canvas.setPixel(cx + dx, yEdge + h, h === 6 ? PAL.outline : v.right);
      }
    }
  });

  canvas.save(path.join(OUT_DIR, 'tiles', 'airport-tiles.png'));
}

// 2. WALL TILES (64 x 96 per frame, 6 frames = 384 x 96)
function generateWallTiles() {
  const frameW = 64;
  const frameH = 96;
  const count = 6;
  const canvas = new PixelCanvas(frameW * count, frameH);

  const drawWallPanel = (ox, side, style) => {
    const wallH = 62;
    for (let x = 0; x <= 31; x++) {
      const px = side === 'left' ? ox + x : ox + 32 + x;
      const baseBottomY =
        side === 'left'
          ? Math.round(92 - (x / 31) * 16)
          : Math.round(76 + (x / 31) * 16);

      for (let h = 0; h < wallH; h++) {
        const py = baseBottomY - h;
        let col = side === 'left' ? PAL.cream : PAL.creamDark;
        if (h === 0 || h === wallH - 1 || x === 0 || x === 31) col = PAL.outline;
        else if (h >= 24 && h <= 29) col = PAL.aenaBlue; // Aena horizontal blue band
        else if (h >= 21 && h <= 23) col = PAL.aenaGreen; // Aena green accent stripe
        else if (h <= 4) col = PAL.slate; // Baseboard

        // Window variant
        if (style === 'window' && x >= 6 && x <= 25 && h >= 33 && h <= 53) {
          if (x === 6 || x === 25 || h === 33 || h === 53) col = PAL.slateDark;
          else if (h > 41) col = x + h > 64 ? hexToRgba('#8cd0ff') : hexToRgba('#a8dcff');
          else col = hexToRgba('#7fa5bf'); // tarmac horizon
          // tiny plane tail silhouette in window
          if (x >= 16 && x <= 21 && h >= 42 && h <= 46) col = PAL.aenaBlueDark;
        }

        // Signage variant
        if (style === 'sign' && x >= 5 && x <= 26 && h >= 36 && h <= 48) {
          if (x === 5 || x === 26 || h === 36 || h === 48) col = PAL.outline;
          else if (x >= 7 && x <= 12 && h >= 39 && h <= 45) col = PAL.aenaGreenLight;
          else col = PAL.aenaBlueDark;
          // pixel text dashes
          if (h === 43 && x >= 15 && x <= 23 && x % 2 === 1) col = PAL.white;
          if (h === 40 && x >= 15 && x <= 21 && x % 2 === 0) col = PAL.amber;
        }

        // Elevator door variant
        if (style === 'elevator' && x >= 6 && x <= 25 && h >= 2 && h <= 46) {
          if (x === 6 || x === 25 || h === 46) col = PAL.slateDark;
          else if (x === 15 || x === 16) col = PAL.outline;
          else col = (x + h) % 9 === 0 ? PAL.white : PAL.metalLight;
          if (h >= 49 && h <= 53 && x >= 12 && x <= 19) {
            col = h === 51 && x >= 14 && x <= 17 ? PAL.aenaGreenLight : PAL.slateDark;
          }
        }

        canvas.setPixel(px, py, col);
      }
      // Top cap thickness (4px)
      for (let t = 1; t <= 4; t++) {
        canvas.setPixel(px, baseBottomY - wallH - t, t === 4 ? PAL.outline : PAL.white);
      }
    }
  };

  drawWallPanel(0 * frameW, 'left', 'plain');
  drawWallPanel(1 * frameW, 'right', 'sign');
  drawWallPanel(2 * frameW, 'left', 'window');
  drawWallPanel(3 * frameW, 'right', 'elevator');
  // Frame 4: Corner pillar
  canvas.drawIsoBox(4 * frameW + 32, 92, 10, 5, 62, {
    top: PAL.white,
    topLight: PAL.cream,
    left: PAL.cream,
    right: PAL.creamDark,
    outline: PAL.outline,
  });
  // Frame 5: Right plain wall
  drawWallPanel(5 * frameW, 'right', 'plain');

  canvas.save(path.join(OUT_DIR, 'tiles', 'airport-walls.png'));
}

// 3. PROPS SPRITESHEET (64 x 80 per frame, 11 frames = 704 x 80)
function generateProps() {
  const frameW = 64;
  const frameH = 80;
  const count = 11;
  const canvas = new PixelCanvas(frameW * count, frameH);
  const baseY = 72;

  // 0: Check-in Counter A
  {
    const cx = 0 * frameW + 32;
    canvas.drawIsoBox(cx, baseY, 26, 13, 24, {
      top: PAL.white,
      left: PAL.aenaBlue,
      right: PAL.aenaBlueDark,
      outline: PAL.outline,
    });
    // Monitor on counter
    canvas.drawIsoBox(cx - 4, baseY - 28, 7, 4, 10, {
      top: PAL.slateLight,
      left: PAL.slate,
      right: PAL.cyanGlow,
      outline: PAL.outline,
    });
  }

  // 1: Check-in Counter B (baggage belt side)
  {
    const cx = 1 * frameW + 32;
    canvas.drawIsoBox(cx, baseY, 26, 13, 10, {
      top: PAL.slateDark,
      left: PAL.metal,
      right: PAL.metalDark,
      outline: PAL.outline,
    });
    // Suitcase on belt
    canvas.drawIsoBox(cx + 2, baseY - 12, 9, 5, 11, {
      top: PAL.red,
      left: PAL.red,
      right: PAL.redDark,
      outline: PAL.outline,
    });
  }

  // 2: Belt Stanchion (Tensabarrier)
  {
    const cx = 2 * frameW + 32;
    canvas.drawIsoBox(cx, baseY, 7, 4, 3, {
      top: PAL.metal,
      left: PAL.metalDark,
      right: PAL.slateDark,
      outline: PAL.outline,
    });
    canvas.fillRect(cx - 2, baseY - 30, 4, 27, PAL.metalLight);
    canvas.fillRect(cx + 1, baseY - 30, 1, 27, PAL.metalDark);
    canvas.fillRect(cx - 3, baseY - 33, 6, 4, PAL.aenaBlue);
    canvas.addOutline(2 * frameW + 20, baseY - 36, 24, 34, PAL.outline);
    // Belt strap extending to sides
    canvas.drawLine(cx - 18, baseY - 22, cx - 3, baseY - 29, PAL.aenaBlueLight);
    canvas.drawLine(cx - 18, baseY - 21, cx - 3, baseY - 28, PAL.aenaBlueDark);
  }

  // 3: Tall Terminal Pillar (blocks LoS!)
  {
    const cx = 3 * frameW + 32;
    canvas.drawIsoBox(cx, baseY, 16, 8, 56, {
      top: PAL.white,
      left: PAL.cream,
      right: PAL.creamDark,
      outline: PAL.outline,
    });
    // Aena blue band on pillar
    for (let dx = -15; dx <= 15; dx++) {
      const yBand = dx < 0 ? baseY - 22 + Math.round(((dx + 15) / 15) * 7) : baseY - 15 - Math.round((dx / 15) * 7);
      for (let h = 0; h < 6; h++) {
        canvas.setPixel(cx + dx, yBand - h, dx < 0 ? PAL.aenaBlue : PAL.aenaBlueDark);
      }
    }
  }

  // 4: Airport Coffee Machine (Checkpoint!)
  {
    const cx = 4 * frameW + 32;
    canvas.drawIsoBox(cx, baseY, 15, 8, 42, {
      top: PAL.slateLight,
      left: PAL.slate,
      right: PAL.slateDark,
      outline: PAL.outline,
    });
    // Glowing menu & coffee cup panel
    canvas.fillRect(cx + 3, baseY - 36, 9, 10, PAL.amber);
    canvas.fillRect(cx + 4, baseY - 24, 7, 8, PAL.black);
    canvas.fillRect(cx + 6, baseY - 20, 3, 4, PAL.white); // tiny cup
    canvas.setPixel(cx + 7, baseY - 22, PAL.cyanGlow);
    // Green header light
    canvas.fillRect(cx - 10, baseY - 40, 8, 3, PAL.aenaGreenLight);
  }

  // 5: Potted Airport Plant
  {
    const cx = 5 * frameW + 32;
    canvas.drawIsoBox(cx, baseY, 11, 6, 14, {
      top: PAL.woodDark,
      left: PAL.metalLight,
      right: PAL.metal,
      outline: PAL.outline,
    });
    // Leaf clusters
    canvas.fillCircle(cx, baseY - 26, 9, PAL.plant);
    canvas.fillCircle(cx - 7, baseY - 22, 6, PAL.plantDark);
    canvas.fillCircle(cx + 7, baseY - 23, 6, PAL.plantLight);
    canvas.fillCircle(cx, baseY - 33, 6, PAL.plantLight);
    canvas.addOutline(5 * frameW + 14, baseY - 42, 36, 28, PAL.outline);
  }

  // 6: Duty-Free / Vending Kiosk (blocks LoS!)
  {
    const cx = 6 * frameW + 32;
    canvas.drawIsoBox(cx, baseY, 18, 9, 46, {
      top: PAL.aenaBlueLight,
      left: PAL.aenaBlue,
      right: PAL.slateDark,
      outline: PAL.outline,
    });
    // Colorful snack/perfume shelves on right face
    for (let row = 0; row < 3; row++) {
      const sy = baseY - 36 + row * 9;
      canvas.fillRect(cx + 3, sy, 11, 6, PAL.cream);
      canvas.fillRect(cx + 4, sy + 2, 2, 3, PAL.red);
      canvas.fillRect(cx + 7, sy + 2, 2, 3, PAL.amber);
      canvas.fillRect(cx + 10, sy + 2, 2, 3, PAL.aenaGreen);
    }
  }

  // 7: Airport Seating Row
  {
    const cx = 7 * frameW + 32;
    canvas.drawIsoBox(cx, baseY, 22, 11, 10, {
      top: PAL.aenaBlue,
      left: PAL.aenaBlueDark,
      right: PAL.slateDark,
      outline: PAL.outline,
    });
    // Backrest
    canvas.drawIsoBox(cx - 5, baseY - 11, 16, 8, 12, {
      top: PAL.aenaBlueLight,
      left: PAL.aenaBlue,
      right: PAL.aenaBlueDark,
      outline: PAL.outline,
    });
  }

  // 8: Luggage Cart
  {
    const cx = 8 * frameW + 32;
    canvas.drawIsoBox(cx, baseY - 2, 16, 8, 4, {
      top: PAL.metal,
      left: PAL.metalDark,
      right: PAL.slateDark,
      outline: PAL.outline,
    });
    // Two suitcases stacked
    canvas.drawIsoBox(cx - 2, baseY - 7, 11, 6, 12, {
      top: PAL.touristCoral,
      left: PAL.touristCoral,
      right: PAL.touristCoralDark,
      outline: PAL.outline,
    });
    canvas.drawIsoBox(cx + 2, baseY - 20, 8, 4, 8, {
      top: PAL.amber,
      left: PAL.amber,
      right: PAL.amberDark,
      outline: PAL.outline,
    });
    // Push handle
    canvas.fillRect(cx - 14, baseY - 30, 2, 22, PAL.metalLight);
    canvas.fillRect(cx - 16, baseY - 31, 6, 2, PAL.black);
  }

  // 9: Flight Info Display Totem (FIDS)
  {
    const cx = 9 * frameW + 32;
    canvas.drawIsoBox(cx, baseY, 12, 6, 52, {
      top: PAL.aenaBlueDark,
      left: PAL.slate,
      right: PAL.aenaBlueDark,
      outline: PAL.outline,
    });
    // Glowing blue flight table lines
    canvas.fillRect(cx + 2, baseY - 42, 8, 22, PAL.black);
    for (let r = 0; r < 5; r++) {
      canvas.fillRect(cx + 3, baseY - 40 + r * 4, 6, 2, r === 0 ? PAL.amber : PAL.cyanGlow);
    }
  }

  // 10: Maintenance / Cleaning Cart (Moving mobile LoS cover!)
  {
    const cx = 10 * frameW + 32;
    canvas.drawIsoBox(cx, baseY - 2, 18, 9, 8, {
      top: PAL.slateLight,
      left: PAL.metal,
      right: PAL.metalDark,
      outline: PAL.outline,
    });
    // Tall yellow mop bucket + supply cabinet
    canvas.drawIsoBox(cx - 2, baseY - 11, 13, 7, 28, {
      top: PAL.amber,
      left: PAL.touristYellow,
      right: PAL.amberDark,
      outline: PAL.outline,
    });
    // Blue trash bag / mop handles sticking up
    canvas.fillRect(cx + 4, baseY - 56, 3, 20, PAL.wood);
    canvas.fillRect(cx - 8, baseY - 50, 8, 12, PAL.aenaBlue);
    canvas.fillRect(cx - 10, baseY - 38, 2, 4, PAL.black);
    canvas.fillRect(cx + 8, baseY - 38, 2, 4, PAL.black);
  }

  canvas.save(path.join(OUT_DIR, 'props', 'airport-props.png'));
}

// 4. 8-DIRECTIONAL CHARACTER GENERATOR (48 x 64 per frame)
// Directions: 0=S, 1=SW, 2=W, 3=NW, 4=N, 5=NE, 6=E, 7=SE
function drawCharacterFrame(canvas, ox, oy, dir, pose, spec) {
  const cx = ox + 24;
  const footY = oy + 58;

  // Ground shadow
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -10; dx <= 10; dx++) {
      if ((dx * dx) / 100 + (dy * dy) / 16 <= 1) {
        canvas.setPixel(cx + dx, footY + dy, PAL.shadow);
      }
    }
  }

  const facingBack = dir === 3 || dir === 4 || dir === 5;
  const facingLeft = dir === 1 || dir === 2 || dir === 3;
  const facingRight = dir === 5 || dir === 6 || dir === 7;
  const sideBias = facingLeft ? -2 : facingRight ? 2 : 0;

  let bobY = 0;
  let legL = 0;
  let legR = 0;
  if (pose === 'idle2') bobY = 1;
  if (pose === 'walkA') {
    bobY = -1;
    legL = -2;
    legR = 2;
  }
  if (pose === 'walkB') {
    bobY = -1;
    legL = 2;
    legR = -2;
  }
  if (pose === 'busy') bobY = 1;
  if (pose === 'panic') bobY = -2;
  if (pose === 'hero') bobY = -2;

  const spriteCanvas = new PixelCanvas(48, 64);
  const scx = 24;
  const sFoot = 58 + bobY;

  // Sneakers
  spriteCanvas.fillRect(scx - 6, sFoot - 4 + Math.min(0, legL), 5, 4, PAL.white);
  spriteCanvas.fillRect(scx + 1, sFoot - 4 + Math.min(0, legR), 5, 4, PAL.white);
  spriteCanvas.fillRect(scx - 6, sFoot - 1 + Math.min(0, legL), 5, 1, PAL.slate);
  spriteCanvas.fillRect(scx + 1, sFoot - 1 + Math.min(0, legR), 5, 1, PAL.slate);

  // Trousers / Legs
  spriteCanvas.fillRect(scx - 6, sFoot - 15 + Math.min(0, legL), 5, 11, spec.pants);
  spriteCanvas.fillRect(scx + 1, sFoot - 15 + Math.min(0, legR), 5, 11, spec.pantsDark);

  // Torso
  spriteCanvas.fillRect(scx - 8, sFoot - 31, 16, 16, spec.shirt);
  spriteCanvas.fillRect(scx + 2, sFoot - 31, 6, 16, spec.shirtDark);
  if (spec.shirtHighlight) {
    spriteCanvas.fillRect(scx - 7, sFoot - 30, 5, 6, spec.shirtHighlight);
  }

  // Special accessories on torso
  if (spec.lanyard && !facingBack) {
    spriteCanvas.drawLine(scx - 3, sFoot - 31, scx, sFoot - 22, PAL.aenaGreenLight);
    spriteCanvas.drawLine(scx + 3, sFoot - 31, scx, sFoot - 22, PAL.aenaGreenLight);
    spriteCanvas.fillRect(scx - 2, sFoot - 22, 4, 4, PAL.white);
    spriteCanvas.fillRect(scx - 1, sFoot - 21, 2, 1, PAL.aenaBlue);
  }
  if (spec.tie && !facingBack) {
    spriteCanvas.fillRect(scx - 1, sFoot - 30, 2, 9, PAL.redDark);
  }
  if (spec.backpack && facingBack) {
    spriteCanvas.fillRect(scx - 7, sFoot - 30, 14, 13, PAL.touristCoralDark);
    spriteCanvas.fillRect(scx - 5, sFoot - 28, 10, 4, PAL.amber);
  }

  // Arms
  if (pose === 'hero') {
    // Confident raised right arm!
    spriteCanvas.fillRect(scx - 11, sFoot - 30, 3, 12, spec.shirtDark);
    spriteCanvas.fillRect(scx - 11, sFoot - 18, 3, 4, PAL.skin);
    spriteCanvas.fillRect(scx + 8, sFoot - 40, 3, 12, spec.shirt);
    spriteCanvas.fillRect(scx + 8, sFoot - 44, 4, 4, PAL.skin);
  } else if (pose === 'busy') {
    // Holding clipboard in front
    spriteCanvas.fillRect(scx - 11, sFoot - 29, 3, 9, spec.shirt);
    spriteCanvas.fillRect(scx + 8, sFoot - 29, 3, 9, spec.shirtDark);
    spriteCanvas.fillRect(scx - 5, sFoot - 25, 10, 8, PAL.wood);
    spriteCanvas.fillRect(scx - 4, sFoot - 24, 8, 6, PAL.white);
    spriteCanvas.fillRect(scx - 2, sFoot - 26, 4, 2, PAL.metal);
  } else if (pose === 'alert' || spec.alwaysClipboard) {
    spriteCanvas.fillRect(scx - 11, sFoot - 30, 3, 11, spec.shirt);
    spriteCanvas.fillRect(scx + 8, sFoot - 30, 3, 11, spec.shirtDark);
    if (spec.alwaysClipboard) {
      spriteCanvas.fillRect(scx + 7, sFoot - 24, 6, 8, PAL.wood);
      spriteCanvas.fillRect(scx + 8, sFoot - 23, 4, 6, PAL.white);
    }
    if (spec.mapProp && !facingBack) {
      spriteCanvas.fillRect(scx - 12, sFoot - 24, 9, 7, PAL.white);
      spriteCanvas.fillRect(scx - 10, sFoot - 22, 5, 3, PAL.aenaGreenLight);
    }
  } else {
    spriteCanvas.fillRect(scx - 11, sFoot - 30, 3, 10, spec.shirt);
    spriteCanvas.fillRect(scx - 11, sFoot - 20, 3, 4, PAL.skin);
    spriteCanvas.fillRect(scx + 8, sFoot - 30, 3, 10, spec.shirtDark);
    spriteCanvas.fillRect(scx + 8, sFoot - 20, 3, 4, PAL.skinShadow);
    if (spec.mapProp && !facingBack) {
      spriteCanvas.fillRect(scx - 13, sFoot - 22, 7, 5, PAL.cream);
      spriteCanvas.fillRect(scx - 12, sFoot - 21, 3, 2, PAL.aenaBlueLight);
    }
  }

  // Head (classic Habbo big expressive head!)
  const headY = sFoot - 47;
  spriteCanvas.fillRect(scx - 7, headY, 14, 15, PAL.skin);
  spriteCanvas.fillRect(scx + 4, headY + 2, 3, 12, PAL.skinShadow);

  // Hair / Hat
  if (spec.sunhat) {
    spriteCanvas.fillRect(scx - 10, headY - 1, 20, 3, PAL.amber);
    spriteCanvas.fillRect(scx - 7, headY - 5, 14, 5, PAL.touristYellow);
    spriteCanvas.fillRect(scx - 7, headY - 2, 14, 1, PAL.red);
  } else {
    // Messy dark hair or cap
    spriteCanvas.fillRect(scx - 8, headY - 4, 16, 6, spec.hair);
    spriteCanvas.fillRect(scx - 6, headY - 6, 11, 3, spec.hairHighlight ?? spec.hair);
    if (facingBack) {
      spriteCanvas.fillRect(scx - 7, headY + 1, 14, 11, spec.hair);
    } else {
      // Sideburns
      spriteCanvas.fillRect(scx - 7, headY + 1, 2, 6, spec.hair);
      spriteCanvas.fillRect(scx + 5, headY + 1, 2, 6, spec.hair);
    }
  }

  // Face features (when not facing strictly back)
  if (!facingBack) {
    const ex = scx + sideBias;
    // Thick eyebrows
    spriteCanvas.fillRect(ex - 5, headY + 4, 4, 1, spec.hair);
    spriteCanvas.fillRect(ex + 1, headY + 4, 4, 1, spec.hair);
    // Eyes
    if (pose === 'panic') {
      spriteCanvas.fillRect(ex - 4, headY + 5, 3, 3, PAL.white);
      spriteCanvas.fillRect(ex + 1, headY + 5, 3, 3, PAL.white);
      spriteCanvas.setPixel(ex - 3, headY + 6, PAL.black);
      spriteCanvas.setPixel(ex + 2, headY + 6, PAL.black);
    } else if (spec.sunglasses) {
      spriteCanvas.fillRect(ex - 5, headY + 5, 4, 3, PAL.black);
      spriteCanvas.fillRect(ex + 1, headY + 5, 4, 3, PAL.black);
      spriteCanvas.drawLine(ex - 1, headY + 6, ex + 1, headY + 6, PAL.black);
    } else {
      spriteCanvas.fillRect(ex - 4, headY + 6, 2, 2, PAL.black);
      spriteCanvas.fillRect(ex + 2, headY + 6, 2, 2, PAL.black);
    }

    // Short beard (Óscar) or Mustache (Supervisor)
    if (spec.beard) {
      spriteCanvas.fillRect(scx - 6, headY + 10, 12, 5, spec.hair);
      spriteCanvas.fillRect(ex - 2, headY + 11, 4, 1, PAL.skin); // mouth gap
    } else if (spec.mustache) {
      spriteCanvas.fillRect(ex - 3, headY + 10, 6, 2, spec.hair);
    } else if (pose === 'panic') {
      spriteCanvas.fillRect(ex - 2, headY + 11, 4, 2, PAL.redDark);
    }
  }

  // Status overlays
  if (pose === 'panic') {
    // Classic pixel blue sweat drop
    spriteCanvas.fillRect(scx + 8, headY - 2, 3, 5, PAL.cyanGlow);
    spriteCanvas.setPixel(scx + 9, headY - 3, PAL.white);
  }
  if (pose === 'stunned') {
    // Confused dizzy stars above head
    spriteCanvas.fillRect(scx - 6, headY - 9, 2, 2, PAL.amber);
    spriteCanvas.fillRect(scx + 4, headY - 10, 2, 2, PAL.cyanGlow);
    spriteCanvas.fillRect(scx - 1, headY - 11, 2, 2, PAL.white);
  }
  if (pose === 'alert') {
    // Tiny exclamation accent
    spriteCanvas.fillRect(scx - 1, headY - 12, 2, 5, PAL.red);
    spriteCanvas.fillRect(scx - 1, headY - 6, 2, 2, PAL.red);
  }

  spriteCanvas.addOutline(6, 4, 36, 56, PAL.outline);
  canvas.blitFrom(spriteCanvas, 0, 0, 48, 64, ox, oy);
}

function generateCharacterSheet(filename, poses, spec) {
  const frameW = 48;
  const frameH = 64;
  const cols = poses.length;
  const rows = 8; // 8 directions
  const canvas = new PixelCanvas(frameW * cols, frameH * rows);

  for (let dir = 0; dir < rows; dir++) {
    for (let col = 0; col < cols; col++) {
      drawCharacterFrame(canvas, col * frameW, dir * frameH, dir, poses[col], spec);
    }
  }

  canvas.save(path.join(OUT_DIR, 'sprites', filename));
}

function generateIcons() {
  const frameW = 32;
  const frameH = 32;
  const count = 4; // 0: Alert !, 1: Confused ?, 2: Coffee/Safe, 3: Busy Clipboard
  const canvas = new PixelCanvas(frameW * count, frameH);

  // 0: Red/Amber Alert !
  canvas.fillCircle(16, 16, 11, PAL.red);
  canvas.fillRect(14, 7, 4, 10, PAL.white);
  canvas.fillRect(14, 19, 4, 4, PAL.white);
  canvas.addOutline(2, 2, 28, 28, PAL.outline);

  // 1: Cyan Confused ?
  const qx = 32;
  canvas.fillCircle(qx + 16, 16, 11, PAL.aenaBlue);
  canvas.fillRect(qx + 12, 8, 8, 3, PAL.white);
  canvas.fillRect(qx + 18, 11, 3, 4, PAL.white);
  canvas.fillRect(qx + 14, 14, 5, 3, PAL.white);
  canvas.fillRect(qx + 14, 20, 4, 4, PAL.white);
  canvas.addOutline(qx + 2, 2, 28, 28, PAL.outline);

  // 2: Green Coffee/Safe
  const cx = 64;
  canvas.fillCircle(cx + 16, 16, 11, PAL.aenaGreen);
  canvas.fillRect(cx + 11, 13, 9, 9, PAL.white);
  canvas.fillRect(cx + 20, 15, 3, 5, PAL.white);
  canvas.fillRect(cx + 13, 8, 2, 3, PAL.cream);
  canvas.fillRect(cx + 17, 7, 2, 4, PAL.cream);
  canvas.addOutline(cx + 2, 2, 28, 28, PAL.outline);

  // 3: Busy Clipboard
  const bx = 96;
  canvas.fillRect(bx + 8, 6, 16, 20, PAL.wood);
  canvas.fillRect(bx + 10, 9, 12, 15, PAL.white);
  canvas.fillRect(bx + 12, 4, 8, 4, PAL.metal);
  canvas.fillRect(bx + 12, 12, 8, 2, PAL.aenaBlue);
  canvas.fillRect(bx + 12, 16, 6, 2, PAL.slate);
  canvas.addOutline(bx + 5, 2, 22, 26, PAL.outline);

  canvas.save(path.join(OUT_DIR, 'ui', 'icons.png'));
}

// 5. RIDE-ON CLEANING MACHINE WITH WHEELS (64 x 64 per frame, 2 cols x 8 dirs)
// Col 0: Parked empty scrubber machine; Col 1: Óscar driving it!
function generateCleaningMachine() {
  const frameW = 64;
  const frameH = 64;
  const cols = 2;
  const rows = 8;
  const canvas = new PixelCanvas(frameW * cols, frameH * rows);

  for (let dir = 0; dir < rows; dir++) {
    for (let col = 0; col < cols; col++) {
      const ox = col * frameW;
      const oy = dir * frameH;
      const cx = ox + 32;
      const baseY = oy + 58;
      const facingBack = dir === 3 || dir === 4 || dir === 5;
      const facingLeft = dir === 1 || dir === 2 || dir === 3;
      const facingRight = dir === 5 || dir === 6 || dir === 7;
      const bias = facingLeft ? -3 : facingRight ? 3 : 0;

      // Ground shadow
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -18; dx <= 18; dx++) {
          if ((dx * dx) / 324 + (dy * dy) / 25 <= 1) {
            canvas.setPixel(cx + dx, baseY + dy, PAL.shadow);
          }
        }
      }

      const sprite = new PixelCanvas(64, 64);
      const scx = 32;
      const sBase = 58;

      // 4 prominent dark rubber wheels with silver hubcaps
      const wheelOffsets = [
        [-13, -6],
        [9, -6],
        [-11, -12],
        [7, -12],
      ];
      for (const [wx, wy] of wheelOffsets) {
        sprite.fillRect(scx + wx, sBase + wy, 5, 6, PAL.black);
        sprite.fillRect(scx + wx + 1, sBase + wy + 2, 3, 2, PAL.metalLight);
      }

      // Front circular spinning scrub deck
      sprite.drawIsoBox(scx + bias, sBase - 4, 16, 7, 5, {
        top: PAL.slateLight,
        left: PAL.metalDark,
        right: PAL.slateDark,
        outline: PAL.outline,
      });

      // Main yellow/Aena-blue floor scrubber body
      sprite.drawIsoBox(scx, sBase - 9, 15, 7, 13, {
        top: PAL.amber,
        topLight: PAL.touristYellow,
        left: PAL.touristYellow,
        right: PAL.amberDark,
        outline: PAL.outline,
      });

      // Aena blue maintenance stripe + beacon light
      sprite.fillRect(scx - 10, sBase - 18, 20, 3, PAL.aenaBlue);
      sprite.fillRect(scx - 2 + bias, sBase - 29, 4, 3, col === 1 ? PAL.cyanGlow : PAL.amber);

      // Steering column
      const steerX = scx + bias * 1.4;
      sprite.fillRect(steerX - 2, sBase - 34, 4, 14, PAL.slateDark);
      sprite.fillRect(steerX - 5, sBase - 35, 10, 3, PAL.black);

      // If Col 1: Draw Óscar seated & driving!
      if (col === 1) {
        const riderY = sBase - 16;
        // Torso (blue t-shirt + lanyard)
        sprite.fillRect(scx - 6, riderY - 16, 12, 13, PAL.oscarShirt);
        sprite.fillRect(scx + 1, riderY - 16, 5, 13, PAL.oscarShirtDark);
        if (!facingBack) {
          sprite.drawLine(scx - 2, riderY - 16, scx, riderY - 9, PAL.aenaGreenLight);
          sprite.fillRect(scx - 1, riderY - 9, 3, 3, PAL.white);
        }
        // Arms gripping steering handle
        sprite.fillRect(scx - 8, riderY - 14, 3, 7, PAL.oscarShirt);
        sprite.fillRect(scx + 5, riderY - 14, 3, 7, PAL.oscarShirtDark);

        // Head + hair + beard
        const headY = riderY - 30;
        sprite.fillRect(scx - 6, headY, 12, 13, PAL.skin);
        sprite.fillRect(scx - 7, headY - 4, 14, 5, PAL.hairDark);
        if (facingBack) {
          sprite.fillRect(scx - 6, headY + 1, 12, 10, PAL.hairDark);
        } else {
          const ex = scx + (facingLeft ? -2 : facingRight ? 2 : 0);
          sprite.fillRect(ex - 4, headY + 4, 2, 2, PAL.black);
          sprite.fillRect(ex + 2, headY + 4, 2, 2, PAL.black);
          sprite.fillRect(scx - 5, headY + 9, 10, 4, PAL.hairDark);
        }
      } else {
        // Empty black seat pad
        sprite.fillRect(scx - 5, sBase - 25, 10, 4, PAL.slateDark);
      }

      sprite.addOutline(6, 4, 52, 56, PAL.outline);
      canvas.blitFrom(sprite, 0, 0, frameW, frameH, ox, oy);
    }
  }

  canvas.save(path.join(OUT_DIR, 'sprites', 'cleaning-machine.png'));
}

const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function drawPixelText(canvas, text, x, y, scale, color, shadowColor = null) {
  let cursorX = x;
  for (const ch of text.toUpperCase()) {
    const glyph = FONT_5X7[ch] ?? FONT_5X7[' '];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === '1') {
          if (shadowColor) {
            canvas.fillRect(cursorX + c * scale + scale, y + r * scale + scale, scale, scale, shadowColor);
          }
          canvas.fillRect(cursorX + c * scale, y + r * scale, scale, scale, color);
        }
      }
    }
    cursorX += 6 * scale;
  }
}

function loadPngSync(relPath) {
  return PNG.sync.read(fs.readFileSync(path.join(OUT_DIR, relPath)));
}

// 6. SOCIAL UNFURLING BANNER (1200 x 630) + FAVICON (64 x 64)
function generateOgAndFavicon() {
  const og = new PixelCanvas(1200, 630);

  // Dark airport night gradient backdrop
  for (let y = 0; y < 630; y++) {
    const t = y / 630;
    const r = Math.round(11 + t * 10);
    const g = Math.round(22 + t * 24);
    const b = Math.round(35 + t * 34);
    og.fillRect(0, y, 1200, 1, [r, g, b, 255]);
  }

  // Aena blue & green top/bottom framing stripes
  og.fillRect(0, 0, 1200, 14, PAL.aenaBlue);
  og.fillRect(0, 14, 1200, 6, PAL.aenaGreen);
  og.fillRect(0, 610, 1200, 6, PAL.aenaGreen);
  og.fillRect(0, 616, 1200, 14, PAL.aenaBlue);

  // Load generated sheets to compose authentic diorama on the right side
  const tiles = loadPngSync('tiles/airport-tiles.png');
  const props = loadPngSync('props/airport-props.png');
  const oscar = loadPngSync('sprites/oscar.png');
  const tourist = loadPngSync('sprites/tourist.png');
  const supervisor = loadPngSync('sprites/supervisor.png');
  const machine = loadPngSync('sprites/cleaning-machine.png');
  const icons = loadPngSync('ui/icons.png');

  const scale = 3;
  const originX = 830;
  const originY = 230;
  const layout = [
    [2, 0, 1, 4],
    [0, 0, 1, 0],
    [1, 1, 1, 1],
    [0, 3, 1, 5],
  ];

  // Floor diamond
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const frame = layout[r][c];
      const sx = originX + (c - r) * 32 * scale;
      const sy = originY + (c + r) * 16 * scale;
      og.blitPngScaled(tiles, frame * 64, 0, 64, 40, sx - 32 * scale, sy - 16 * scale, scale);
    }
  }

  // Props & characters in Y-sorted order
  const placeProp = (c, r, frameIdx) => {
    const sx = originX + (c - r) * 32 * scale;
    const sy = originY + (c + r) * 16 * scale;
    og.blitPngScaled(props, frameIdx * 64, 0, 64, 80, sx - 32 * scale, sy - 72 * scale, scale);
  };
  const placeChar = (pngObj, c, r, colIdx, dirIdx, w = 48, h = 64, colsCount = 8) => {
    const sx = originX + (c - r) * 32 * scale;
    const sy = originY + (c + r) * 16 * scale;
    const fx = colIdx * w;
    const fy = dirIdx * h;
    og.blitPngScaled(pngObj, fx, fy, w, h, sx - (w / 2) * scale, sy - 58 * scale, scale);
  };

  placeProp(0, 0, 4); // Coffee machine
  placeProp(3, 0, 0); // Check-in counter
  placeChar(oscar, 1, 1, 7, 7, 48, 64, 8); // Heroic Gromenaguer Óscar!
  placeChar(supervisor, 3, 1, 4, 1, 48, 64, 6);
  placeChar(machine, 0, 3, 0, 6, 64, 64, 2); // Parked scrubber with wheels
  placeChar(tourist, 2, 3, 4, 2, 48, 64, 6); // Alert tourist!

  // Alert ! above tourist
  const tIsoX = originX + (2 - 3) * 32 * scale;
  const tIsoY = originY + (2 + 3) * 16 * scale;
  og.blitPngScaled(icons, 0, 0, 32, 32, tIsoX - 32, tIsoY - 246, 2);

  // Left-side Hero Typography & Badges
  drawPixelText(og, 'AENAJOB', 74, 108, 12, PAL.white, PAL.aenaBlueDark);
  drawPixelText(og, '2D ISOMETRIC AIRPORT', 78, 224, 4, PAL.aenaGreenLight, PAL.black);
  drawPixelText(og, 'STEALTH SURVIVAL', 78, 264, 4, PAL.aenaGreenLight, PAL.black);

  drawPixelText(og, '60S SHIFTS. DODGE', 78, 336, 3, PAL.cream, PAL.black);
  drawPixelText(og, 'SUPERVISORS AND', 78, 368, 3, PAL.cream, PAL.black);
  drawPixelText(og, 'LOST TOURISTS.', 78, 400, 3, PAL.cream, PAL.black);

  // Tactile YES / NO / GROMENAGUER pills
  const drawPill = (px, py, pw, fill, label, txtCol) => {
    og.fillRect(px, py, pw, 54, PAL.white);
    og.fillRect(px + 3, py + 3, pw - 6, 48, fill);
    drawPixelText(og, label, px + 18, py + 17, 3, txtCol);
  };
  drawPill(78, 474, 96, PAL.oscarShirtLight, 'YES', PAL.black);
  drawPill(188, 474, 82, PAL.red, 'NO', PAL.black);
  drawPill(284, 474, 244, PAL.aenaGreen, 'GROMENAGUER', PAL.black);

  og.save(path.join(OUT_DIR, 'og-image.png'));

  // 64 x 64 Favicon (centered Óscar head + blue Aena backdrop)
  const fav = new PixelCanvas(64, 64);
  fav.fillRect(0, 0, 64, 64, PAL.aenaBlueDark);
  fav.fillRect(0, 52, 64, 12, PAL.aenaGreen);
  fav.blitPngScaled(oscar, 7 * 48 + 10, 6, 28, 28, 4, 4, 2);
  fav.save(path.join(OUT_DIR, 'favicon.png'));
}

function main() {
  generateFloorTiles();
  generateWallTiles();
  generateProps();

  // Óscar: 8 columns (idle1, idle2, walkA, idle1, walkB, busy, panic, hero)
  generateCharacterSheet(
    'oscar.png',
    ['idle1', 'idle2', 'walkA', 'idle1', 'walkB', 'busy', 'panic', 'hero'],
    {
      shirt: PAL.oscarShirt,
      shirtHighlight: PAL.oscarShirtLight,
      shirtDark: PAL.oscarShirtDark,
      pants: PAL.pants,
      pantsDark: PAL.pantsDark,
      hair: PAL.hairDark,
      hairHighlight: PAL.hairMid,
      beard: true,
      lanyard: true,
    }
  );

  // Tourist A (Single with map & sunhat)
  generateCharacterSheet(
    'tourist.png',
    ['idle1', 'walkA', 'idle1', 'walkB', 'alert', 'stunned'],
    {
      shirt: PAL.touristCoral,
      shirtHighlight: PAL.amber,
      shirtDark: PAL.touristCoralDark,
      pants: PAL.slate,
      pantsDark: PAL.slateDark,
      hair: PAL.woodDark,
      sunhat: true,
      mapProp: true,
    }
  );

  // Tourist B (Teal shirt + sunglasses + backpack)
  generateCharacterSheet(
    'tourist-family.png',
    ['idle1', 'walkA', 'idle1', 'walkB', 'alert', 'stunned'],
    {
      shirt: PAL.touristTeal,
      shirtHighlight: PAL.aenaGreenLight,
      shirtDark: PAL.touristTealDark,
      pants: PAL.wood,
      pantsDark: PAL.woodDark,
      hair: PAL.hairMid,
      sunglasses: true,
      backpack: true,
      mapProp: true,
    }
  );

  // Duty Supervisor (El Encargado: Hi-vis vest, tie, mustache, clipboard)
  generateCharacterSheet(
    'supervisor.png',
    ['idle1', 'walkA', 'idle1', 'walkB', 'alert', 'idle2'],
    {
      shirt: PAL.hiVis,
      shirtHighlight: PAL.white,
      shirtDark: PAL.hiVisDark,
      pants: PAL.pants,
      pantsDark: PAL.pantsDark,
      hair: PAL.slateDark,
      mustache: true,
      tie: true,
      alwaysClipboard: true,
    }
  );

  generateIcons();
  generateCleaningMachine();
  generateOgAndFavicon();
  console.log('Generated all AenaJob isometric pixel-art assets in public/assets/');
}

main();
