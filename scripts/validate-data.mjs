#!/usr/bin/env node
/*
  Validator ringan untuk data portofolio v2.
  Jalankan dari root repositori: node scripts/validate-data.mjs

  Skrip ini tanpa dependensi eksternal dan hanya memeriksa:
  - struktur JSON proyek & keahlian,
  - konsistensi enum, tanggal, ID, dan field bilingual,
  - keberadaan aset lokal yang dirujuk data,
  - beberapa berkas inti situs.
*/

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];
const ok = [];

function fail(message) { errors.push(message); }
function warn(message) { warnings.push(message); }
function pass(message) { ok.push(message); }

function readJson(relativePath) {
  const full = path.join(ROOT, relativePath);
  if (!fs.existsSync(full)) {
    fail(`Berkas tidak ditemukan: ${relativePath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (error) {
    fail(`JSON tidak valid pada ${relativePath}: ${error.message}`);
    return null;
  }
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function isLocalAsset(value) {
  return typeof value === 'string'
    && value.startsWith('assets/')
    && !value.includes('..')
    && !value.includes('\\');
}

function checkAssetReference(value, context) {
  if (!isNonEmptyString(value)) return;
  if (/^(https?:)?\/\//i.test(value) || /^(mailto|tel):/i.test(value)) return;
  if (value.startsWith('data:')) {
    fail(`${context}: data URI tidak boleh dipakai untuk aset besar (${value.slice(0, 40)}...)`);
    return;
  }
  if (!isLocalAsset(value)) {
    fail(`${context}: path aset tidak aman/asing: ${value}`);
    return;
  }
  const full = path.join(ROOT, value);
  if (!fs.existsSync(full)) fail(`${context}: aset tidak ditemukan: ${value}`);
}

const CATEGORIES = new Set(['design', '3ddesign', 'web', 'mobile', 'video', 'photo']);
const MEDIA_TYPES = new Set(['image', 'video', 'youtube', 'drive', 'instagram']);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const projects = readJson('data/portfolio-data.json');
const skills = readJson('data/skills-data.json');

if (Array.isArray(projects)) {
  pass(`portfolio-data.json berisi ${projects.length} proyek`);
  const ids = new Set();
  const dates = [];

  projects.forEach((project, index) => {
    const ctx = `Proyek #${index + 1}${project?.id ? ` (${project.id})` : ''}`;
    if (!project || typeof project !== 'object') {
      fail(`${ctx}: bukan objek`);
      return;
    }

    if (!isNonEmptyString(project.id)) fail(`${ctx}: id kosong`);
    else if (!SLUG_RE.test(project.id)) fail(`${ctx}: id harus slug lowercase (${project.id})`);
    else if (ids.has(project.id)) fail(`${ctx}: id duplikat`);
    else ids.add(project.id);

    for (const field of ['title_en', 'title_id', 'desc_en', 'desc_id']) {
      if (!isNonEmptyString(project[field])) fail(`${ctx}: ${field} wajib diisi`);
    }

    for (const field of ['detailed_desc_en', 'detailed_desc_id']) {
      if (project[field] != null && typeof project[field] !== 'string') {
        fail(`${ctx}: ${field} harus berupa string bila ada`);
      }
    }

    if (!DATE_RE.test(project.date || '')) fail(`${ctx}: date harus YYYY-MM-DD`);
    else {
      const date = new Date(`${project.date}T00:00:00Z`);
      if (Number.isNaN(date.getTime())) fail(`${ctx}: date tidak valid`);
      dates.push(project.date);
    }

    if (!Array.isArray(project.categories) || project.categories.length === 0) {
      fail(`${ctx}: categories harus array dan minimal satu`);
    } else {
      project.categories.forEach((category) => {
        if (!CATEGORIES.has(category)) fail(`${ctx}: kategori tidak dikenal "${category}"`);
      });
      if (new Set(project.categories).size !== project.categories.length) {
        warn(`${ctx}: kategori duplikat`);
      }
    }

    if (!MEDIA_TYPES.has(project.media_type)) fail(`${ctx}: media_type tidak dikenal "${project.media_type}"`);

    if (typeof project.featured !== 'boolean') warn(`${ctx}: featured sebaiknya boolean`);

    for (const field of ['tools', 'tags', 'gallery']) {
      if (project[field] != null && !Array.isArray(project[field])) {
        fail(`${ctx}: ${field} harus array`);
      }
    }

    (project.tools || []).forEach((tool, i) => {
      if (!isNonEmptyString(tool)) fail(`${ctx}: tools[${i}] kosong`);
    });
    (project.tags || []).forEach((tag, i) => {
      if (!isNonEmptyString(tag)) fail(`${ctx}: tags[${i}] kosong`);
    });

    checkAssetReference(project.thumbnail, `${ctx} thumbnail`);

    const media = project.media_url;
    if (!isNonEmptyString(media)) {
      fail(`${ctx}: media_url kosong`);
    } else if (project.media_type === 'image') {
      checkAssetReference(media, `${ctx} media_url`);
    } else if (project.media_type === 'video' && isLocalAsset(media)) {
      checkAssetReference(media, `${ctx} video lokal`);
    } else if (!isHttpUrl(media)) {
      fail(`${ctx}: media_url untuk ${project.media_type} harus URL http(s) atau path video lokal assets/...`);
    } else if (project.media_type === 'youtube' && !/(youtube\.com|youtu\.be)/i.test(media)) {
      fail(`${ctx}: URL YouTube tidak valid`);
    } else if (project.media_type === 'drive' && !/(drive\.google\.com|docs\.google\.com)/i.test(media)) {
      fail(`${ctx}: URL Drive tidak valid`);
    } else if (project.media_type === 'instagram' && !/instagram\.com/i.test(media)) {
      fail(`${ctx}: URL Instagram tidak valid`);
    }

    if (project.project_url) {
      if (!isHttpUrl(project.project_url)) fail(`${ctx}: project_url harus http(s)`);
    }

    (project.gallery || []).forEach((image, i) => {
      checkAssetReference(image, `${ctx} gallery[${i}]`);
    });
  });

  const sorted = [...dates].sort((a, b) => b.localeCompare(a));
  if (dates.length && JSON.stringify(dates) !== JSON.stringify(sorted)) {
    warn('Urutan proyek pada JSON belum berdasarkan tanggal terbaru; frontend tetap mengurutkan, namun admin sebaiknya menyimpan terurut.');
  }

  const featured = projects.filter((p) => p.featured).length;
  if (featured < 5) warn(`Jumlah proyek unggulan ${featured}; desain bento menampilkan hingga 5.`);
  if (featured > 5) warn(`Jumlah proyek unggulan ${featured}; bento utama menampilkan 5 pertama.`);
}

if (Array.isArray(skills)) {
  pass(`skills-data.json berisi ${skills.length} kategori`);
  const skillIds = new Set();
  skills.forEach((category, index) => {
    const ctx = `Kategori skill #${index + 1}${category?.id ? ` (${category.id})` : ''}`;
    if (!category || typeof category !== 'object') return fail(`${ctx}: bukan objek`);
    if (!isNonEmptyString(category.id)) fail(`${ctx}: id kosong`);
    else if (skillIds.has(category.id)) fail(`${ctx}: id duplikat`);
    else skillIds.add(category.id);
    for (const field of ['title_en', 'title_id', 'icon']) {
      if (!isNonEmptyString(category[field])) fail(`${ctx}: ${field} wajib diisi`);
    }
    if (!Array.isArray(category.items)) fail(`${ctx}: items harus array`);
    else category.items.forEach((item, i) => {
      if (!isNonEmptyString(item?.name)) fail(`${ctx}: items[${i}].name kosong`);
      if (item?.level !== undefined) {
        const level = Number(item.level);
        if (!Number.isFinite(level) || level < 0 || level > 100) fail(`${ctx}: items[${i}].level, bila ada, harus 0–100`);
      }
    });
  });
}

const coreFiles = [
  'index.html',
  'index-id.html',
  '404.html',
  'admin.html',
  'assets/css/main.css',
  'assets/css/admin.css',
  'assets/js/main.js',
  'assets/js/admin.js',
  'assets/js/i18n.js',
  'assets/js/analytics.js',
  'assets/img/profile.webp',
  'assets/img/og-image.jpg',
  'assets/img/favicon2.png',
  'robots.txt',
  'sitemap.xml',
  'firestore.rules'
];

for (const file of coreFiles) {
  if (!fs.existsSync(path.join(ROOT, file))) fail(`Berkas inti hilang: ${file}`);
}

function stripUrlFragment(value) {
  return value.split('#')[0].split('?')[0];
}

function checkLocalReference(rawReference, sourceFile) {
  let ref = String(rawReference || '').trim();
  if (!ref || ref.startsWith('#') || ref.startsWith('data:') || ref.startsWith('mailto:') || ref.startsWith('tel:') || ref.startsWith('javascript:')) return;
  if (/^(https?:)?\/\//i.test(ref)) return;

  ref = stripUrlFragment(ref);
  if (!ref) return;

  let resolved;
  if (ref.startsWith('/')) {
    resolved = path.join(ROOT, ref.replace(/^\/+/, ''));
  } else {
    resolved = path.resolve(path.dirname(sourceFile), ref);
  }

  if (!resolved.startsWith(ROOT)) {
    fail(`Referensi keluar dari repositori pada ${path.relative(ROOT, sourceFile)}: ${rawReference}`);
    return;
  }
  if (!fs.existsSync(resolved)) {
    fail(`Referensi lokal hilang pada ${path.relative(ROOT, sourceFile)}: ${rawReference}`);
  }
}

function scanHtmlReferences(relativeFile) {
  const full = path.join(ROOT, relativeFile);
  if (!fs.existsSync(full)) return;
  const html = fs.readFileSync(full, 'utf8');
  const references = [
    ...html.matchAll(/\b(?:href|src)\s*=\s*"([^"]+)"/gi),
    ...html.matchAll(/\b(?:href|src)\s*=\s*'([^']+)'/gi)
  ].map((match) => match[1]);
  references.forEach((ref) => checkLocalReference(ref, full));
}

function scanCssReferences(relativeFile) {
  const full = path.join(ROOT, relativeFile);
  if (!fs.existsSync(full)) return;
  const css = fs.readFileSync(full, 'utf8');
  const references = [...css.matchAll(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi)].map((match) => match[2]);
  references.forEach((ref) => checkLocalReference(ref, full));
}

['index.html', 'index-id.html', '404.html', 'admin.html'].forEach(scanHtmlReferences);
['assets/css/main.css', 'assets/css/admin.css', 'assets/vendor/bootstrap-icons/bootstrap-icons.min.css'].forEach(scanCssReferences);
pass('Referensi lokal HTML/CSS diperiksa');

const portfolioDir = path.join(ROOT, 'assets/img/portfolio');
if (fs.existsSync(portfolioDir)) {
  const files = fs.readdirSync(portfolioDir).filter((name) => !name.startsWith('.'));
  const webp = files.filter((name) => name.endsWith('.webp')).length;
  const oldImages = files.filter((name) => /\.(png|jpe?g)$/i.test(name)).length;
  pass(`Folder portfolio: ${files.length} berkas (${webp} WebP, ${oldImages} gambar lama)`);
  if (oldImages > 0) warn(`Masih ada ${oldImages} PNG/JPG lama di assets/img/portfolio. Hapus setelah yakin tidak dirujuk.`);
}

console.log('\n=== Validasi Data Portofolio ===');
ok.forEach((message) => console.log(`  ✓ ${message}`));
warnings.forEach((message) => console.warn(`  ⚠ ${message}`));
errors.forEach((message) => console.error(`  ✗ ${message}`));
console.log(`\nHasil: ${errors.length} error, ${warnings.length} peringatan, ${ok.length} pemeriksaan lolos.`);

if (errors.length) process.exit(1);
