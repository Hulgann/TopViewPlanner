const fs = require('fs');
const path = require('path');

const SVG_DIR = path.join(__dirname, 'svg');
const BACKUP_DIR = path.join(__dirname, 'svg_originaux_backup');

if (!fs.existsSync(SVG_DIR)) {
  console.error('Dossier svg/ introuvable.');
  process.exit(1);
}

fs.mkdirSync(BACKUP_DIR, { recursive: true });

function parseViewBox(svgContent) {
  const vbMatch = svgContent.match(/viewBox=["']\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*["']/i);
  if (vbMatch) {
    return {
      minX: parseFloat(vbMatch[1]),
      minY: parseFloat(vbMatch[2]),
      width: parseFloat(vbMatch[3]),
      height: parseFloat(vbMatch[4])
    };
  }
  const wMatch = svgContent.match(/\bwidth=["']([-\d.]+)["']/i);
  const hMatch = svgContent.match(/\bheight=["']([-\d.]+)["']/i);
  const width = wMatch ? parseFloat(wMatch[1]) : 500;
  const height = hMatch ? parseFloat(hMatch[1]) : 500;
  return { minX: 0, minY: 0, width, height };
}

const files = fs.readdirSync(SVG_DIR).filter(f => f.toLowerCase().endsWith('.svg') && f !== 'logo-sample.svg');

for (const file of files) {
  const fullPath = path.join(SVG_DIR, file);
  const backupPath = path.join(BACKUP_DIR, file);
  const original = fs.readFileSync(fullPath, 'utf8');

  // Sauvegarde une copie intacte si pas déjà faite
  if (!fs.existsSync(backupPath)) {
    fs.writeFileSync(backupPath, original, 'utf8');
  }

  // Évite d'ajouter deux fois le filigrane
  if (original.includes('data-sample-watermark="true"')) {
    console.log(`Déjà marqué : ${file}`);
    continue;
  }

  const { minX, minY, width, height } = parseViewBox(original);
  const cx = minX + width / 2;
  const cy = minY + height / 2;
  const fontSize = Math.max(14, Math.min(width, height) * 0.14);

  const watermark = `
  <g data-sample-watermark="true" pointer-events="none">
    <text x="${cx}" y="${cy}"
      text-anchor="middle"
      dominant-baseline="central"
      transform="rotate(-25 ${cx} ${cy})"
      fill="#64748b"
      fill-opacity="0.15"
      font-family="Arial, Helvetica, sans-serif"
      font-size="${fontSize.toFixed(1)}"
      font-weight="700"
      letter-spacing="${(fontSize * 0.18).toFixed(1)}">SAMPLE</text>
  </g>`;

  const updated = original.replace(/<\/svg\s*>/i, `${watermark}\n</svg>`);
  fs.writeFileSync(fullPath, updated, 'utf8');
  console.log(`Filigrane ajouté : ${file}`);
}