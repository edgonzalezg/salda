import * as THREE from 'three';

export function createPosScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#fafafa';
  ctx.fillRect(0, 0, 390, canvas.height);
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(390, 0, 2, canvas.height);

  ctx.fillStyle = '#111827';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('Salda · Caja 01', 36, 58);

  ctx.fillStyle = '#079455';
  ctx.fillRect(36, 78, 130, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('CoDi activo', 54, 97);

  const items = [
    ['Café de especialidad (2 pzas)', '$190.00'],
    ['Pan artesanal masa madre', '$145.00'],
    ['Chilaquiles verdes', '$215.00'],
    ['Servicio mesa 04', '$690.00']
  ];
  let y = 165;
  for (const [label, price] of items) {
    ctx.fillStyle = '#111827';
    ctx.font = '500 20px system-ui, sans-serif';
    ctx.fillText(label, 36, y);
    ctx.fillStyle = '#374151';
    ctx.font = '600 20px monospace';
    ctx.fillText(price, 278, y);
    ctx.fillStyle = '#ededed';
    ctx.fillRect(36, y + 20, 320, 1);
    y += 66;
  }

  ctx.fillStyle = '#6b7280';
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText('Comisión CoDi / pey', 36, 540);
  ctx.fillStyle = '#079455';
  ctx.font = '700 19px monospace';
  ctx.fillText('$0.00', 298, 540);

  ctx.fillStyle = '#111827';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('Total MXN', 36, 610);
  ctx.fillText('$1,240.00', 238, 610);

  ctx.fillStyle = '#9ca3af';
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText('Monto a cobrar directo a cuenta', 440, 74);

  ctx.fillStyle = '#f54900';
  ctx.font = '700 68px system-ui, sans-serif';
  ctx.fillText('$1,240.00', 440, 152);

  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'C', '0', '.00'];
  keys.forEach((k, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const kx = 440 + col * 114;
    const ky = 205 + row * 82;
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(kx, ky, 100, 68);
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(kx, ky, 100, 68);
    ctx.fillStyle = '#111827';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(k, kx + 38, ky + 43);
  });

  const methods = ['QR CoDi', 'Push 10d', 'Link pey', 'Dividir'];
  methods.forEach((m, idx) => {
    const my = 205 + idx * 82;
    const active = idx === 0;
    ctx.fillStyle = active ? '#fff4ed' : '#ffffff';
    ctx.fillRect(796, my, 186, 68);
    ctx.strokeStyle = active ? '#f54900' : '#e5e7eb';
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.strokeRect(796, my, 186, 68);
    ctx.fillStyle = active ? '#f54900' : '#374151';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(m, 824, my + 42);
  });

  ctx.fillStyle = '#f54900';
  ctx.fillRect(440, 560, 542, 74);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('Generar QR CoDi · $1,240.00 MXN', 525, 606);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCustomerQrTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createLinearGradient(0, 0, 512, 640);
  grad.addColorStop(0, '#1c1816');
  grad.addColorStop(1, '#0d0d0d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  ctx.fillStyle = '#f54900';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('SALDA · CoDi®', 48, 68);

  ctx.fillStyle = '#a5a5a5';
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText('Escanea con tu app bancaria', 48, 102);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(96, 136, 320, 320);

  const modules = 21;
  const cell = 12;
  const ox = 96 + (320 - modules * cell) / 2;
  const oy = 136 + (320 - modules * cell) / 2;
  ctx.fillStyle = '#111111';

  const drawFinder = (gx: number, gy: number) => {
    ctx.fillRect(ox + gx * cell, oy + gy * cell, 7 * cell, 7 * cell);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + (gx + 1) * cell, oy + (gy + 1) * cell, 5 * cell, 5 * cell);
    ctx.fillStyle = '#111111';
    ctx.fillRect(ox + (gx + 2) * cell, oy + (gy + 2) * cell, 3 * cell, 3 * cell);
  };
  drawFinder(0, 0);
  drawFinder(14, 0);
  drawFinder(0, 14);

  for (let r = 0; r < modules; r++) {
    for (let col = 0; col < modules; col++) {
      const inFinder = (r < 8 && col < 8) || (r < 8 && col > 12) || (r > 12 && col < 8);
      if (inFinder) continue;
      const hash = (r * 31 + col * 17 + r * col * 7) % 11;
      if (hash < 5) {
        ctx.fillRect(ox + col * cell, oy + r * cell, cell, cell);
      }
    }
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 42px monospace';
  ctx.fillText('$1,240.00', 142, 535);
  ctx.fillStyle = '#079455';
  ctx.beginPath();
  ctx.arc(106, 571, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('Confirmación instantánea pey', 124, 578);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
