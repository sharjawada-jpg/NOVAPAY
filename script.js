/* JavaScript = the BEHAVIOUR. It reads the HTML elements, changes them when you click,
   and saves demo data in localStorage. Everything here is a simulation. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const KEY = 'novapay_demo_v1';
const fmt = n => 'Rs. ' + Math.abs(n).toLocaleString('en-PK', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString(); };

// ---- State: one object holding all demo data. Passwords are NEVER stored. ----
const seed = () => ({user: null, bal: 125450, frozen: false, dark: !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches), hide: false, tx: [
  {id:'NP7K2A91', date:daysAgo(0), name:'Grocery Store', amt:-2500, type:'Purchase', cat:'Food', st:'Success'},
  {id:'NP7K2A55', date:daysAgo(1), name:'Online Shopping', amt:-4000, type:'Purchase', cat:'Shopping', st:'Success'},
  {id:'NP7K2A30', date:daysAgo(2), name:'Received from Ali Raza', amt:10000, type:'Received', cat:'Income', st:'Success'},
  {id:'NP7K2A12', date:daysAgo(3), name:'Mobile Recharge (Jazz)', amt:-500, type:'Top-up', cat:'Bills', st:'Success'},
  {id:'NP7K29Z8', date:daysAgo(5), name:'K-Electric Bill', amt:-6200, type:'Bill', cat:'Bills', st:'Pending'},
  {id:'NP7K29Y1', date:daysAgo(7), name:'Food delivery', amt:-1850, type:'Purchase', cat:'Food', st:'Success'}]});
let S; try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; } S = S || seed();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const TITLES = {dashboard:'Dashboard', cards:'Cards', payments:'Payments', transactions:'Transactions', profile:'Profile', settings:'Settings'};
const ICONS = {dashboard:'🏠', cards:'💳', payments:'💸', transactions:'🧾', profile:'👤', settings:'⚙️'};
const CAT_ICON = {Food:'🍔', Shopping:'🛍️', Income:'⬇️', Bills:'💡', Transfer:'➤', Deposit:'＋'};
let cardShown = false, filter = 'all';

// ---- Small helpers: toast message, loading spinner, confirmation dialog ----
function toast(msg, err) {
  const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg;
  $('#toasts').append(t); setTimeout(() => t.remove(), 3200);
}
function busy(fn, ms = 650) { $('#loader').classList.remove('hidden'); setTimeout(() => { $('#loader').classList.add('hidden'); fn(); }, ms); }
function ask(html, onYes) { $('#dlgBody').innerHTML = html; $('#dlgYes').textContent = 'Confirm'; $('#dlgNo').textContent = 'Cancel'; $('#dlg').showModal(); $('#dlgYes').onclick = () => { $('#dlg').close(); busy(onYes, 500); }; }
$('#dlgNo').onclick = () => $('#dlg').close();

/* addTx: the one function that changes money. It updates the balance AND the history,
   so the dashboard, transaction page and chart always agree. */
function addTx(name, amt, type, cat, st = 'Success') {
  const id = 'NP' + Date.now().toString(36).toUpperCase().slice(-6) + Math.random().toString(36).toUpperCase().slice(2, 4);
  S.bal += amt; S.tx.unshift({id, date: new Date().toISOString(), name, amt, type, cat, st});
  save(); renderAll(); return id;
}

// ---- Auth ----
$$('.tabs button').forEach(b => b.onclick = () => {
  $$('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  $('#login').classList.toggle('hidden', b.dataset.tab !== 'login'); $('#signup').classList.toggle('hidden', b.dataset.tab !== 'signup');
});
$$('[data-eye]').forEach(b => b.onclick = () => { const i = $('#' + b.dataset.eye); i.type = i.type === 'password' ? 'text' : 'password'; b.textContent = i.type === 'password' ? 'Show' : 'Hide'; });
$('#forgot').onclick = e => { e.preventDefault(); toast('Demo only: no reset email is sent.'); };
const newAcct = () => 'NP-' + Math.floor(1e9 + Math.random() * 9e9);

$('#login').onsubmit = e => {
  e.preventDefault();
  busy(() => {
    if (!S.user) { const id = $('#lId').value.trim(); S.user = {name: 'Demo User', email: id.includes('@') ? id : 'demo@novapay.test', phone: id.includes('@') ? '' : id, acct: newAcct()}; }
    S.session = true; save(); showApp(); toast('Welcome back, ' + S.user.name.split(' ')[0] + '!');
  });
};
$('#signup').onsubmit = e => {
  e.preventDefault();
  if ($('#sPw').value !== $('#sPw2').value) return toast('Passwords do not match.', true);
  if (!$('#sTerms').checked) return toast('Please accept the terms to continue.', true);
  busy(() => {
    // Only name, email and phone are saved. The password is dropped on purpose.
    S = seed(); S.user = {name: $('#sName').value.trim(), email: $('#sEmail').value.trim(), phone: $('#sPhone').value.trim(), acct: newAcct()};
    S.session = true; save(); showApp(); toast('Account created (demo).');
  });
};
$('#logout').onclick = () => { S.session = false; save(); location.reload(); };

// ---- Navigation: one list of buttons, styled as sidebar (desktop) or bottom bar (mobile) ----
$('#nav').innerHTML = '<div class="brand">NovaPay</div>' + Object.keys(TITLES).map(k => `<button data-go="${k}">${ICONS[k]} ${TITLES[k]}</button>`).join('');
function go(view, sub) {
  $$('.view').forEach(v => v.classList.toggle('hidden', v.id !== 'v-' + view));
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.go === view));
  $('#title').textContent = TITLES[view]; if (sub) setSub(sub); scrollTo(0, 0);
}
function setSub(s) { $$('.sub').forEach(f => f.classList.toggle('on', f.id === 'p-' + s)); $$('#subtabs button').forEach(b => b.classList.toggle('on', b.dataset.sub === s)); }
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go, b.dataset.sub); });
$$('#subtabs button').forEach(b => b.onclick = () => setSub(b.dataset.sub));

// ---- Rendering: each function redraws one part of the page from the state ----
function renderAll() {
  if (!S.user) return;
  const first = S.user.name.split(' ')[0];
  $('#hello').textContent = 'Welcome back, ' + first;
  $('#bal').textContent = S.hide ? 'Rs. ••••••' : fmt(S.bal);
  $('#acct').textContent = 'Account ' + S.user.acct + ' · Demo';
  $('#recent').innerHTML = S.tx.slice(0, 5).map(rowHtml).join('');
  renderCharts(); renderCard(); renderTable();
  const k = S.user.kyc || {}, dv = S.user.device || {};
  $('#kycInfo').innerHTML = S.user.verified ? ['Mobile number verified', 'CNIC ' + esc(k.cnic || ''), esc(k.bank || '') + ' · ' + esc(k.iban || ''), 'Device: ' + esc(dv.label || '') + ' (' + esc(dv.id || '') + ')'].join('<br>') : '';
  $('#pAva').textContent = S.user.name[0].toUpperCase(); $('#pName').textContent = S.user.name; $('#pAcct').textContent = S.user.acct;
  $('#eName').value = S.user.name; $('#eEmail').value = S.user.email; $('#ePhone').value = S.user.phone;
  $('#sDark').checked = S.dark; document.documentElement.dataset.theme = S.dark ? 'dark' : 'light';
}
const rowHtml = t => `<li><span class="ic">${CAT_ICON[t.cat] || '•'}</span><div><b>${esc(t.name)}</b><small>${new Date(t.date).toLocaleDateString('en-GB', {day:'numeric', month:'short'})} · ${t.type}</small></div><em class="${t.amt < 0 ? 'neg' : 'pos'}">${t.amt < 0 ? '-' : '+'}${fmt(t.amt)}</em></li>`;

function renderCharts() {
  const cats = {}; S.tx.filter(t => t.amt < 0).forEach(t => cats[t.cat] = (cats[t.cat] || 0) - t.amt);
  const total = Object.values(cats).reduce((a, b) => a + b, 0) || 1;
  $('#cats').innerHTML = Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div class="cat"><span><b>${c}</b><span>${fmt(v)}</span></span><div class="bar"><i style="width:${v / total * 100}%"></i></div></div>`).join('') || '<p class="note">No spending yet.</p>';
  const months = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'], vals = [42, 55, 38, 61, Math.round(total / 1000)], max = Math.max(...vals, 1);
  $('#chart').innerHTML = vals.map((v, i) => `<div><i style="height:${v / max * 130}px"></i>${v}<br>${months[i]}</div>`).join('');
}
function renderCard() {
  let r;
  const c = CARDS[cardIdx], num = c.num, fz = !!(S.fz && S.fz[c.id]);
  $('#vcard').className = 'vcard ' + c.cls; $('#cBrand').textContent = c.name; $('#cNet').innerHTML = NETS[c.net]; $('#cTier').textContent = c.tab.toUpperCase(); $('#cInfo').innerHTML = INFO[c.id].map(r => '<li><span>' + r[0] + '</span><b>' + r[1] + '</b></li>').join(''); $('#cPerk').textContent = c.perk;
  $('#cardPick').innerHTML = CARDS.map((x, i) => '<button class="' + (i === cardIdx ? 'on' : '') + '" data-card="' + i + '">' + x.tab + '</button>').join('');
  $('#cNum').textContent = cardShown ? num : '•••• •••• •••• ' + num.slice(-4);
  $('#cName').textContent = S.user.name.toUpperCase(); $('#cExp').textContent = c.exp; $('#cCvv').textContent = cardShown ? c.cvv : '•••';
  $('#cShow').textContent = cardShown ? 'Hide details' : 'Show details';
  $('#vcard').classList.toggle('frozen', fz); $('#cState').textContent = fz ? 'Frozen' : 'Active';
  $('#cFreeze').textContent = fz ? 'Unfreeze card' : 'Freeze card';
  r = $('#limRange'); r.max = MAXLIM[c.id]; r.value = limitOf(c.id); $('#limVal').textContent = fmt(limitOf(c.id));
  $('#cPin').textContent = S.pins && S.pins[c.id] ? 'Change PIN' : 'Add PIN';
}
function renderTable() {
  const q = $('#q').value.toLowerCase();
  const list = S.tx.filter(t => (filter === 'all' || (filter === 'in' ? t.amt > 0 : t.amt < 0)) && (t.name + t.id + t.type).toLowerCase().includes(q));
  $('#tbody').innerHTML = list.map(t => `<tr><td>${new Date(t.date).toLocaleDateString('en-GB')}</td><td>${t.id}</td><td>${esc(t.name)}</td><td>${t.type}</td><td class="${t.amt < 0 ? 'neg' : 'pos'}"><b>${t.amt < 0 ? '-' : '+'}${fmt(t.amt)}</b></td><td class="st-${t.st}">${t.st}</td><td><button class="ghost" data-rcp="${t.id}">View</button></td></tr>`).join('');
  $('#empty').textContent = list.length ? '' : 'No transactions match. Try clearing the search or filter.';
  window.shown = list;
}

// ---- Dashboard & card controls ----
$('#eye').onclick = () => { S.hide = !S.hide; save(); renderAll(); };
$('#cShow').onclick = () => {
  const id = CARDS[cardIdx].id;
  if (cardShown || !(S.pins && S.pins[id])) { cardShown = !cardShown; return renderCard(); }
  pinForm('Enter card PIN', ['PIN'], async v => { if (!(await checkPin(id, v[0]))) return 'Wrong PIN.'; cardShown = true; renderCard(); }, 'Unlock');
};
$('#cCopy').onclick = () => navigator.clipboard.writeText('DEMO ' + CARDS[cardIdx].name + ' ' + CARDS[cardIdx].num + ' exp ' + CARDS[cardIdx].exp + ' cvv ' + CARDS[cardIdx].cvv).then(() => toast('Demo card details copied.'), () => toast('Copy was blocked by the browser.', true));
$('#cFreeze').onclick = () => { S.fz = S.fz || {}; const id = CARDS[cardIdx].id; S.fz[id] = !S.fz[id]; save(); renderCard(); toast(S.fz[id] ? 'Card frozen.' : 'Card unfrozen.'); };

// ---- Payments: validate, confirm, then call addTx ----
function enough(amt) { if (!(amt > 0)) { toast('Enter an amount above zero.', true); return false; } if (amt > S.bal) { toast('Not enough balance for this payment.', true); return false; }
  // Daily limit of the selected card, counted against today's outgoing payments
  const spent = S.tx.filter(t => t.amt < 0 && new Date(t.date).toDateString() === new Date().toDateString()).reduce((a, t) => a - t.amt, 0), lim = limitOf(CARDS[cardIdx].id);
  if (spent + amt > lim) { toast('That would pass your daily limit of ' + fmt(lim) + '. You can raise it on the Cards page.', true); return false; }
  return true; }
function payForm(id, build) {
  $(id).onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const p = build(f); if (!p || (p.amt < 0 && !enough(-p.amt)) || (p.amt > 0 && !(p.amt > 0))) return;
    ask(`<h3>Confirm (simulated)</h3><p>${esc(p.label)}</p><p><b>${fmt(p.amt)}</b></p><p class="note">No real money moves.</p>`,
      () => { const ref = addTx(p.name, p.amt, p.type, p.cat, p.st); e.target.reset(); toast(p.ok); receipt(ref); }); };
}
payForm('#p-send', f => validAcct(f.acct) ? {name: 'Sent to ' + f.name.trim() + ' (' + f.bank + ', IBAN/account ending ' + f.acct.replace(/[^A-Za-z0-9]/g, '').slice(-4) + ')', amt: -Number(f.amt), type: 'Transfer', cat: 'Transfer', label: `To ${f.name}, ${f.bank} (${f.acct})${f.desc ? ' · ' + f.desc : ''}`, ok: 'Transfer sent.'} : toast('IBAN or account number must be 10–24 letters or digits.', true));
payForm('#p-add', f => ({name: 'Deposit · ' + f.m, amt: Number(f.amt), type: 'Deposit', cat: 'Deposit', label: 'Add money via ' + f.m, ok: 'Deposit added.'}));
payForm('#p-topup', f => ({name: `Mobile top-up (${f.n})`, amt: -Number(f.amt), type: 'Top-up', cat: 'Bills', label: `${f.n} ${f.no}`, ok: 'Top-up done.'}));
payForm('#p-bills', f => ({name: f.n + ' bill', amt: -Number(f.amt), type: 'Bill', cat: 'Bills', st: 'Pending', label: `${f.n}, consumer ${f.no}`, ok: 'Bill submitted (pending).'}));

// QR: draws a decorative, fictional QR-style pattern from the account number
function drawQR() {
  let s = 7; for (const c of S.user.acct) s = (s * 31 + c.charCodeAt(0)) >>> 0; let r = '';
  const fz = (x, y) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) { s = (s * 1103515245 + 12345) >>> 0; if (!fz(x, y) && (s >> 16) & 1) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
  [[0, 0], [14, 0], [0, 14]].forEach(([x, y]) => r += `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`);
  $('#qrBox').innerHTML = `<svg viewBox="0 0 21 21" fill="#0E1330">${r}</svg>`;
}
$('#qrPay').onclick = () => enough(750) && ask('<h3>Confirm QR payment (simulated)</h3><p>Demo Merchant</p><p><b>Rs. 750.00</b></p>', () => toast('QR payment done. Ref: ' + addTx('QR payment · Demo Merchant', -750, 'QR', 'Shopping')), setTimeout(() => receipt(S.tx[0].id), 300));

// ---- Transactions: search, filter, export ----
$('#q').oninput = renderTable;
$$('#chips button').forEach(b => b.onclick = () => { filter = b.dataset.f; $$('#chips button').forEach(x => x.classList.toggle('on', x === b)); renderTable(); });
$('#csv').onclick = () => {
  const rows = [['Date', 'ID', 'Name', 'Type', 'Amount (PKR)', 'Status'], ...window.shown.map(t => [t.date.slice(0, 10), t.id, t.name, t.type, t.amt, t.st])];
  const text = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join(String.fromCharCode(10));
  $('#dlgBody').innerHTML = '<h3>CSV statement</h3><p class="note">Copy this text into a file ending in .csv.</p><textarea readonly rows="8" style="width:100%">' + esc(text) + '</textarea>';
  $('#dlgYes').textContent = 'Copy CSV';
  $('#dlgYes').onclick = () => navigator.clipboard.writeText(text).then(() => toast('CSV copied.'), () => toast('Copy was blocked. Select the text by hand.', true));
  $('#dlg').showModal();
};
$('#pdf').onclick = () => toast('Use the artifact’s Export → PDF option to save a PDF.');

// ---- Profile, settings, notifications ----
$('#pForm').onsubmit = e => { e.preventDefault(); Object.assign(S.user, {name: $('#eName').value.trim(), email: $('#eEmail').value.trim(), phone: $('#ePhone').value.trim()}); save(); renderAll(); toast('Profile saved.'); };
const flip = () => { S.dark = !S.dark; save(); renderAll(); };
$('#theme').onclick = flip; $('#sDark').onchange = flip;
$('#reset').onclick = () => ask('<h3>Reset demo data?</h3><p>Balance and transactions return to the starting demo values.</p>', () => { const u = S.user; S = seed(); S.user = u; S.session = true; save(); renderAll(); toast('Demo data reset.'); });
$('#bell').onclick = () => { $('#dot').classList.add('hidden'); $('#dlgBody').innerHTML = '<h3>Notifications</h3>' + S.tx.slice(0, 4).map(t => `<p>${t.amt < 0 ? 'Paid' : 'Received'} ${fmt(t.amt)} · ${esc(t.name)}</p>`).join(''); $('#dlgYes').textContent = 'Close'; $('#dlgYes').onclick = () => $('#dlg').close(); $('#dlg').showModal(); };

// ---- Verification flow (all simulated): 1) CNIC and bank, 2) mobile OTP, 3) device. Full numbers are never saved. ----
let otp = null, otpTry = 0, otpExp = 0;
function kstep(n) { $$('.kstep').forEach(x => x.classList.toggle('hidden', x.id !== 'k' + n)); $$('#steps i').forEach((d, i) => d.classList.toggle('on', i < n)); }
function startKyc() { $('#app').classList.add('hidden'); $('#kyc').classList.remove('hidden'); $('#kTitle').value = S.user.name; kstep(1); }
// sendOtp: makes a random 6-digit code. A real app would text it; here we show it on screen.
function sendOtp() {
  otp = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)); otpTry = 0; otpExp = Date.now() + 300000;
  $('#otpMsg').innerHTML = 'We would text a code to ' + esc(S.user.phone || 'your number') + '. No real SMS is sent, so your demo code is <b>' + otp + '</b> (valid 5 minutes).';
}
// Demo cards: Classic (VISA), Gold (Mastercard) and PayPak. All numbers are fictional.
const CARDS = [
  {id: 'classic', tab: 'Classic', name: 'NovaPay Classic', net: 'VISA', cls: '', num: '4000 1234 5678 9010', exp: '12/29', cvv: '123', perk: 'Everyday spending card. Demo limit Rs. 100,000.'},
  {id: 'gold', tab: 'Gold', name: 'NovaPay Gold', net: 'Mastercard', cls: 'gold', num: '5000 4455 6677 2288', exp: '11/30', cvv: '456', perk: 'Gold card with a higher demo limit of Rs. 500,000 and demo airport lounge access.'},
  {id: 'paypak', tab: 'PayPak', name: 'NovaPay PayPak', net: 'PayPak', cls: 'paypak', num: '9000 1234 5678 3321', exp: '10/29', cvv: '789', perk: 'PayPak is Pakistan’s national card scheme, made for local payments. Demo limit Rs. 150,000.'}
];
// Card logos (drawn with CSS) and the details list shown under each card
const NETS = {'VISA': '<span class="v">VISA</span>', 'Mastercard': '<span class="mc"><u></u><u></u></span>', 'PayPak': '<span class="pp">Pay<span>Pak</span></span>'};
const INFO = {
  classic: [['Card type', 'Debit, Standard'], ['Network', 'VISA'], ['Max daily limit', 'Rs. 100,000'], ['ATM withdrawal', 'Rs. 50,000 per day'], ['Online payments', 'Enabled'], ['Annual fee', 'Rs. 0']],
  gold: [['Card type', 'Debit, Gold'], ['Network', 'Mastercard'], ['Max daily limit', 'Rs. 500,000'], ['ATM withdrawal', 'Rs. 200,000 per day'], ['Airport lounge', '2 free visits a year'], ['Dining cashback', '2%'], ['Annual fee', 'Rs. 5,000']],
  paypak: [['Card type', 'Debit, PayPak'], ['Network', 'PayPak (local)'], ['Max daily limit', 'Rs. 150,000'], ['ATM withdrawal', 'Rs. 75,000 per day'], ['Best for', 'Local shops and ATMs'], ['Annual fee', 'Rs. 0']]
};
let cardIdx = 0;
document.addEventListener('click', e => { const b = e.target.closest('[data-card]'); if (b) { cardIdx = +b.dataset.card; cardShown = false; renderCard(); } });

// ---- Spending limit slider and card PIN (demo). The PIN is stored only as a salted hash, never as the digits. ----
const MAXLIM = {classic: 100000, gold: 500000, paypak: 150000};
const limitOf = id => (S.lim && S.lim[id]) || MAXLIM[id];
$('#limRange').oninput = e => { $('#limVal').textContent = fmt(+e.target.value); };
$('#limRange').onchange = e => { S.lim = S.lim || {}; S.lim[CARDS[cardIdx].id] = +e.target.value; save(); toast('Daily limit set to ' + fmt(+e.target.value) + '.'); };
async function hashPin(pin, salt) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function setPin(id, pin) {
  const salt = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
  S.pins = S.pins || {}; S.pins[id] = {salt, hash: await hashPin(pin, salt)}; save();
}
async function checkPin(id, pin) { const p = S.pins && S.pins[id]; return !!p && p.hash === await hashPin(pin, p.salt); }
const pinOk = p => /^[0-9]{4}$/.test(p) && new Set(p).size > 1 && !['1234', '4321', '0123'].includes(p);
// pinForm: a dialog with one PIN box per label. onDone gets the typed values and returns an error text, or nothing when it worked.
function pinForm(title, labels, onDone, btn = 'Save') {
  $('#dlgBody').innerHTML = '<h3>' + title + '</h3><p class="note">Demo PIN: 4 digits, kept only as a scrambled hash in this browser.</p>' + labels.map(l => '<label>' + l + '<input class="otp pinIn" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>').join('');
  $('#dlgYes').textContent = btn; $('#dlgNo').textContent = 'Cancel';
  $('#dlgYes').onclick = async () => { const err = await onDone($$('.pinIn').map(i => i.value)); if (err) return toast(err, true); $('#dlg').close(); };
  $('#dlg').showModal();
}
let pinFails = 0;
$('#cPin').onclick = () => {
  const id = CARDS[cardIdx].id, has = !!(S.pins && S.pins[id]);
  pinForm(has ? 'Change card PIN' : 'Add card PIN', has ? ['Current PIN', 'New PIN', 'Confirm new PIN'] : ['New PIN', 'Confirm PIN'], async v => {
    if (has) {
      if (!(await checkPin(id, v[0]))) { pinFails++; if (pinFails >= 3) { pinFails = 0; $('#dlg').close(); return 'Too many wrong PINs. Try again later.'; } return 'Wrong current PIN.'; }
      v.shift(); pinFails = 0;
    }
    if (!pinOk(v[0])) return 'Use 4 digits that are not all the same or a simple run like 1234.';
    if (v[0] !== v[1]) return 'The two new PINs do not match.';
    await setPin(id, v[0]); renderCard(); toast(has ? 'PIN changed.' : 'PIN added.');
  });
};

// Banks in Pakistan, taken from the State Bank of Pakistan scheduled-banks list (June 2026). Used by the Send money and verification drop-downs.
const BANKS = {
  'Public sector banks': ['First Women Bank', 'National Bank of Pakistan (NBP)', 'Sindh Bank', 'The Bank of Khyber', 'The Bank of Punjab'],
  'Specialized banks': ['Zarai Taraqiati Bank (ZTBL)', 'Punjab Provincial Cooperative Bank'],
  'Private banks': ['Al Baraka Bank', 'Allied Bank (ABL)', 'Askari Bank', 'Bank Alfalah', 'Bank AL Habib', 'BankIslami', 'Dubai Islamic Bank', 'Faysal Bank', 'Habib Bank (HBL)', 'Habib Metropolitan Bank', 'JS Bank', 'MCB Bank', 'MCB Islamic Bank', 'Meezan Bank', 'Samba Bank', 'Soneri Bank', 'Standard Chartered Pakistan', 'Bank Makramah (formerly Summit Bank)', 'United Bank (UBL)'],
  'Digital banks': ['Easypaisa Digital Bank', 'Mashreq Bank Pakistan', 'Raqami Islamic Digital Bank'],
  'Foreign banks': ['Bank of China', 'Citibank Pakistan', 'Deutsche Bank', 'ICBC'],
  'Microfinance banks': ['Apna Microfinance Bank', 'ABHI Microfinance Bank', 'ASA Microfinance Bank', 'Halan Microfinance Bank', 'HBL Microfinance Bank', 'Khushhali Bank', 'LOLC Microfinance Bank', 'Mobilink Microfinance Bank', 'NRSP Microfinance Bank', 'Sindh Microfinance Bank', 'U Microfinance Bank']
};
// bankOptions: builds the <option> list, grouped by bank type
function bankOptions(first) { return (first ? '<option value="">' + first + '</option>' : '') + Object.entries(BANKS).map(([g, l]) => '<optgroup label="' + g + '">' + l.map(b => '<option>' + b + '</option>').join('') + '</optgroup>').join(''); }
$('#bankList').innerHTML = Object.values(BANKS).flat().map(b => '<option value="' + b + '">').join(''); $('#kBank').innerHTML = bankOptions();

// Send money helpers: bank search must match the list; IBAN or account number is checked and grouped in 4s as you type
function validAcct(a) {
  const s = a.replace(/[ -]/g, '').toUpperCase();
  return /^[A-Z0-9]{10,24}$/.test(s) && (!s.startsWith('PK') || /^PK[0-9]{2}[A-Z]{4}[0-9]{16}$/.test(s));
}
$('#sBank').oninput = e => { const v = e.target.value; e.target.setCustomValidity(!v || Object.values(BANKS).flat().includes(v) ? '' : 'Pick a bank from the list.'); };
$('#p-send').elements.acct.oninput = e => { const s = e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 24); e.target.value = s.replace(/(.{4})/g, '$1 ').trim(); };

// CNIC auto-format: keeps only digits and adds the dashes as you type (12345-1234567-1)
$('#kCnic').oninput = e => { const d = e.target.value.replace(/[^0-9]/g, '').slice(0, 13); e.target.value = [d.slice(0, 5), d.slice(5, 12), d.slice(12)].filter(Boolean).join('-'); };
$('#k1').onsubmit = e => {
  e.preventDefault();
  const cnic = $('#kCnic').value.replace(/[^0-9]/g, ''), iban = $('#kIban').value.replace(/ /g, '').toUpperCase();
  if (cnic.length !== 13) return toast('A CNIC has 13 digits.', true);
  if (!/^[A-Z0-9]{10,24}$/.test(iban)) return toast('Enter an IBAN or account number of 10 to 24 characters.', true);
  S.user.kyc = {cnic: 'ending ' + cnic.slice(-4), bank: $('#kBank').value, title: $('#kTitle').value.trim(), iban: '•••• ' + iban.slice(-4)};
  e.target.reset(); busy(() => { sendOtp(); kstep(2); }, 600);
};
$('#k2').onsubmit = e => {
  e.preventDefault();
  if (!otp) return toast('Tap Resend code first.', true);
  if (Date.now() > otpExp) return toast('That code expired. Tap Resend code.', true);
  if ($('#kOtp').value !== otp) { otpTry++; if (otpTry >= 3) { otp = null; return toast('Too many wrong tries. Tap Resend code.', true); } return toast('Wrong code. ' + (3 - otpTry) + ' tries left.', true); }
  otp = null; $('#kOtp').value = ''; S.user.phoneVerified = true;
  busy(() => { $('#devLabel').textContent = deviceLabel(); kstep(3); }, 500);
};
$('#otpResend').onclick = () => { sendOtp(); $('#kOtp').value = ''; toast('New demo code ready.'); };
function deviceLabel() {
  const ua = navigator.userAgent;
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown OS';
  const br = /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Edg/.test(ua) ? 'Edge' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Browser';
  return br + ' on ' + os + ' (' + screen.width + 'x' + screen.height + ')';
}
$('#trust').onclick = () => busy(() => {
  S.user.device = {label: deviceLabel(), id: 'DV-' + Math.random().toString(36).slice(2, 8).toUpperCase(), date: new Date().toISOString()};
  S.user.verified = true; save(); showApp(); toast('Verification complete. This device is trusted.');
}, 700);

// receipt: shows a demo receipt for one transaction, with a button to copy it as text
function receipt(id) {
  const t = S.tx.find(x => x.id === id); if (!t) return;
  const rows = [['Reference', t.id], ['Date', new Date(t.date).toLocaleString('en-GB')], ['Type', t.type], ['Details', t.name], ['Amount', (t.amt < 0 ? '-' : '+') + fmt(t.amt)], ['Status', t.st], ['Account', S.user.acct]];
  const text = ['NovaPay demo receipt (no real money moved)', ...rows.map(r => r[0] + ': ' + r[1])].join(String.fromCharCode(10));
  $('#dlgBody').innerHTML = '<h3>Transaction receipt</h3><p class="note">Demo receipt. No real money moved.</p><div class="rcp">' + rows.map(r => `<div><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('') + '</div>';
  $('#dlgYes').textContent = 'Copy receipt'; $('#dlgNo').textContent = 'Close';
  $('#dlgYes').onclick = () => navigator.clipboard.writeText(text).then(() => toast('Receipt copied.'), () => toast('Copy was blocked. Select the text by hand.', true));
  $('#dlg').showModal();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-rcp]'); if (b) receipt(b.dataset.rcp); });

// Copy-link helper for the Firefox links
document.addEventListener('click', e => { if (!e.target.closest('.copyLink')) return; e.preventDefault(); navigator.clipboard.writeText('https://claude.ai/artifact/Xd9wCSkjQvGnHx9Dq7voJ8').then(() => toast('Link copied. Paste it into Firefox.'), () => toast('Copy was blocked. Copy the address bar link by hand.', true)); });

// ---- Start-up ----
function showApp() { $('#auth').classList.add('hidden'); if (!S.user.verified) return startKyc(); $('#kyc').classList.add('hidden'); $('#app').classList.remove('hidden'); drawQR(); renderAll(); go('dashboard'); setSub('send'); }
if (S.session && S.user) showApp(); else document.documentElement.dataset.theme = S.dark ? 'dark' : 'light';

