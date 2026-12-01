const $ = (id) => document.getElementById(id);
let latestResults = [];
let latestData = [];
let latestPeriods = [];

const SUPPORTED_PERIODS = [2, 5, 10, 25, 50, 100];

function parseData() {
  const raw = $('rain-data').value.trim();
  if (!raw) return [];
  return raw.split(/[\s,;]+/).map(Number).filter(v => Number.isFinite(v) && v > 0);
}
function mean(a) { return a.reduce((s, v) => s + v, 0) / a.length; }
function sd(a) {
  const m = mean(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
}
// Rumus Cs sampel sesuai bentuk pada slide Log Pearson III.
function skew(a) {
  const m = mean(a), s = sd(a), n = a.length;
  return a.reduce((sum, v) => sum + (v - m) ** 3, 0) / ((n - 1) * (n - 2) * s ** 3);
}
function kurt(a) {
  const m = mean(a), s = sd(a), n = a.length;
  if (n < 4) return NaN;
  const sum = a.reduce((z, v) => z + ((v - m) / s) ** 4, 0);
  return n * (n + 1) * sum / ((n - 1) * (n - 2) * (n - 3)) - 3 * (n - 1) ** 2 / ((n - 2) * (n - 3));
}
function log10(v) { return Math.log(v) / Math.LN10; }
function fmt(v) {
  return Number.isFinite(v) ? v.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—';
}
function selected(name) {
  return [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(x => x.value);
}

// Tabel 1 PPT: nilai reduced variate YT untuk Gumbel.
const GUMBEL_YT = { 2: 0.3665, 5: 1.4999, 10: 2.2502, 25: 3.1985, 50: 3.9019, 100: 4.6001 };
// Tabel 2 PPT: Yn. Indeks kolom adalah digit satuan n (0-9).
const GUMBEL_YN = {
  10: [0.4952,0.4996,0.5035,0.5070,0.5100,0.5128,0.5157,0.5181,0.5202,0.5220],
  20: [0.5236,0.5252,0.5268,0.5283,0.5296,0.5300,0.5820,0.5882,0.5343,0.5353],
  30: [0.5363,0.5371,0.5380,0.5388,0.5396,0.5400,0.5410,0.5418,0.5424,0.5430],
  40: [0.5463,0.5442,0.5448,0.5453,0.5458,0.5468,0.5468,0.5473,0.5477,0.5481],
  50: [0.5485,0.5489,0.5493,0.5497,0.5501,0.5504,0.5508,0.5511,0.5515,0.5518],
  60: [0.5521,0.5524,0.5527,0.5530,0.5533,0.5535,0.5538,0.5540,0.5543,0.5545],
  70: [0.5548,0.5550,0.5552,0.5555,0.5557,0.5559,0.5561,0.5563,0.5565,0.5567],
  80: [0.5569,0.5570,0.5572,0.5574,0.5576,0.5578,0.5580,0.5581,0.5583,0.5585],
  90: [0.5586,0.5587,0.5589,0.5591,0.5592,0.5593,0.5595,0.5596,0.5598,0.5599],
  100: [0.5600,0.5600,0.5600,0.5600,0.5600,0.5600,0.5600,0.5600,0.5600,0.5600]
};
// Tabel 3 PPT: Sn.
const GUMBEL_SN = {
  10: [0.9496,0.9676,0.9833,0.9971,1.0095,1.0206,1.0316,1.0411,1.0493,1.0565],
  20: [1.0628,1.0696,1.0754,1.0811,1.0864,1.0315,1.0961,1.1004,1.1047,1.1080],
  30: [1.1124,1.1159,1.1193,1.1226,1.1255,1.1285,1.1313,1.1339,1.1363,1.1388],
  40: [1.1413,1.1436,1.1458,1.1480,1.1499,1.1519,1.1538,1.1557,1.1574,1.1590],
  50: [1.1607,1.1923,1.1638,1.1658,1.1667,1.1681,1.1696,1.1708,1.1721,1.1734],
  60: [1.1747,1.1759,1.1770,1.1782,1.1793,1.1803,1.1814,1.1824,1.1834,1.1844],
  70: [1.1854,1.1863,1.1873,1.1881,1.1890,1.1898,1.1906,1.1915,1.1923,1.1930],
  80: [1.1938,1.1945,1.1953,1.1959,1.1967,1.1973,1.1980,1.1987,1.1994,1.2001],
  90: [1.2007,1.2013,1.2026,1.2032,1.2038,1.2044,1.2046,1.2049,1.2055,1.2060],
  100: [1.2065,1.2065,1.2065,1.2065,1.2065,1.2065,1.2065,1.2065,1.2065,1.2065]
};
function gumbelLookup(table, n) {
  if (n < 10 || n > 100) throw new Error('Tabel Gumbel pada PPT tersedia untuk jumlah data 10–100.');
  const base = Math.floor(n / 10) * 10;
  const digit = n % 10;
  const row = table[base];
  if (!row) throw new Error(`Baris tabel Gumbel untuk n=${n} tidak tersedia.`);
  return row[digit];
}

// Tabel 6 PPT: Standard Variable Kt untuk distribusi Normal.
const NORMAL_KT = { 2: 0.00, 5: 0.84, 10: 1.28, 25: 1.64, 50: 2.05, 100: 2.33 };
// Tabel 5 PPT: Standard Variable Kt untuk distribusi Log Normal.
const LOGNORMAL_KT = { 2: -0.22, 5: 0.64, 10: 1.26, 25: 2.10, 50: 2.75, 100: 3.45 };

// Tabel 4 PPT Log Pearson III. Setiap baris: Cs, kemudian K untuk T=[2,5,10,25,50,100,200,1000].
const LP3_PERIODS = [2,5,10,25,50,100,200,1000];
const LP3_TABLE = [
 [ -1.8, [0.282,0.799,0.945,0.035,1.069,1.089,1.097,1.130] ],
 [ -1.6, [0.254,0.817,0.994,1.116,1.166,1.200,1.216,1.280] ],
 [ -1.4, [0.225,0.832,1.041,1.198,1.270,1.318,1.351,1.465] ],
 [ -1.2, [0.195,0.844,1.086,1.282,1.379,1.449,1.501,1.625] ],
 [ -1.0, [0.164,0.852,1.128,1.366,1.492,1.588,1.664,1.800] ],
 [ -0.9, [0.148,0.854,1.147,1.407,1.549,1.660,1.749,1.910] ],
 [ -0.8, [0.132,0.856,1.166,1.488,1.606,1.733,1.837,2.035] ],
 [ -0.7, [0.116,0.857,1.183,1.488,1.663,1.806,1.926,2.150] ],
 [ -0.6, [0.099,0.857,1.200,1.528,1.720,1.880,2.016,2.275] ],
 [ -0.5, [0.083,0.856,1.216,1.567,1.777,1.955,2.108,2.400] ],
 [ -0.4, [0.066,0.855,1.231,1.606,1.834,2.029,2.201,2.540] ],
 [ -0.3, [0.050,0.853,1.245,1.643,1.890,2.104,2.294,2.675] ],
 [ -0.2, [0.033,0.850,1.258,1.680,1.945,2.178,2.388,2.810] ],
 [ -0.1, [0.017,0.836,1.270,1.761,2.000,2.252,2.482,3.950] ],
 [  0.0, [0.000,0.842,1.282,1.751,2.054,2.326,2.576,3.090] ],
 [  0.1, [-0.017,0.836,1.292,1.785,2.107,2.400,2.670,3.235] ],
 [  0.2, [-0.033,0.830,1.301,1.818,2.159,2.472,2.763,3.380] ],
 [  0.3, [-0.050,0.824,1.309,1.849,2.211,2.544,2.856,3.525] ],
 [  0.4, [-0.066,0.816,1.317,1.880,2.261,2.615,2.949,3.670] ],
 [  0.5, [-0.083,0.808,1.323,1.910,2.311,2.686,3.041,3.815] ],
 [  0.6, [-0.099,0.800,1.328,1.939,2.359,2.755,3.132,3.960] ],
 [  0.7, [-0.116,0.790,1.333,1.967,2.407,2.824,3.223,4.105] ],
 [  0.8, [-0.132,0.780,1.336,1.993,2.453,2.891,3.312,4.250] ],
 [  0.9, [-0.148,0.769,1.339,2.018,2.498,2.957,3.401,4.395] ],
 [  1.0, [-0.164,0.758,1.340,2.043,2.542,3.022,3.489,4.540] ],
 [  1.2, [-0.195,0.732,1.340,2.087,2.626,3.149,3.661,4.820] ],
 [  1.4, [-0.225,0.705,1.337,2.128,2.706,3.271,3.828,5.110] ],
 [  1.6, [-0.254,0.675,1.329,2.163,2.780,3.388,3.990,5.390] ],
 [  1.8, [-0.282,0.643,1.318,2.193,2.848,3.499,4.147,5.660] ],
 [  2.0, [-0.307,0.609,1.302,2.219,2.912,3.605,4.298,5.910] ],
 [  2.2, [-0.330,0.574,1.284,2.240,2.970,3.705,4.444,6.200] ],
 [  2.5, [-0.360,0.518,1.250,2.262,3.048,3.845,4.652,6.600] ],
 [  3.0, [-0.396,0.420,1.180,2.278,3.152,4.051,4.970,7.250] ]
];
function lp3K(cs, T) {
  const pIndex = LP3_PERIODS.indexOf(T);
  if (pIndex < 0) throw new Error(`Periode ${T} tahun tidak tersedia pada tabel K Log Pearson III PPT.`);
  if (cs < LP3_TABLE[0][0] || cs > LP3_TABLE[LP3_TABLE.length - 1][0]) {
    throw new Error(`Cs log = ${fmt(cs)} berada di luar rentang tabel Log Pearson III PPT (-1,8 sampai 3,0).`);
  }
  for (let i = 0; i < LP3_TABLE.length; i++) {
    if (Math.abs(cs - LP3_TABLE[i][0]) < 1e-10) return LP3_TABLE[i][1][pIndex];
    if (i < LP3_TABLE.length - 1 && cs > LP3_TABLE[i][0] && cs < LP3_TABLE[i + 1][0]) {
      const [c1, k1] = LP3_TABLE[i], [c2, k2] = LP3_TABLE[i + 1];
      const ratio = (cs - c1) / (c2 - c1);
      return k1[pIndex] + ratio * (k2[pIndex] - k1[pIndex]);
    }
  }
  return LP3_TABLE[LP3_TABLE.length - 1][1][pIndex];
}

function compute(data, methods, periods) {
  const n = data.length;
  const xMean = mean(data), xSd = sd(data);
  const logs = data.map(log10);
  const logMean = mean(logs), logSd = sd(logs), logCs = skew(logs);
  const out = [];
  methods.forEach(method => {
    const row = { method, label: { normal: 'Normal', lognormal: 'Log Normal', gumbel: 'Gumbel', logpearson: 'Log Pearson Tipe III' }[method], values: [] };
    periods.forEach(T => {
      let x, details = '';
      if (method === 'normal') {
        const kt = NORMAL_KT[T];
        if (kt === undefined) throw new Error(`Periode ${T} tahun tidak tersedia pada Tabel 6 Normal PPT.`);
        x = xMean + kt * xSd;
        details = `Kt=${kt.toFixed(2)}`;
      } else if (method === 'lognormal') {
        const kt = LOGNORMAL_KT[T];
        if (kt === undefined) throw new Error(`Periode ${T} tahun tidak tersedia pada Tabel 5 Log Normal PPT.`);
        const logXT = logMean + kt * logSd;
        x = Math.pow(10, logXT);
        details = `Kt=${kt.toFixed(2)}`;
      } else if (method === 'gumbel') {
        const yt = GUMBEL_YT[T];
        if (yt === undefined) throw new Error(`Periode ${T} tahun tidak tersedia pada Tabel 1 Gumbel PPT.`);
        const yn = gumbelLookup(GUMBEL_YN, n);
        const sn = gumbelLookup(GUMBEL_SN, n);
        x = xMean + (xSd / sn) * (yt - yn);
        details = `YT=${yt.toFixed(4)}; Yn=${yn.toFixed(4)}; Sn=${sn.toFixed(4)}`;
      } else if (method === 'logpearson') {
        const k = lp3K(logCs, T);
        const logXT = logMean + k * logSd;
        x = Math.pow(10, logXT);
        details = `Cs log=${logCs.toFixed(4)}; K=${k.toFixed(4)}`;
      }
      row.values.push({ T, x, details });
    });
    out.push(row);
  });
  return { out, stats: { xMean, xSd, xCs: skew(data), xCk: kurt(data), logMean, logSd, logCs } };
}

function process() {
  const data = parseData();
  latestData = data;
  if (data.length < 4) {
    $('input-info').textContent = 'Masukkan minimal 4 data angka positif.';
    $('error-msg').textContent = 'Data belum cukup. Masukkan minimal 4 data curah hujan.';
    return false;
  }
  const logs = data.map(log10);
  const st = { m: mean(data), s: sd(data), cs: skew(data), ck: kurt(data), lm: mean(logs), ls: sd(logs), lcs: skew(logs) };
  $('stat-count').textContent = data.length;
  $('stat-mean').textContent = fmt(st.m);
  $('p-mean').textContent = fmt(st.m);
  $('p-sd').textContent = fmt(st.s);
  $('p-cs').textContent = fmt(st.cs);
  $('p-ck').textContent = fmt(st.ck);
  $('p-logmean').textContent = fmt(st.lm);
  $('p-logsd').textContent = fmt(st.ls);
  $('p-logcs').textContent = fmt(st.lcs);
  $('input-info').textContent = `${data.length} data berhasil dibaca. Rentang: ${fmt(Math.min(...data))}–${fmt(Math.max(...data))} mm.`;
  $('error-msg').textContent = '';
  renderRAPS(data);
  return true;
}
// RAPS: diagnostik konsistensi data berurutan (terlama -> terbaru).
// Q/sqrt(n) dan R/sqrt(n) harus dibandingkan dengan tabel nilai kritis RAPS
// sesuai jumlah data dan taraf nyata yang dipakai dalam pedoman kuliah.
function calculateRAPS(data) {
  const n = data.length;
  const avg = mean(data);
  const standardDeviation = sd(data);
  if (n < 3 || !Number.isFinite(standardDeviation) || standardDeviation === 0) {
    return { valid: false, message: 'RAPS memerlukan minimal 3 data dan standar deviasi tidak nol.' };
  }
  let cumulative = 0;
  const partialSums = data.map(value => {
    cumulative += (value - avg) / standardDeviation;
    return cumulative;
  });
  const q = Math.max(...partialSums.map(value => Math.abs(value)));
  const range = Math.max(...partialSums) - Math.min(...partialSums);
  return { valid: true, n, avg, standardDeviation, qNorm: q / Math.sqrt(n), rNorm: range / Math.sqrt(n) };
}
function renderRAPS(data) {
  const result = calculateRAPS(data);
  if (!result.valid) {
    $('raps-body').innerHTML = `<tr><td colspan="6" class="empty">${result.message}</td></tr>`;
    $('raps-note').textContent = 'Periksa kembali data yang dimasukkan.';
    return;
  }
  $('raps-body').innerHTML = `<tr><td>${result.n}</td><td>${fmt(result.avg)}</td><td>${fmt(result.standardDeviation)}</td><td>${fmt(result.qNorm)}</td><td>${fmt(result.rNorm)}</td><td><span class="status na">Perlu dibandingkan dengan nilai kritis</span></td></tr>`;
  $('raps-note').textContent = 'Interpretasi: data harus dimasukkan berurutan dari tahun terlama ke terbaru. Bandingkan Q/√n dan R/√n dengan nilai kritis RAPS pada tabel/pedoman yang dipakai. Jika statistik hitung melampaui nilai kritis, data perlu diteliti lebih lanjut; jangan langsung menghapus atau mengoreksi data tanpa verifikasi stasiun.';
}

function drawTable(results, periods) {
  $('result-head').innerHTML = '<tr><th>Metode Distribusi</th>' + periods.map(t => `<th>${t} Tahun (mm)</th>`).join('') + '</tr>';
  $('result-body').innerHTML = results.map(r => `<tr><td><b>${r.label}</b></td>${r.values.map(v => `<td title="${v.details}">${fmt(v.x)}</td>`).join('')}</tr>`).join('');
}
function drawChart(results, periods) {
  const canvas = $('result-chart'), ctx = canvas.getContext('2d');
  const w = canvas.clientWidth || 700, h = 260, dpr = window.devicePixelRatio || 1;
  canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  if (!results.length) return;
  const vals = results.flatMap(r => r.values.map(v => v.x)).filter(Number.isFinite);
  const max = Math.max(...vals) * 1.12, min = Math.min(0, ...vals);
  const left = 58, right = 18, top = 25, bottom = 42, cw = w - left - right, ch = h - top - bottom;
  ctx.strokeStyle = '#e8eef3'; ctx.fillStyle = '#7a8b9a'; ctx.font = '10px DM Sans';
  for (let i = 0; i <= 4; i++) {
    const y = top + ch * i / 4;
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(w - right, y); ctx.stroke();
    ctx.fillText(fmt(max - (max - min) * i / 4), 4, y + 3);
  }
  const colors = ['#2476c7', '#16a085', '#e59b35', '#8b6ac8'];
  periods.forEach((t, i) => {
    const x = left + (periods.length === 1 ? cw / 2 : cw * i / (periods.length - 1));
    ctx.fillStyle = '#708294'; ctx.fillText(String(t), x - 4, h - 17);
  });
  results.forEach((r, ri) => {
    ctx.beginPath(); ctx.strokeStyle = colors[ri % colors.length]; ctx.lineWidth = 2.5;
    r.values.forEach((v, i) => {
      const x = left + (periods.length === 1 ? cw / 2 : cw * i / (periods.length - 1));
      const y = top + ch - (v.x - min) / (max - min || 1) * ch;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    r.values.forEach((v, i) => {
      const x = left + (periods.length === 1 ? cw / 2 : cw * i / (periods.length - 1));
      const y = top + ch - (v.x - min) / (max - min || 1) * ch;
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fillStyle = colors[ri % colors.length]; ctx.fill();
    });
  });
  let lx = left;
  results.forEach((r, i) => {
    ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(lx, 5, 9, 9);
    ctx.fillStyle = '#526779'; ctx.fillText(r.label, lx + 13, 14);
    lx += Math.min(185, ctx.measureText(r.label).width + 35);
  });
}

$('process-btn').addEventListener('click', process);
$('calculate-btn').addEventListener('click', () => {
  if (!process()) return;
  const methods = selected('method'), periods = selected('period').map(Number).sort((a, b) => a - b);
  if (!methods.length || !periods.length) { $('error-msg').textContent = 'Pilih minimal satu metode dan satu periode ulang.'; return; }
  try {
    const result = compute(latestData, methods, periods);
    latestResults = result.out; latestPeriods = periods;
    drawTable(result.out, periods); drawChart(result.out, periods);
    renderTests(goodnessTests(latestData, methods));
    $('error-msg').textContent = '';
    $('calculation-note') && ($('calculation-note').textContent = `Perhitungan berhasil. Cs log untuk Log Pearson III = ${fmt(result.stats.logCs)}.`);
  } catch (err) {
    $('error-msg').textContent = err.message;
    $('calculation-note') && ($('calculation-note').textContent = 'Periksa jumlah data, periode ulang, atau rentang Cs terhadap tabel pada PPT.');
  }
});
$('csv-btn').addEventListener('click', () => {
  if (!latestResults.length) { $('error-msg').textContent = 'Hitung hasil terlebih dahulu sebelum mengunduh CSV.'; return; }
  const rows = [['Metode', ...latestPeriods.map(t => `${t} tahun (mm)`)], ...latestResults.map(r => [r.label, ...r.values.map(v => v.x.toFixed(3))])];
  const csv = rows.map(row => row.join(';')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'hasil-perhitungan-raintech.csv'; a.click(); URL.revokeObjectURL(url);
});
window.addEventListener('resize', () => { if (latestResults.length) drawChart(latestResults, latestPeriods); });

// --- Goodness-of-fit tests: Smirnov-Kolmogorov and Chi-Kuadrat ---
function erf(x) {
  const sign = x < 0 ? -1 : 1; x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - 0.284496736)*t + 0.254829592)*t*Math.exp(-x*x);
  return sign * y;
}
function normCDF(z) { return 0.5 * (1 + erf(z / Math.sqrt(2))); }
function cdfForMethod(data, method) {
  const n = data.length, m = mean(data), s = sd(data), logs = data.map(log10), lm = mean(logs), ls = sd(logs), cs = skew(logs);
  if (method === 'normal') return x => normCDF((x-m)/s);
  if (method === 'lognormal') return x => x <= 0 ? 0 : normCDF((log10(x)-lm)/ls);
  if (method === 'gumbel') {
    const beta = s * Math.sqrt(6) / Math.PI, mu = m - 0.5772156649 * beta;
    return x => 1 - Math.exp(-Math.exp(-(x-mu)/beta));
  }
  // Log-Pearson III: approximate CDF on log10 rainfall using Cornish-Fisher skew adjustment.
  return x => {
    if (x <= 0) return 0;
    const z0 = (log10(x)-lm)/ls;
    const zAdj = z0 - (cs/6)*(z0*z0-1) + (cs*cs/36)*(z0*z0*z0-3*z0) - (cs*cs*cs/270)*(z0*z0*z0*z0-6*z0*z0+3);
    return Math.max(0, Math.min(1, normCDF(zAdj)));
  };
}
// Tabel nilai kritis Chi-Kuadrat (alpha = 5% / 0.05) untuk df 1..30 + pendekatan Wilson-Hilferty untuk df > 30
const CHI_CRIT_005 = {
  1: 3.841, 2: 5.991, 3: 7.815, 4: 9.488, 5: 11.070,
  6: 12.592, 7: 14.067, 8: 15.507, 9: 16.919, 10: 18.307,
  11: 19.675, 12: 21.026, 13: 22.362, 14: 23.685, 15: 24.996,
  16: 26.296, 17: 27.587, 18: 28.869, 19: 30.144, 20: 31.410,
  21: 32.671, 22: 33.924, 23: 35.172, 24: 36.415, 25: 37.652,
  26: 38.885, 27: 40.113, 28: 41.337, 29: 42.557, 30: 43.773
};
function chiCriticalApprox(df, alpha=0.05) {
  if (df <= 0) return NaN;
  if (CHI_CRIT_005[df] !== undefined) return CHI_CRIT_005[df];
  const z = 1.6448536269514722;
  return df * Math.pow(1 - 2/(9*df) + z*Math.sqrt(2/(9*df)), 3);
}
function goodnessTests(data, methods) {
  const n = data.length, sorted = [...data].sort((a,b)=>a-b), out=[];
  methods.forEach(method => {
    const cdf = cdfForMethod(data, method);
    let dmax=0;
    sorted.forEach((x,i)=>{
      const F=cdf(x), Fn1=(i+1)/n, Fn0=i/n;
      dmax=Math.max(dmax, Math.abs(F-Fn1), Math.abs(F-Fn0));
    });
    const dcrit=1.36/Math.sqrt(n);
    const ksStatus=dmax<=dcrit?'pass':'fail';

    // Jumlah kelas (k) ditentukan seragam berdasarkan rumus Sturges: k = 1 + 3.322 * log10(n),
    // dengan minimum k = 5 kelas agar df = k - 1 - p selalu positif (>= 1) untuk semua distribusi.
    // Karena p = 2 (Normal, Log Normal, Gumbel) dan p = 3 (Log Pearson Tipe III),
    // maka df dan nilai χ² kritis berbeda sesuai parameter tiap distribusi.
    const parameterCount = method === 'logpearson' ? 3 : 2;
    const sturgesK = Math.round(1 + 3.322 * log10(n));
    const k = Math.max(5, sturgesK);
    const expected = n / k;
    const counts = Array(k).fill(0);
    sorted.forEach(x => {
      const F = Math.max(0, Math.min(0.999999999, cdf(x)));
      const idx = Math.min(k - 1, Math.floor(F * k));
      counts[idx]++;
    });
    const chi = counts.reduce((acc, obs) => acc + (obs - expected) ** 2 / expected, 0);
    const df = k - 1 - parameterCount;
    const chiCrit = chiCriticalApprox(df);
    const chiStatus = chi <= chiCrit ? 'pass' : 'fail';
    const minN = 5 * k;
    const feNote = expected >= 5
      ? `Fe = ${fmt(expected)} (memenuhi syarat Fe ≥ 5)`
      : `Fe = ${fmt(expected)} (< 5 karena n = ${n}, disarankan n ≥ ${minN} agar Fe ≥ 5)`;
    const diagnostic = `χ² hitung = ${fmt(chi)} ${chi <= chiCrit ? '≤' : '>'} χ² kritis = ${fmt(chiCrit)} (k = ${k} kelas, p = ${parameterCount}, df = ${df}, ${feNote}) → ${chiStatus === 'pass' ? 'Lolos' : 'Tidak Lolos'}.`;
    out.push({
      method,
      label: {normal:'Normal',lognormal:'Log Normal',gumbel:'Gumbel',logpearson:'Log Pearson Tipe III'}[method],
      dmax, dcrit, ksStatus,
      chi, classes: k, expected, df, chiCrit, chiStatus,
      counts, parameterCount, minN, diagnostic
    });
  });
  return out;
}
function statusBadge(status){return status==='pass'?'<span class="status pass">Lolos</span>':status==='fail'?'<span class="status fail">Tidak Lolos</span>':'<span class="status na">Belum bisa diuji</span>';}
function renderTests(testRows){
  $('ks-body').innerHTML=testRows.map(r=>`<tr><td>${r.label}</td><td>${fmt(r.dmax)}</td><td>${fmt(r.dcrit)}</td><td>${statusBadge(r.ksStatus)}</td></tr>`).join('');
  $('chi-body').innerHTML=testRows.map(r=>`<tr><td>${r.label}</td><td>${fmt(r.chi)}</td><td>${r.classes}</td><td>${fmt(r.expected)}</td><td>${r.df}</td><td>${fmt(r.chiCrit)}</td><td>${statusBadge(r.chiStatus)}</td></tr>`).join('');
  const both=testRows.filter(r=>r.ksStatus==='pass'&&r.chiStatus==='pass');
  const one=testRows.filter(r=>(r.ksStatus==='pass'||r.chiStatus==='pass')&&!(r.ksStatus==='pass'&&r.chiStatus==='pass'));
  const failed=testRows.filter(r=>r.ksStatus==='fail'&&r.chiStatus==='fail');

  // Tentukan distribusi terbaik secara otomatis (prioritas: lolos kedua uji -> lolos salah satu uji -> selisih terkecil dari nilai kritis)
  let bestCandidate = null;
  let conclusionText = '';
  if (both.length) {
    bestCandidate = [...both].sort((a, b) => (a.dmax / a.dcrit + a.chi / a.chiCrit) - (b.dmax / b.dcrit + b.chi / b.chiCrit))[0];
    conclusionText = `Distribusi yang <strong>direkomendasikan</strong> untuk digunakan dalam perhitungan curah hujan rencana adalah <strong>${bestCandidate.label}</strong> karena lolos kedua uji kecocokan (Smirnov–Kolmogorov dan Chi-Kuadrat) dengan rasio penyimpangan terkecil.`;
  } else if (one.length) {
    bestCandidate = [...one].sort((a, b) => (a.dmax / a.dcrit + a.chi / a.chiCrit) - (b.dmax / b.dcrit + b.chi / b.chiCrit))[0];
    const passedTestName = bestCandidate.ksStatus === 'pass' ? 'Smirnov–Kolmogorov (K-S)' : 'Chi-Kuadrat (χ²)';
    conclusionText = `Tidak ada distribusi yang lolos kedua uji sekaligus. Sebagai alternatif terbaik, distribusi <strong>${bestCandidate.label}</strong> dapat dipertimbangkan karena lolos uji <strong>${passedTestName}</strong>.`;
  } else if (testRows.length) {
    bestCandidate = [...testRows].sort((a, b) => (a.dmax / a.dcrit + a.chi / a.chiCrit) - (b.dmax / b.dcrit + b.chi / b.chiCrit))[0];
    conclusionText = `Semua metode yang diuji <strong>tidak lolos</strong> uji K-S maupun Chi-Kuadrat pada α = 5%. Periksa kembali kualitas/konsistensi data curah hujan atau gunakan distribusi dengan penyimpangan relatif paling kecil yaitu <strong>${bestCandidate.label}</strong>.`;
  }

  let html = `<div style="margin-bottom:12px;padding:12px 14px;border-radius:8px;background:#edf5fc;border-left:4px solid #2476c7;color:#152d43;"><strong>Kesimpulan Akhir:</strong><br>${conclusionText}</div>`;
  html += '<strong>Ringkasan Status Kelayakan Distribusi:</strong><ul>';
  if(both.length) html+=`<li><strong>Lolos kedua uji (K-S & Chi-Kuadrat):</strong> ${both.map(r=>r.label).join(', ')}.</li>`;
  else html+='<li><strong>Lolos kedua uji (K-S & Chi-Kuadrat):</strong> Tidak ada.</li>';
  if(one.length) html+=`<li><strong>Lolos salah satu uji:</strong> ${one.map(r=>`${r.label} (${r.ksStatus==='pass'?'Lolos K-S':'Lolos Chi-Kuadrat'})`).join(', ')}.</li>`;
  if(failed.length) html+=`<li><strong>Tidak lolos kedua uji:</strong> ${failed.map(r=>r.label).join(', ')}.</li>`;
  html+='</ul><strong>Rincian Hasil Uji Chi-Kuadrat (χ²):</strong><ul>'+testRows.map(r=>`<li><strong>${r.label}:</strong> ${r.diagnostic}</li>`).join('')+'</ul>';
  $('recommendation').classList.remove('empty'); $('recommendation').innerHTML=html;
}
