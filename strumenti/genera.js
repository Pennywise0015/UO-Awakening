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
const UO = 'C:/UO Awakening/Sviluppo/Client/UO';
const uo = arte.crea(UO);

const MENU = [
	['index.html', 'Home', 'home'],
	['gioco.html', 'Il gioco', 'gioco'],
	['case.html', 'Case', 'case'],
	['lavorante.html', 'Lavorante', 'lavorante'],
	['navi.html', 'Navi e pesca', 'navi'],
	['gilde.html', 'Gilde', 'gilde'],
	['razze.html', 'Razze', 'razze'],
	['abilita.html', 'Abilità', 'abilita'],
	['classi.html', 'Classi', 'classi'],
	['sindaco.html', 'Sindaco', 'sindaco'],
	['sorveglianti.html', 'Sorveglianti', 'sorveglianti'],
	['ricercati.html', 'Ricercati', 'ricercati'],
	['eroi.html', 'Eroi e criminali', 'eroi'],
	['fortezze.html', 'Fortezze', 'fortezze'],
	['boss.html', 'Boss', 'boss'],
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

// ---------- personaggi delle classi e altre figure nelle pagine ----------
const manichino = require('./manichino.js').crea(UO);
const { classi: CLASSI, altri: ALTRI } = require('./classi-figure.js');
const ICONE = require('./icone-abilita.js');
const NOMI = { cavaliere: 'Cavaliere nero' };
const personaggi = new Map();
function personaggio(chi) {
	const nome = chi;
	if (!personaggi.has(nome)) {
		const [pelle, donna, pezzi] = CLASSI[chi] || ALTRI[chi];
		const f = manichino.personaggio({ donna: !!donna, pelle, pezzi: pezzi.map(p => Array.isArray(p) ? { id: p[0], hue: p[1] } : { id: p, hue: 0 }) });
		if (f.manca.length) console.log(`attenzione, ${chi}: manca ${f.manca}`);
		const p = arte.png(f);
		scrivi(`img/classi/${nome}.png`, p);
		personaggi.set(nome, { file: `img/classi/${nome}.png`, w: p.readUInt32BE(16), h: p.readUInt32BE(20) });
	}
	return personaggi.get(nome);
}
const nomeClasse = chi => NOMI[chi] || chi[0].toUpperCase() + chi.slice(1);
const immagine = (f, alt, scala = 1) => `<img src="{{su}}${f.file}" width="${Math.round(f.w * scala)}" height="${Math.round(f.h * scala)}" alt="${esc(alt)}" loading="lazy">`;
// icona di un'abilita' (gump 0x6000 + libro * 32 + pulsante, come nel client)
function icona(chiave) {
	const n = ICONE.gump(chiave), rel = `img/icone/${chiave.replace('.', '-')}.png`;
	if (!personaggi.has(rel)) {
		const px = Buffer.alloc(44 * 44 * 4);
		if (!manichino.disegna(px, 44, 44, n, 0)) throw new Error('icona che non esiste: ' + chiave);
		scrivi(rel, arte.png({ w: 44, h: 44, px }));
		personaggi.set(rel, 1);
	}
	return `<img class="pixel" src="{{su}}${rel}" width="44" height="44" alt="" loading="lazy">`;
}
// pagina Abilita': personaggio della classe nel titolo del libro, icona davanti a ogni abilita'
function conIcone(corpo) {
	let messe = 0;
	const parti = corpo.split(/(?=<div class="libro" id=")/).map(p => {
		const m = p.match(/^<div class="libro" id="([a-z]+)">/), l = m && ICONE.libri[m[1]];
		if (!l) return p;
		p = p.replace(m[0], `<div class="libro cornice" id="${m[1]}"><div class="figurina">${immagine(personaggio(l.classe), '')}</div>`);
		return p.replace(/<li><b>([^<]*)<\/b>/g, (t, nome) => {
			const k = l.icone[nome.trim()]; if (!k) return t;
			messe++; return `<li class="abi">${icona(k)}<b>${nome}</b>`;
		});
	});
	const attese = Object.values(ICONE.libri).reduce((s, l) => s + Object.keys(l.icone).length, 0);
	if (messe < attese) console.log(`attenzione: icone messe ${messe}, previste almeno ${attese}`);
	return parti.join('');
}

// Segni che si possono scrivere nelle pagine:
//   {{arte:14ec}} o {{arte:14ec,59}}  figura di un oggetto (id e colore in esadecimale)
//   {{gruppo:mago,guerriero}}         personaggi delle classi, in piccolo
//   {{personaggi:sindaco=Il Sindaco}} personaggi con il nome sotto, separati da virgole
//   {{foto:mare|Titolo|testo}}        una foto di immagini/scene con la cornice
//   {{schiera:classi.html}}           tutte le classi in fila, ognuna porta alla sua scheda
//   {{case}} e {{passi}}               le case dell'Architetto (immagini/case, da disegna-case.js) e la casa da zero (disegna-costruita.js)
const GRUPPI = [['Tende e case piccole', 0, 65000], ['Case medie', 65001, 200000], ['Case grandi', 200001, 800000], ['Torre e castello', 800001, 1e9]];
function caseArchitetto() {
	const C = JSON.parse(fs.readFileSync(path.join(SITO, 'immagini', 'case', 'elenco.json'), 'utf8')).sort((a, b) => a.prezzo - b.prezzo), num = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
	return GRUPPI.map(([t, da, a]) => `<h3>${t}</h3>\n<ul class="case">\n` + C.filter(c => c.prezzo >= da && c.prezzo <= a).map(c => `<li><figure><a href="{{su}}img/case/${c.i}.png"><img src="{{su}}img/case/${c.i}.png" width="${c.pw}" height="${c.ph}" alt="${esc(c.nome)}" loading="lazy"></a></figure><b>${esc(c.nome)}</b>: ${c.w}x${c.h}, ${num(c.prezzo)} monete</li>`).join('\n') + '\n</ul>').join('\n');
}
const passi = () => `<div class="passi">` + [['1. Il terreno', 'Le fondamenta, da 7x7 a 18x18.'], ['2. I muri', 'Pavimento, muri, finestre e porte.'], ['3. La casa', 'Il secondo piano, il tetto e il giardino.']].map(([t, d], i) => `<figure><img src="{{su}}img/case/costruita${i + 1}.png" alt="${t}" loading="lazy"><figcaption><b>${t}</b>${d}</figcaption></figure>`).join('') + '</div>';
function conFigure(corpo) {
	return corpo
		.replace('{{case}}', caseArchitetto)
		.replace('{{passi}}', passi)
		.replace(/\{\{arte:([0-9a-f]+)(?:,([0-9a-f]+))?\}\}/g, (_, id, col) => {
			const f = figura(parseInt(id, 16), col ? parseInt(col, 16) : 0);
			if (!f) throw new Error('figura che non esiste: ' + id);
			const b = fs.readFileSync(path.join(OUT, f)), w = b.readUInt32BE(16), h = b.readUInt32BE(20), k = Math.max(1, Math.min(3, Math.floor(96 / Math.max(w, h))));	// ingrandita solo per numeri interi, cosi' resta nitida
			return `<img class="pixel" src="{{su}}${f}" width="${w * k}" height="${h * k}" alt="">`;
		})
		.replace(/\{\{gruppo:([a-z,]+)\}\}/g, (_, l) => l.split(',').map(c => immagine(personaggio(c), '', 0.55)).join(''))
		.replace(/\{\{personaggi:([^}]+)\}\}/g, (_, l) => `<div class="schiera">${l.split(',').map(x => { const [c, n] = x.split('='); return `<div>${immagine(personaggio(c), n)}<span>${n}</span></div>`; }).join('')}</div>`)
		.replace(/\{\{foto:([a-z]+)\|([^|}]+)\|([^}]*)\}\}/g, (_, n, t, d) => {
			const b = fs.readFileSync(path.join(SITO, 'immagini', 'scene', n + '.jpg'));
			let o = 2; while (!(b[o] === 0xff && b[o + 1] >= 0xc0 && b[o + 1] <= 0xc2)) o += 2 + b.readUInt16BE(o + 2);
			return `<figure class="foto"><a href="{{su}}img/scene/${n}.jpg"><img src="{{su}}img/scene/${n}.jpg" width="${b.readUInt16BE(o + 7)}" height="${b.readUInt16BE(o + 5)}" alt="${esc(t)}" loading="lazy"></a><figcaption><b>${esc(t)}</b>${esc(d)}</figcaption></figure>`;
		})
		.replace(/\{\{schiera:([^}]*)\}\}/g, (_, dove) => `<div class="schiera">${Object.keys(CLASSI).map(c => `<a href="${dove}#${c}">${immagine(personaggio(c), nomeClasse(c))}<span>${nomeClasse(c)}</span></a>`).join('')}</div>`)
		.replace(/<div class="libro" id="([a-z]+)">/g, (tutto, c) => CLASSI[c] ? `<div class="libro classe" id="${c}"><div class="ritratto">${immagine(personaggio(c), nomeClasse(c), 1.35)}</div>` : tutto);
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
// due figure per razza: pelle iniziale e pelle con la classe al massimo
const CAPELLI = { Umano: [0x203b, 0x466], Mezzelfo: [0x203c, 0x471], Elfo: [0x203c, 0x45f], 'Elfo oscuro': [0x203c, 0x47e], Nano: [0x203b, 0x21], Mezzorco: [0x2044, 0x455], Demone: [0x203d, 0x455], Vampiro: [0x203c, 0x455], Arcano: [0x203b, 0x47e], Silphide: [0x203c, 0x47e] };
const BARBE = { Nano: [0x203e, 0x21], Arcano: [0x203e, 0x47e] };
function corpoRazza(r, pelle, coda) {
	const donna = r.nome === 'Silphide' || r.nome === 'Elfo';
	const pezzi = [CAPELLI[r.nome], BARBE[r.nome], [0x1537, 0x1bb], [0x170d, 0], donna && [0x1f7b, 0x1bb]].filter(Boolean).map(([id, hue]) => ({ id, hue }));
	const p = arte.png(manichino.personaggio({ donna, pelle, pezzi })), file = `img/razze/${slug(r.nome)}${coda}.png`;
	scrivi(file, p);
	return immagine({ file, w: p.readUInt32BE(16), h: p.readUInt32BE(20) }, r.nome).replace('{{su}}', '');
}
function paginaRazze() {
	const sorgente = leggiSorgente('razze.html');
	const schede = RAZZE.map(r => {
		const barre = ['FOR', 'DES', 'INT'].map((n, i) => `<div>${n}<i style="width:${Math.round(r.stat[i] / 2)}%"></i><span class="v">${r.stat[i]}</span></div>`).join('');
		const cb = r.base ? uo.colore(r.base) : '#e8d3bd';
		const c130 = uo.colore(r.pelle130);
		return `<div class="razza cornice" id="${slug(r.nome)}"><div class="coppia">${corpoRazza(r, r.base || 0x83ea, '')}${corpoRazza(r, r.pelle130, '-130')}</div><h3>${r.nome}</h3><div class="barre">${barre}</div>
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
fs.cpSync(path.join(SITO, 'immagini'), path.join(OUT, 'img'), { recursive: true });
for (const f of fs.readdirSync(path.join(SITO, 'sorgenti'))) {
	if (!f.endsWith('.html') || f === 'razze.html') continue;
	const s = leggiSorgente(f);
	const profondita = (s.meta.cartella ? 1 : 0);
	scrivi((s.meta.cartella ? s.meta.cartella + '/' : '') + f.replace(/^crafting-/, ''), pagina({ ...s.meta, profondita, corpo: conFigure(f === 'abilita.html' ? conIcone(s.corpo) : s.corpo) }));
}
scrivi('razze.html', paginaRazze());
let tot = 0;
for (const m of MESTIERI) { scrivi('crafting/' + m.file, paginaMestiere(m)); tot++; }
console.log(`fatto: ${tot} pagine del crafting, ${[...fatte.values()].filter(Boolean).length} figure, in ${OUT}`);
module.exports = { MESTIERI };
