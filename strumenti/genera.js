// UO Awakening - genera il sito in Sito\pubblico.
// - Le pagine scritte a mano sono in Sito\sorgenti\*.html: prima riga <!--{json}--> con titolo, descrizione, menu,
//   testata ("Titolo|sottotitolo"; vuota = copertina della home).
// - Crafting e razze si ricavano dalle script (Sviluppo\Script) e dal client (figure e colori di Client\UO).
// Uso: node genera.js   (si rilancia quando cambiano le script o le pagine)
const fs = require('fs'), path = require('path');
const arte = require('./arte.js');

const SITO = path.join(__dirname, '..');
const OUT = path.join(SITO, 'pubblico');
const SCRIPT = 'C:/UO Awakening/Sviluppo/Script';
const UO = 'C:/UO Awakening/Client/UO';
const uo = arte.crea(UO);

const MENU = [
	['index.html', 'Home', 'home'],
	['gioco.html', 'Il gioco', 'gioco'],
	['razze.html', 'Razze', 'razze'],
	['abilita.html', 'Abilità', 'abilita'],
	['classi.html', 'Classi', 'classi'],
	['sindaco.html', 'Sindaco', 'sindaco'],
	['sorveglianti.html', 'Sorveglianti', 'sorveglianti'],
	['ricercati.html', 'Ricercati', 'ricercati'],
	['crafting/index.html', 'Crafting', 'crafting'],
	['download.html', 'Download', 'download'],
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function pagina({ titolo, descrizione, menu, testata, corpo, profondita = 0 }) {
	const su = '../'.repeat(profondita);
	const voci = MENU.map(([href, nome, chiave]) =>
		`<a href="${su}${href}"${chiave === menu ? ' aria-current="page"' : ''}>${nome}</a>`).join('\n    ');
	let testa = '';
	if (testata) {
		const [t, s] = testata.split('|');
		testa = `<div class="testata"><div class="in"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div></div>\n`;
	}
	return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titolo)}</title>
<meta name="description" content="${esc(descrizione || '')}">
<link rel="icon" href="${su}assets/emblema.png" type="image/png">
<link rel="stylesheet" href="${su}assets/style.css">
</head>
<body>
<header class="barra"><div class="in">
  <a class="marchio" href="${su}index.html"><img src="${su}assets/emblema.png" alt=""><span>UO <b>AWAKENING</b></span></a>
  <nav class="menu" aria-label="Sezioni">
    ${voci}
  </nav>
</div></header>
${testa}${corpo.replace(/\{\{su\}\}/g, su)}
<footer><div class="in">UO Awakening, shard italiano di Ultima Online. Ultima Online è un marchio dei rispettivi proprietari; UO Awakening non è affiliato a loro. Le tabelle del crafting e delle razze sono ricavate direttamente dalle script del server.</div></footer>
</body>
</html>
`;
}

function scrivi(rel, testo) {
	const f = path.join(OUT, rel);
	fs.mkdirSync(path.dirname(f), { recursive: true });
	fs.writeFileSync(f, testo);
}

// ---------- lettura delle DEFNAME delle script ----------
function leggiDef(file) {
	const t = fs.readFileSync(path.join(SCRIPT, file), 'latin1');
	const m = new Map();
	for (const riga of t.split(/\r?\n/)) {
		const r = riga.match(/^([A-Za-z0-9_]+)\s+(.*)$/);
		if (!r || riga.startsWith('[')) continue;
		let v = r[2].replace(/\s*\/\/.*$/, '').trim();
		if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
		m.set(r[1].toLowerCase(), v);
	}
	return m;
}

// ---------- figure ----------
const fatte = new Map();
function figura(pic, col) {
	const id = parseInt(pic, 10);
	const hue = col ? parseInt(col, 10) : 0;
	if (!(id >= 0)) return '';
	const nome = `${id.toString(16)}${hue ? '-' + hue.toString(16) : ''}.png`;
	if (!fatte.has(nome)) {
		const f = uo.figura(id, hue);
		const p = f && arte.png(f);
		if (p) scrivi('img/oggetti/' + nome, p);
		fatte.set(nome, !!p);
	}
	return fatte.get(nome) ? `img/oggetti/${nome}` : '';
}

const val = d => { const n = parseInt(d, 10) || 0; return `${Math.floor(n / 10)},${n % 10}`; };

function materiali(ris) {
	if (!ris) return '';
	const p = ris.split(',');
	const out = [];
	for (let i = 0; i + 2 < p.length; i += 3) out.push(`<b>${esc(p[i])}</b> ${esc(p[i + 2])}`);
	return out.join(' · ');
}

// ---------- crafting ----------
const CR = leggiDef('core/awakening_craft_dati.scp');
const MESTIERI = [
	{ chiave: 'fabbro', file: 'fabbro.html', titolo: 'Fabbro', icona: '⚒️', skill: 'Blacksmithing', speciali: 'fabbro_m',
		apre: 'Doppio clic sui lingotti con il martello in mano, vicino a una forgia e a un\'incudine (vanno bene anche quelle della tua bottega).' },
	{ chiave: 'sarto', file: 'sarto.html', titolo: 'Sarto', icona: '🧵', skill: 'Tailoring', speciali: 'sarto_m',
		apre: 'Doppio clic sulla pelle o sulla stoffa con le forbici o gli attrezzi da sarto.' },
	{ chiave: 'falegname', file: 'falegname.html', titolo: 'Falegname', icona: '🪚', skill: 'Carpentry', speciali: 'falegname_m',
		apre: 'Doppio clic sul legno con gli attrezzi da falegname nello zaino.' },
	{ chiave: 'tinker', file: 'tinker.html', titolo: 'Tinker', icona: '⚙️', skill: 'Tinkering', speciali: 'tinker_m',
		apre: 'Doppio clic sugli attrezzi da tinker.' },
	{ chiave: 'archi', file: 'archi.html', titolo: 'Archi e frecce', icona: '🏹', skill: 'Bowcraft',
		apre: 'Doppio clic sul tronco, sulle aste o sulle piume con il coltello.' },
	{ chiave: 'cucina', file: 'cucina.html', titolo: 'Cucina', icona: '🍞', skill: 'Cooking',
		apre: 'Doppio clic sulla padella o sul mattarello, a due passi da un fuoco o da una forgia.' },
	{ chiave: 'scriba', file: 'scriba.html', titolo: 'Scriba', icona: '📜', skill: 'Inscription',
		apre: 'Doppio clic sulle pergamene vuote: si apre la finestra delle magie (una scheda per cerchio). Il pulsante "Libri e manuali" porta alle ricette qui sotto.' },
];

function gruppo(g) {
	const n = parseInt(CR.get(`awk_cr_${g}_ncat`) || '0', 10);
	const cat = [];
	for (let c = 0; c < n; c++) {
		const nome = CR.get(`awk_cr_${g}_cat_${c}`);
		const k = parseInt(CR.get(`awk_cr_${g}_${c}_n`) || '0', 10);
		const voci = [];
		for (let i = 0; i < k; i++) {
			const b = `awk_cr_${g}_${c}_${i}`;
			if (!CR.has(b + '_nome')) continue;
			const v = ({ nome: CR.get(b + '_nome'), req: CR.get(b + '_req') || '0', req2: CR.get(b + '_req2'), pic: CR.get(b + '_pic'), col: CR.get(b + '_col'), ris: CR.get(b + '_ris') });
			// Armature superiori: nei dati non hanno il colore, che e' quello del metallo (SPHEREdefs2: orialco_color, titanio_color, cobalto_color).
			if (!v.col) { const a = /^Armatura in (orialco|titanio|cobalto)/i.exec(v.nome); if (a) v.col = { orialco: '2152', titanio: '2101', cobalto: '2080' }[a[1].toLowerCase()]; }
			voci.push(v);
		}
		if (voci.length) cat.push({ nome, voci });
	}
	return cat;
}

function tabellaVoci(voci, skill) {
	const righe = voci.map(v => {
		const img = figura(v.pic, v.col);
		const req = parseInt(v.req, 10) || 0;
		const altra = v.req2 ? (() => { const [s, d] = v.req2.split(','); return `<br><span class="mat">e ${esc(s)} ${val(d)}</span>`; })() : '';
		return `<tr><td class="fig">${img ? `<img src="../${img}" alt="" loading="lazy">` : ''}</td><td>${esc(v.nome)}</td>` +
			`<td class="num${req > 1000 ? ' alta' : ''}">${val(v.req)}${altra}</td><td class="mat">${materiali(v.ris)}</td></tr>`;
	}).join('\n');
	return `<div class="tab"><table><thead><tr><th></th><th>Oggetto</th><th class="num">${esc(skill)}</th><th>Materiali</th></tr></thead><tbody>\n${righe}\n</tbody></table></div>`;
}

const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function fonderia() {
	const L = leggiDef('core/awakening_leghe.scp');
	const n = parseInt(L.get('awk_lega_n') || '0', 10);
	const righe = [];
	for (let i = 0; i < n; i++) {
		const req = parseInt(L.get(`awk_lega_${i}_req`) || '0', 10);
		const ris = (L.get(`awk_lega_${i}_ris`) || '').split(',');
		const mat = []; for (let j = 0; j + 2 < ris.length; j += 3) mat.push(`<b>${esc(ris[j])}</b> ${esc(ris[j + 2])}`);
		righe.push(`<tr><td>${esc(L.get(`awk_lega_${i}_nome`))}</td><td class="num">${esc(L.get(`awk_lega_${i}_qta`) || '1')}</td><td class="num${req > 1000 ? ' alta' : ''}">${val(req)}</td><td class="mat">${mat.join(' · ')}</td></tr>`);
	}
	return `<h2 id="fonderia">Fonderia</h2>
<p>Pulsante <b>Fonderia</b> nella finestra del fabbro: trasforma un metallo in un altro. La riuscita segue la stessa regola del craft ma conta <b>Mining</b>; se va male i materiali si perdono. Le leghe oltre 100,0 chiedono Mining scelta come abilità di lavoro a 130.</p>
<div class="tab"><table><thead><tr><th>Risultato</th><th class="num">Lingotti</th><th class="num">Mining</th><th>Materiali</th></tr></thead><tbody>
${righe.join('\n')}
</tbody></table></div>`;
}

function paginaMestiere(m) {
	const cat = gruppo(m.chiave);
	const spec = m.speciali ? gruppo(m.speciali) : [];
	let indice = '<b>' + esc(m.titolo) + '</b>';
	let corpo = '';
	const sezione = (lista, prefisso) => lista.map(c => {
		const id = prefisso + slug(c.nome);
		indice += `<a class="sub" href="#${id}">${esc(c.nome)}</a>`;
		return `<h3 id="${id}">${esc(c.nome)}</h3>\n${tabellaVoci(c.voci, m.skill)}`;
	}).join('\n');
	indice += '<a href="#come">Come si apre</a>';
	corpo += `<h2 id="come">Come si apre</h2><p>${m.apre}</p>
<p>La riuscita è del <b>50%</b> all'abilità richiesta e sale del 2% per ogni punto in più, fino al 98%. Si può provare fino a 10 punti sotto (30%). Gli oggetti oltre 100,0 (in <span class="alta">arancione</span>) chiedono l'abilità piena: servono ${esc(m.skill)} scelta come abilità di lavoro a 130.</p>`;
	if (cat.length) { indice += '<a href="#ricette">Ricette</a>'; corpo += `<h2 id="ricette">Ricette</h2>\n` + sezione(cat, 'r-'); }
	if (spec.length) {
		indice += '<a href="#speciali">Lavori speciali</a>';
		corpo += `<h2 id="speciali">Lavori speciali</h2><p>Pulsante in basso a sinistra nella finestra del craft: le ricette che prima stavano negli attrezzi dei mestieri.</p>\n` + sezione(spec, 's-');
	}
	if (m.chiave === 'fabbro') { indice += '<a href="#fonderia">Fonderia</a>'; corpo += fonderia(); }
	const nVoci = cat.concat(spec).reduce((s, c) => s + c.voci.length, 0);
	return pagina({
		titolo: `${m.titolo} - Crafting - UO Awakening`, descrizione: `Tutte le ricette del ${m.titolo.toLowerCase()} su UO Awakening.`,
		menu: 'crafting', profondita: 1,
		testata: `${m.icona} ${m.titolo}|${nVoci} ricette, con l'abilità ${esc(m.skill)} richiesta e i materiali. <a href="index.html">Torna al crafting</a>`,
		corpo: `<main><div class="con-indice"><nav class="indice">${indice}</nav><div>${corpo}</div></div></main>`,
	});
}

// ---------- razze ----------
const RAZZE = [
	{ nome: 'Umano', stat: [130, 120, 110], base: 0x83ea, pelle130: 0x819, note: 'La razza più versatile: statistiche equilibrate. Parte da Britain.' },
	{ nome: 'Mezzelfo', stat: [130, 170, 90], base: 0x70b, pelle130: 0x866, note: 'Agile e robusto, a metà fra umani ed elfi.' },
	{ nome: 'Elfo', stat: [110, 200, 60], base: 0x586, pelle130: 0x85a, note: 'La destrezza più alta del mondo, ma poca forza.' },
	{ nome: 'Elfo oscuro', stat: [120, 150, 95], base: 0x455, pelle130: 0x485, note: 'Nasce con karma -3000.' },
	{ nome: 'Nano', stat: [200, 105, 55], base: 0x467, pelle130: 0x488, note: 'Forza al massimo, poca intelligenza. Parte da Cove.' },
	{ nome: 'Mezzorco', stat: [200, 115, 65], base: 0x73d, pelle130: 0x82a, note: 'Nasce con karma -3000. Parte da Cove Orc Camp.' },
	{ nome: 'Demone', stat: [160, 110, 90], base: 0x89, pelle130: 0x81e, note: 'Nasce con karma -3000.' },
	{ nome: 'Vampiro', stat: [130, 130, 100], base: 0, pelle130: 0x482, note: 'Equilibrato e oscuro. Parte da Ocllo.' },
	{ nome: 'Arcano', stat: [105, 65, 200], base: 0x4e0, pelle130: 0x820, note: 'L\'intelligenza più alta: nato per la magia. Parte da Moonglow.' },
	{ nome: 'Silphide', stat: [100, 80, 200], base: 0x2b1, pelle130: 0x81d, note: 'Magia pura, solo corpo femminile.' },
];
function paginaRazze() {
	const sorgente = leggiSorgente('razze.html');
	const schede = RAZZE.map(r => {
		const barre = ['FOR', 'DES', 'INT'].map((n, i) => `<div>${n}<i style="width:${Math.round(r.stat[i] / 2)}%"></i><span class="v">${r.stat[i]}</span></div>`).join('');
		const cb = r.base ? uo.colore(r.base) : '#e8d3bd';
		const c130 = uo.colore(r.pelle130);
		return `<div class="razza" id="${slug(r.nome)}"><h3>${r.nome}</h3><div class="barre">${barre}</div>
<p style="margin:.4em 0"><span class="pelle"><i style="background:${cb}"></i>pelle iniziale</span><span class="pelle"><i style="background:${c130}"></i>pelle con la classe al massimo</span></p>
<p class="mat" style="margin:0">${r.note}</p></div>`;
	}).join('\n');
	return pagina({ ...sorgente.meta, corpo: sorgente.corpo.replace('{{razze}}', `<div class="razze">${schede}</div>`) });
}

// ---------- pagine scritte a mano ----------
function leggiSorgente(nome) {
	const t = fs.readFileSync(path.join(SITO, 'sorgenti', nome), 'utf8');
	const m = t.match(/^<!--(\{[\s\S]*?\})-->\r?\n/);
	if (!m) throw new Error(nome + ': manca la prima riga <!--{...}-->');
	return { meta: JSON.parse(m[1]), corpo: t.slice(m[0].length) };
}

// ---------- via ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(path.join(SITO, 'assets'))) {
	fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
	fs.copyFileSync(path.join(SITO, 'assets', f), path.join(OUT, 'assets', f));
}
for (const f of fs.readdirSync(path.join(SITO, 'sorgenti'))) {
	if (!f.endsWith('.html') || f === 'razze.html') continue;
	const s = leggiSorgente(f);
	const profondita = (s.meta.cartella ? 1 : 0);
	scrivi((s.meta.cartella ? s.meta.cartella + '/' : '') + f.replace(/^crafting-/, ''), pagina({ ...s.meta, profondita, corpo: s.corpo }));
}
scrivi('razze.html', paginaRazze());
let tot = 0;
for (const m of MESTIERI) { scrivi('crafting/' + m.file, paginaMestiere(m)); tot++; }
console.log(`fatto: ${tot} pagine del crafting, ${[...fatte.values()].filter(Boolean).length} figure, in ${OUT}`);
module.exports = { MESTIERI };
