// Figure degli oggetti di Ultima Online (Art.mul / Artidx.mul) in PNG, col colore (Hues.mul) se serve.
// Usato da genera-crafting.js. Solo lettura dei file del client.
const fs = require('fs'), zlib = require('zlib'), path = require('path');

function crea(cartellaUO) {
	const idx = fs.readFileSync(path.join(cartellaUO, 'Artidx.mul'));
	const mul = fs.readFileSync(path.join(cartellaUO, 'Art.mul'));
	const hues = fs.readFileSync(path.join(cartellaUO, 'Hues.mul'));

	// Hues.mul: blocchi da 4 + 8 x 88 byte; ogni voce 32 colori, inizio, fine, 20 caratteri di nome.
	function tabellaColore(hue) {
		const h = (hue & 0x3fff) - 1;
		if (h < 0) return null;
		const blocco = Math.floor(h / 8), voce = h % 8;
		const o = blocco * 708 + 4 + voce * 88;
		if (o + 64 > hues.length) return null;
		const t = [];
		for (let i = 0; i < 32; i++) t.push(hues.readUInt16LE(o + i * 2));
		return t;
	}

	// Colore 1555 -> [r, g, b]
	const rgb = c => [((c >> 10) & 31) * 255 / 31, ((c >> 5) & 31) * 255 / 31, (c & 31) * 255 / 31].map(Math.round);

	function colore(hue) {
		const t = tabellaColore(hue);
		if (!t) return null;
		const [r, g, b] = rgb(t[24] || t[16]);
		return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
	}

	// Oggetto statico id (0..0x3fff): restituisce {w, h, px RGBA} o null.
	function figura(id, hue) {
		const e = (id + 0x4000) * 12;
		if (e + 12 > idx.length) return null;
		const o = idx.readInt32LE(e), l = idx.readInt32LE(e + 4);
		if (o < 0 || l <= 0 || o + 8 > mul.length) return null;
		const w = mul.readUInt16LE(o + 4), h = mul.readUInt16LE(o + 6);
		if (!w || !h || w > 1024 || h > 1024) return null;
		const tab = hue ? tabellaColore(hue) : null;
		const px = Buffer.alloc(w * h * 4);
		const lookup = o + 8;
		const inizio = lookup + h * 2;
		for (let y = 0; y < h; y++) {
			let p = inizio + mul.readUInt16LE(lookup + y * 2) * 2;
			let x = 0;
			for (let giri = 0; giri < 2048; giri++) {
				if (p + 4 > o + l) break;
				const xoff = mul.readUInt16LE(p), run = mul.readUInt16LE(p + 2);
				p += 4;
				if (xoff + run === 0) break;
				x += xoff;
				for (let k = 0; k < run; k++, x++, p += 2) {
					if (x >= w) continue;
					let c = mul.readUInt16LE(p) & 0x7fff;
					if (tab) c = tab[(c >> 10) & 31];
					const [r, g, b] = rgb(c);
					const i = (y * w + x) * 4;
					px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
				}
			}
		}
		return { w, h, px };
	}

	return { figura, colore };
}

function crc(b) {
	let c; const t = [];
	for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
	c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0;
}
function pezzo(tipo, dati) {
	const l = Buffer.alloc(4); l.writeUInt32BE(dati.length);
	const td = Buffer.concat([Buffer.from(tipo), dati]);
	const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
	return Buffer.concat([l, td, c]);
}
// Ritaglia i bordi trasparenti e scrive il PNG.
function png(f) {
	let x0 = f.w, y0 = f.h, x1 = -1, y1 = -1;
	for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.px[(y * f.w + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
	if (x1 < 0) return null;
	const w = x1 - x0 + 1, h = y1 - y0 + 1;
	const raw = Buffer.alloc((w * 4 + 1) * h);
	for (let y = 0; y < h; y++) f.px.copy(raw, y * (w * 4 + 1) + 1, ((y + y0) * f.w + x0) * 4, ((y + y0) * f.w + x1 + 1) * 4);
	const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
	return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pezzo('IHDR', ih), pezzo('IDAT', zlib.deflateSync(raw, { level: 9 })), pezzo('IEND', Buffer.alloc(0))]);
}

module.exports = { crea, png };
