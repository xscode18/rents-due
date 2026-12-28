// Tiny local server. Anyone on the same Wi-Fi can open the game.
// To keep it to this computer only, change HOST to '127.0.0.1'.
const dgram = require('dgram');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const HOST = '0.0.0.0';
const PORT = 4173; // changing this hides old saves, because browsers keep saves per address
const URL_ = `http://localhost:${PORT}`;
const FILES = {
  '/': 'index.html', '/index.html': 'index.html', '/theme.css': 'theme.css', '/style.css': 'style.css', '/map.css': 'map.css', '/retro.css': 'retro.css', '/fonts/lilita-one.woff2': 'fonts/lilita-one.woff2', '/fonts/nunito.woff2': 'fonts/nunito.woff2', '/data.js': 'data.js', '/game.js': 'game.js', '/market.js': 'market.js', '/offers.js': 'offers.js', '/awards.js': 'awards.js', '/ai.js': 'ai.js', '/fx.js': 'fx.js',
  '/art.js': 'art.js', '/pictures.js': 'pictures.js', '/people.js': 'people.js', '/town.js': 'town.js', '/frames.js': 'frames.js', '/rooms.js': 'rooms.js', '/sound.js': 'sound.js', '/ui.js': 'ui.js',
};
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };

// Finds this computer's address on the Wi-Fi, which can change. Nothing is sent: this only asks Windows which address it would use.
function showWifiLink() {
  const probe = dgram.createSocket('udp4');
  probe.on('error', () => { console.log('  No Wi-Fi link: this computer looks offline.\n'); probe.close(); });
  probe.connect(53, '1.1.1.1', () => { console.log(`  On another computer on the same Wi-Fi: http://${probe.address().address}:${PORT}\n`); probe.close(); });
}

const openBrowser = () => { if (process.argv.includes('--open')) spawn('cmd', ['/c', 'start', '""', URL_], { windowsVerbatimArguments: true, stdio: 'ignore' }); };

const server = http.createServer((req, res) => {
  const file = FILES[req.url.split('?')[0]];
  if (!file) { res.writeHead(404); res.end('Not found'); return; }
  fs.readFile(path.join(__dirname, file), (err, body) => {
    if (err) { res.writeHead(500); res.end(`Could not read ${file}`); return; }
    res.writeHead(200, { 'Content-Type': file.endsWith('.woff2') ? TYPES['.woff2'] : `${TYPES[path.extname(file)]}; charset=utf-8`, 'Cache-Control': 'no-store', 'X-Game': 'rents-due' });
    res.end(body);
  });
});

server.on('error', err => {
  if (err.code !== 'EADDRINUSE') { console.error(err.message); process.exit(1); }
  http.get(`http://127.0.0.1:${PORT}/`, res => {
    if (res.headers['x-game'] === 'rents-due') { console.log('Rent\'s Due is already running. Opening it.'); openBrowser(); setTimeout(() => process.exit(0), 1000); }
    else { console.error(`Another program is using port ${PORT}. Close it, then try again.`); process.exit(1); }
  }).on('error', () => { console.error(`Port ${PORT} is busy. Close the other program, then try again.`); process.exit(1); });
});

server.listen(PORT, HOST, () => {
  console.log(`\n  RENT'S DUE is running at ${URL_}\n  Close this window to stop the game.\n`);
  if (HOST !== '127.0.0.1') showWifiLink();
  openBrowser();
});
