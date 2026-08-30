/**
 * Dynamic Golden Ratio Color Palette generator
 */

export function generateDistinctColor(index, total = 100) {
  const goldenRatioConjugate = 0.618033988749895;
  const h = (index * goldenRatioConjugate) % 1.0;
  const s = 0.85;
  const v = 0.95;
  
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  
  let r, g, b;
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  
  const toHex = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function getClassColor(classId, classesList = []) {
  if (classesList && classesList[classId] && classesList[classId].color) {
    return classesList[classId].color;
  }
  return generateDistinctColor(classId, Math.max(50, (classesList ? classesList.length : 50)));
}

export function hexToRgba(hex, alpha = 1.0) {
  let c = hex.replace('#', '');
  if (c.length === 3) {
    c = c.split('').map(x => x + x).join('');
  }
  const num = parseInt(c, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
