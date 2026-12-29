// Paisaje en píxeles para la pantalla de inicio del computador.
export function wallpaper() {
  const canvas = document.createElement('canvas');
  const w = 240,
    h = 179;
  canvas.width = w;
  canvas.height = h;
  const p = canvas.getContext('2d');
  function rect(x, y, a, b, color) {
    p.fillStyle = color;
    p.fillRect(Math.round(x), Math.round(y), a, b);
  }
  let seed = 27;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const sky = p.createLinearGradient(0, 0, 0, 143);
  sky.addColorStop(0, '#1c6df5');
  sky.addColorStop(0.72, '#7edaff');
  sky.addColorStop(1, '#ffebc4');
  rect(0, 0, w, h, sky);
  function cloud(x, y, s) {
    const rows = [
      [8, 0, 5],
      [6, 1, 9],
      [5, 2, 11],
      [2, 3, 6],
      [4, 4, 15],
      [0, 5, 21],
      [-2, 6, 25],
      [1, 7, 15],
    ];
    for (const [a, b, n] of rows) rect(x + a * s, y + b * s, n * s, s, b > 5 ? '#c8e3ff' : '#fffef3');
    rect(x - 6 * s, y + 7 * s, 4 * s, s, '#fffcf4');
    rect(x + 11 * s, y + 9 * s, 10 * s, s, '#ddf3ff');
  }
  cloud(150, 13, 3);
  cloud(-21, 31, 4);
  cloud(67, 19, 1);
  cloud(101, 32, 1);
  cloud(196, 65, 3);
  cloud(13, 91, 2);
  for (let i = 0; i < 46; i++) rect(rand() * w, 105 + rand() * 17, Math.round(rand() * 32), 1, '#d9ecff');
  for (let x = 0; x < w; x++) {
    let y = Math.round(115 + 4 * Math.sin(x / 6) + 6 * Math.sin(x / 17) + rand() * 2);
    rect(x, y, 1, 60, '#5c9ad8');
    rect(x, y, 1, 1, '#9ecff4');
    y = Math.round(123 + 6 * Math.sin(x / 26) + rand() * 1.6);
    rect(x, y, 1, 58, '#227a93');
    y = Math.round(129 + 10 * Math.sin((x - 30) / 43));
    rect(x, y, 1, 60, '#69ba42');
    rect(x, y, 1, 3, '#c8ed57');
    y = Math.round(143 + 12 * Math.sin((x - 89) / 44));
    rect(x, y, 1, 60, '#25935d');
    rect(x, y, 1, 10, '#90db40');
    rect(x, y, 1, 3, '#d9f35a');
    rect(x, 153 + 10 * Math.sin(x / 35), 1, 32, '#178060');
  }
  for (let i = 0; i < 850; i++) {
    const x = rand() * w,
      y = 137 + rand() * 45;
    if (y > 143 + 12 * Math.sin((x - 89) / 44))
      rect(x, y, Math.ceil(rand() * 3), 1, rand() > 0.5 ? '#54bc40' : '#a4df45');
  }
  for (let i = 0; i < 62; i++) {
    const x = rand() * w,
      y = 153 + rand() * 26;
    rect(x, y, 1, 3, '#18594c');
    rect(x - 1, y, 3, 1, rand() > 0.3 ? '#ffdf43' : '#fffcdc');
  }
  // Glifos dibujados a mano. Contorno en dos pasadas.
  const glyphs = [
    '1100011/1100011/1100011/1111111/1100011/1100011/1100011',
    '000000/000000/011110/110011/110011/110011/011110',
    '110/110/110/110/110/110/011',
    '000000/000000/011110/000011/011111/110011/011111',
    '11/11/11/11/11/00/11',
  ];
  const blocks = [];
  let left = 31;
  for (const g of glyphs) {
    const rows = g.split('/');
    rows.forEach((row, y) =>
      [...row].forEach((v, x) => {
        if (v === '1') blocks.push([left + x * 6, 57 + y * 6]);
      }),
    );
    left += rows[0].length * 6 + 7;
  }
  for (const [dx, dy, b, c] of [
    [1, 5, 3, '#13205b'],
    [0, 0, 2, '#13205b'],
    [0, 0, 0, '#fffef1'],
  ]) {
    for (const [x, y] of blocks) rect(x + dx - b, y + dy - b, 6 + b * 2, 6 + b * 2, c);
  }
  for (const [x, y] of [
    [21, 84],
    [213, 47],
    [144, 27],
    [165, 111],
    [46, 114],
  ]) {
    rect(x - 3, y, 7, 1, '#fff');
    rect(x, y - 3, 1, 7, '#fff');
    rect(x - 1, y - 1, 3, 3, '#fff');
  }
  return canvas;
}
