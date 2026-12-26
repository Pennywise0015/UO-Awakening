// Personaggi vestiti come nel paperdoll del gioco (Gumpart.mul + Tiledata.mul + Hues.mul), su sfondo trasparente.
// Solo lettura dei file del client. Un pezzo = {id: oggetto, hue: colore}; l'ordine lo decide lo strato.
const fs = require('fs'), path = require('path');
function crea(UO) {
	const L = n => fs.readFileSync(path.join(UO, n));
	const idx = L('Gumpidx.mul'), mul = L('Gumpart.mul'), hues = L('Hues.mul'), td = L('Tiledata.mul');
	const def = new Map();
	for (const r of L('Gump.def').toString('latin1').split(/\r?\n/)) { const m = r.match(/^\s*(\d+)\s*\{\s*(\d+)[^}]*\}\s*(\d+)/); if (m) def.set(+m[1], [+m[2], +m[3]]); }
	const tab = hue => { const h = (hue & 0x3fff) - 1; if (h < 0) return null; const o = (h >> 3) * 708 + 4 + (h & 7) * 88; return o + 64 > hues.length ? null : Array.from({ length: 32 }, (_, i) => hues.readUInt16LE(o + i * 2)); };
	const oggetto = id => { const o = 428032 + (id >> 5) * 1188 + 4 + (id & 31) * 37; return { flags: td.readUInt32LE(o), strato: td[o + 5], anim: td.readUInt16LE(o + 10), nome: td.toString('latin1', o + 17, o + 37).replace(/\0.*$/, '') }; };
	const c8 = c => [((c >> 10) & 31) * 255 / 31, ((c >> 5) & 31) * 255 / 31, (c & 31) * 255 / 31].map(Math.round);
	function gump(n) {
		const o = idx.readInt32LE(n * 12), l = idx.readInt32LE(n * 12 + 4), x = idx.readUInt32LE(n * 12 + 8); if (o < 0 || l <= 0) return null;
		return { o, l, w: x >>> 16, h: x & 0xffff };
	}
	function disegna(px, W, H, n, hue, parziale) {
		let g = gump(n); if (!g && def.has(n)) { const [a, b] = def.get(n); g = gump(a); if (b && !hue) hue = b; } if (!g) return false;
		const t = hue ? tab(hue) : null;
		for (let y = 0; y < Math.min(g.h, H); y++) {
			let p = g.o + mul.readUInt32LE(g.o + y * 4) * 4, x = 0;
			while (x < g.w) {
				let c = mul.readUInt16LE(p), r = mul.readUInt16LE(p + 2); p += 4; if (!r) break;
				if (c & 0x7fff || c & 0x8000) { let k = c & 0x7fff; if (t && (!parziale || (((k >> 10) & 31) === ((k >> 5) & 31) && (k & 31) === ((k >> 5) & 31)))) k = t[(k >> 10) & 31]; const v = c8(k); for (let i = x; i < x + r && i < W; i++) { const q = (y * W + i) * 4; px[q] = v[0]; px[q + 1] = v[1]; px[q + 2] = v[2]; px[q + 3] = 255; } }
				x += r;
			}
		}
		return true;
	}
	// strati nell'ordine in cui li disegna il client
	const ORDINE = [20, 5, 4, 3, 24, 19, 13, 17, 8, 14, 18, 7, 23, 22, 12, 10, 11, 16, 18, 6, 1, 2, 9];
	function personaggio({ donna = false, pelle = 0x83ea, pezzi = [] }) {
		const W = 260, H = 260, px = Buffer.alloc(W * H * 4), manca = [];
		disegna(px, W, H, donna ? 13 : 12, pelle, false);
		const v = pezzi.map(p => ({ ...p, ...oggetto(p.id) })).map(p => ({ ...p, strato: p.layer || p.strato })).sort((a, b) => ORDINE.indexOf(a.strato) - ORDINE.indexOf(b.strato));
		for (const p of v) {
			const pz = !!(p.flags & 0x40000);
			const a = p.gump || p.anim;
			if (!((donna && disegna(px, W, H, 60000 + a, p.hue, pz)) || disegna(px, W, H, 50000 + a, p.hue, pz))) manca.push(p.id.toString(16) + ' ' + p.nome + ' anim ' + a);
		}
		return { w: W, h: H, px, manca };
	}
	return { personaggio, oggetto, gump, disegna };
}
module.exports = { crea };
