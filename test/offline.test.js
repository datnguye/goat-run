const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const files = ['index.html', ...fs.readdirSync(path.join(root, 'src'), { recursive: true })
  .map((f) => `src/${f.split(path.sep).join('/')}`)
  .filter((f) => fs.statSync(path.join(root, f)).isFile())];

// [a line that must be caught, the pattern that catches it], at least one per banned item.
const network = [
  ['"https://example.com/a.js"', /https?:/],
  ['src="//example.com/a.js"', /["'(]\/\//],
  ['<script src=//example.com/a.js>', /\b(src|href|action)\s*=\s*\/\//i],
  ['fetch(url)', /\bfetch(Later)?\b/],
  ['fetch?.(url)', /\bfetch(Later)?\b/],
  ['const get = window.fetch;', /\bfetch(Later)?\b/],
  ['fetchLater(url)', /\bfetch(Later)?\b/],
  ['new XMLHttpRequest()', /XMLHttpRequest/],
  ['new WebSocket(url)', /WebSocket/],
  ['navigator.sendBeacon(url)', /sendBeacon/],
  ['new EventSource(url)', /EventSource/],
  ['@import "a.css";', /@import/],
  ['<script type="module">', /type=["']module/],
  ["  import a from './a.js';", /^\s*import\s/m],
  ["await import('./a.js')", /\bimport\s*\(/],
  ["importScripts('a.js')", /importScripts/],
  ['new WebTransport(url)', /WebTransport/],
  ['new RTCPeerConnection()', /RTCPeerConnection/],
  ['new Image().src = url', /new\s+Image\b/],
  ['<img src="a.png">', /<img\b/i],
  ['<iframe src="a.html">', /<iframe\b/i],
  ['<form action="a">', /<form\b/i],
];
const audioFiles = [
  ['<audio src="a">', /<audio\b/i],
  ['new Audio("a")', /new\s+Audio\b/],
  ['context.decodeAudioData(bytes)', /decodeAudioData/],
  ['"theme.mp3"', /\.(mp3|wav|ogg|oga|m4a|aac|flac|opus|mid|midi)(\?[^'"`\n]*)?['"`]/i],
];
const otherStorage = [
  ['document.cookie = "a=1"', /cookie/i],
  ['sessionStorage.setItem("a", 1)', /sessionStorage/],
  ['indexedDB.open("a")', /indexedDB/],
  ['openDatabase("a")', /openDatabase/],
  ['caches.open("a")', /\bcaches\b/],
  ['caches?.open("a")', /\bcaches\b/],
  ['window.caches["open"]("a")', /\bcaches\b/],
  ['new CacheStorage()', /CacheStorage/],
  ['navigator.serviceWorker.register("a.js")', /serviceWorker/],
  ['navigator.storage.persist()', /navigator\s*\??\.\s*storage/],
  ['navigator?.storage.persist()', /navigator\s*\??\.\s*storage/],
  ['window.sharedStorage.set("a", 1)', /sharedStorage/],
  ['window.webkitRequestFileSystem(0, 1, ok)', /requestFileSystem/i],
  ['window.showSaveFilePicker()', /showSaveFilePicker/],
  ['handle.createWritable()', /createWritable/],
];
const local = ['window.localStorage.setItem("a", 1)', /localStorage/];
const STORE = 'src/storage.js';

test('each banned pattern catches its sample line', () => {
  for (const [sample, pattern] of [...network, ...audioFiles, ...otherStorage, local]) assert.match(sample, pattern);
});

test('no remote URLs, network calls or module scripts', () => {
  for (const f of [...files, 'style.css']) {
    for (const [, pattern] of network) assert.doesNotMatch(read(f), pattern, f);
  }
});

test('no audio files or recorded sound', () => {
  for (const f of files) {
    for (const [, pattern] of audioFiles) assert.doesNotMatch(read(f), pattern, f);
  }
});

test('no storage other than localStorage', () => {
  for (const f of files) {
    for (const [, pattern] of otherStorage) assert.doesNotMatch(read(f), pattern, f);
  }
});

test('only src/storage.js touches localStorage, so no key can skip the prefix', () => {
  assert.ok(files.includes(STORE));
  for (const f of files) if (f !== STORE) assert.doesNotMatch(read(f), local[1], f);
});

test('every file index.html references exists', () => {
  const refs = [...read('index.html').matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 6);
  for (const r of refs.filter((ref) => !ref.startsWith('data:'))) assert.ok(fs.existsSync(path.join(root, r)), r);
});

test('the icon is embedded', () => {
  const icons = read('index.html').match(/<link\b[^>]*\brel="icon"[^>]*>/g) || [];
  assert.equal(icons.length, 1);
  const data = icons[0].match(/\bhref="data:image\/png;base64,([A-Za-z0-9+/]+=*)"/);
  assert.ok(data, 'href is a base64 PNG data URI');
  assert.deepEqual([...Buffer.from(data[1], 'base64').subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
});
