import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.join(process.cwd(), 'apps/analytic-universe/data');
const outDir = path.join(process.cwd(), 'public/data');

fs.mkdirSync(outDir, { recursive: true });

const readLines = (file) =>
  fs.readFileSync(path.join(dataDir, file), 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

const parseWS = (file, cols) =>
  readLines(file).map((line) => {
    const values = line.split(/\s+/).map(Number);
    const obj = {};
    cols.forEach((c, i) => {
      obj[c] = values[i];
    });
    return obj;
  });

const parseCSV = (file, cols) =>
  readLines(file).map((line) => {
    const values = line.split(',').map((v) => Number(v.trim()));
    const obj = {};
    cols.forEach((c, i) => {
      obj[c] = values[i];
    });
    return obj;
  });

const hRatio = 0.6777 / 0.678;

const moustakasRaw = parseWS('moustakas_z0.01_z0.20.smf', ['LogM_low', 'LogM_high', 'ND', 'err_plus', 'err_min']);
const moustakas = moustakasRaw.map((d) => ({
  x: 10 ** (((d.LogM_low + d.LogM_high) / 2) + 2 * Math.log10(hRatio)),
  y: d.ND * hRatio ** 3,
  err_plus: d.err_plus * hRatio ** 3,
  err_min: d.err_min * hRatio ** 3,
}));

const baldryRaw = parseWS('baldry_z0.002_z0.06.smf', ['LogM_low', 'LogM_high', 'ND', 'err_plus', 'err_min']);
const baldry = baldryRaw.map((d) => ({
  x: 10 ** (((d.LogM_low + d.LogM_high) / 2) + 0.1 + 2 * Math.log10(hRatio)),
  y: d.ND * hRatio ** 3,
  err_plus: d.err_plus * hRatio ** 3,
  err_min: d.err_min * hRatio ** 3,
}));

const gilbankRaw = parseCSV('GB_2010.csv', ['x', 'y', 'err_min', 'err_plus']);
const gilbank = gilbankRaw.map((d) => ({
  x: d.x,
  y: d.y,
  err_plus: d.err_plus,
  err_min: d.err_min,
}));

const cosmicTimeFromScaleFactor = (hubbleH, omegaLambda, scaleFactor) => {
  const hGyrInv = (100 * hubbleH) / 977.8;
  if (omegaLambda === 0) {
    return (1 / hGyrInv) * (2 / 3) * scaleFactor ** 1.5;
  }
  const omegaM = 1 - omegaLambda;
  const numerator =
    omegaLambda ** 0.5 * scaleFactor ** 1.5 +
    Math.sqrt(omegaLambda * scaleFactor ** 3 + omegaM);
  const denominator = omegaM ** 0.5;
  return (1 / hGyrInv) * (2 / 3) * omegaLambda ** -0.5 * Math.log(numerator / denominator);
};

const csfrRaw = parseWS('csfrs_new.dat', ['z', 'LogCSFR', 'err_plus', 'err_min']);
const csfr = csfrRaw.map((d) => {
  const scaleFactor = 1 / (1 + d.z);
  const t = cosmicTimeFromScaleFactor(0.7, 0.73, scaleFactor);
  const logCSFR = d.LogCSFR - Math.log10(0.7 / 0.6777);
  const y = 10 ** logCSFR;
  return {
    x: t,
    y,
    err_plus: y * d.err_plus * Math.log(10),
    err_min: y * d.err_min * Math.log(10),
  };
});

fs.writeFileSync(path.join(outDir, 'moustakas_smf.json'), JSON.stringify(moustakas));
fs.writeFileSync(path.join(outDir, 'baldry_smf.json'), JSON.stringify(baldry));
fs.writeFileSync(path.join(outDir, 'gilbank_ssfr.json'), JSON.stringify(gilbank));
fs.writeFileSync(path.join(outDir, 'csfr_observed.json'), JSON.stringify(csfr));

console.log('Wrote JSON files to public/data');
