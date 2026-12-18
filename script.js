(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rp = n => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Math.round(n || 0));
const num = v => { const n = parseFloat(v); return isFinite(n) && n > 0 ? n : 0; };
const bytes = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icons = () => { if (window.lucide) window.lucide.createIcons(); };
const today = () => new Date().toISOString().slice(0, 10);
const fdate = v => { const d = new Date(v + 'T00:00:00'); return isNaN(d) ? '-' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };
const okImg = f => /^image\/(jpeg|png|webp)$/.test(f.type);
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

function toast(msg, type) {
  const t = document.createElement('div');
  t.className = 'toast' + (type === 'err' ? ' err' : '');
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (!ok) { toast('Gagal menyalin teks.', 'err'); return; }
  }
  toast('Teks berhasil disalin.');
}

/* ---------- Parallax & Pinned ---------- */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 768px)');
const l1 = $('.l1'), l2 = $('.l2'), ht = $('.hero-text');
const pin = $('.pin'), track = $('.track'), bar = $('.pin-bar span'), tw = $('.track-wrap');
let ticking = false;

function frame() {
  ticking = false;
  const y = window.scrollY;
  if (!reduce.matches && y < window.innerHeight * 1.5) {
    l1.style.transform = `translate3d(0,${(y * 0.18).toFixed(1)}px,0)`;
    l2.style.transform = `translate3d(0,${(y * 0.32).toFixed(1)}px,0)`;
    ht.style.transform = `translate3d(0,${(y * -0.12).toFixed(1)}px,0)`;
  }
  if (mobile.matches) { track.style.transform = ''; return; }
  const total = pin.offsetHeight - window.innerHeight;
  const p = Math.min(1, Math.max(0, -pin.getBoundingClientRect().top / total));
  const max = Math.max(0, track.scrollWidth - tw.clientWidth + 40);
  track.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
  bar.style.transform = `scaleX(${p.toFixed(3)})`;
}
const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
addEventListener('scroll', req, { passive: true });
addEventListener('resize', req);
tw.addEventListener('scroll', () => {
  if (!mobile.matches) return;
  const m = tw.scrollWidth - tw.clientWidth;
  bar.style.transform = `scaleX(${m ? (tw.scrollLeft / m).toFixed(3) : 0})`;
}, { passive: true });
$('#yr').textContent = new Date().getFullYear();
frame();

/* ---------- Modal ---------- */
const back = $('#modal'), mbody = $('#mbody');
let lastFocus = null, cleanups = [];

function openModal(title, html, init) {
  lastFocus = document.activeElement;
  $('#mt').textContent = title;
  mbody.innerHTML = html;
  back.classList.add('open');
  back.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  icons();
  if (init) init(mbody);
  $('.x', back).focus();
}
function closeModal() {
  if (!back.classList.contains('open')) return;
  cleanups.forEach(f => f()); cleanups = [];
  back.classList.remove('open');
  back.setAttribute('aria-hidden', 'true');
  mbody.innerHTML = '';
  document.body.style.overflow = '';
  if (lastFocus) lastFocus.focus();
}
$('.x', back).addEventListener('click', closeModal);
back.addEventListener('click', e => { if (e.target === back) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
back.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const f = $$('button,input,select,textarea,[tabindex="0"]', back).filter(x => !x.disabled && x.offsetParent);
  if (!f.length) return;
  const a = f[0], z = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
  else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
});

function tabs(m) {
  const btns = $$('.tabs button', m), panes = $$('.pane', m);
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.setAttribute('aria-selected', String(x === b)));
    panes.forEach(p => { p.hidden = p.id !== b.dataset.tab; });
  }));
}

function dropzone(zone, input, multiple, onFiles) {
  const handle = list => {
    const files = [...list], good = files.filter(okImg);
    if (good.length < files.length) toast('Sebagian file tidak valid. Gunakan JPG, PNG, atau WebP.', 'err');
    if (good.length) onFiles(multiple ? good : [good[0]]);
  };
  zone.addEventListener('click', () => input.click());
  zone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  ['dragenter', 'dragover'].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.remove('over'); }));
  zone.addEventListener('drop', e => handle(e.dataTransfer.files));
  input.addEventListener('change', () => { handle(input.files); input.value = ''; });
}

/* ---------- Alat 1: Kompresor ---------- */
const T1 = `
<div class="drop" id="d1" tabindex="0" role="button" aria-label="Pilih atau seret foto"><i data-lucide="image-up"></i><p>Seret foto ke sini atau klik untuk memilih</p><small>JPG, PNG, WebP</small><input type="file" id="f1" accept="image/jpeg,image/png,image/webp" hidden></div>
<div class="g2">
  <label>Format output<select id="fmt"><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option><option value="image/png">PNG</option></select></label>
  <label>Lebar maksimal<select id="mw"><option value="0">Asli</option><option value="1920">1920 px</option><option value="1280">1280 px</option><option value="800">800 px</option></select></label>
</div>
<label>Kualitas: <b id="qv" class="mono">80%</b><input type="range" id="q" min="10" max="100" value="80"></label>
<div class="pv" id="out1" hidden>
  <img id="pv1" alt="Pratinjau hasil">
  <div class="stat">
    <div><span>Sebelum</span><b id="sb"></b></div>
    <div><span>Sesudah</span><b id="sa"></b></div>
    <div><span>Penghematan</span><b id="ss" class="good"></b></div>
    <button class="btn pri" id="dl1" type="button"><i data-lucide="download"></i>Unduh Hasil</button>
  </div>
</div>`;

function tool1(m) {
  let src = null, url = '', name = 'foto', ext = 'jpg', timer;
  const run = () => {
    if (!src) return;
    const mw = +$('#mw', m).value, fmt = $('#fmt', m).value, q = $('#q', m).value / 100;
    let w = src.naturalWidth, h = src.naturalHeight;
    if (mw && w > mw) { h = Math.round(h * mw / w); w = mw; }
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    if (fmt === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
    x.drawImage(src, 0, 0, w, h);
    c.toBlob(b => {
      if (!b || b.type !== fmt) { toast('Browser tidak mendukung format ini.', 'err'); return; }
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(b);
      ext = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' }[fmt];
      $('#pv1', m).src = url;
      const before = src._size, diff = (1 - b.size / before) * 100;
      $('#sb', m).textContent = bytes(before);
      $('#sa', m).textContent = bytes(b.size);
      const s = $('#ss', m);
      s.textContent = diff >= 0 ? diff.toFixed(1) + '% hemat' : Math.abs(diff).toFixed(1) + '% lebih besar';
      s.className = diff >= 0 ? 'good' : '';
      $('#out1', m).hidden = false;
    }, fmt, q);
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(run, 150); };
  dropzone($('#d1', m), $('#f1', m), false, async ([f]) => {
    const u = URL.createObjectURL(f);
    try { src = await loadImg(u); src._size = f.size; name = f.name.replace(/\.[^.]+$/, ''); run(); }
    catch (e) { toast('Gambar tidak dapat dibaca.', 'err'); }
    finally { URL.revokeObjectURL(u); }
  });
  $('#q', m).addEventListener('input', e => { $('#qv', m).textContent = e.target.value + '%'; later(); });
  $('#fmt', m).addEventListener('change', later);
  $('#mw', m).addEventListener('change', later);
  $('#dl1', m).addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = url; a.download = `${name}-lokalkit.${ext}`;
    document.body.appendChild(a); a.click(); a.remove();
  });
  cleanups.push(() => { if (url) URL.revokeObjectURL(url); clearTimeout(timer); });
}

/* ---------- Alat 2: Foto ke PDF ---------- */
const T2 = `
<div class="drop" id="d2" tabindex="0" role="button" aria-label="Pilih beberapa foto"><i data-lucide="images"></i><p>Seret beberapa foto ke sini atau klik untuk memilih</p><small>JPG, PNG, WebP</small><input type="file" id="f2" accept="image/jpeg,image/png,image/webp" multiple hidden></div>
<div class="g2">
  <label>Ukuran kertas<select id="paper"><option value="a4">A4</option><option value="letter">Letter</option></select></label>
  <label>Orientasi<select id="ori"><option value="auto">Otomatis</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
</div>
<p class="mono" id="cnt2" style="color:var(--text-secondary)">0 foto</p>
<ul class="plist" id="l2"></ul>
<button class="btn pri" id="mk2" type="button"><i data-lucide="file-down"></i>Buat &amp; Unduh PDF</button>`;

function tool2(m) {
  let items = [];
  const list = $('#l2', m);
  const render = () => {
    list.innerHTML = items.map((it, i) => `<li><img src="${it.url}" alt="Foto ${i + 1}"><span class="nm">${i + 1}. ${esc(it.file.name)}</span><span class="mono">${bytes(it.file.size)}</span>
      <button type="button" data-a="up" data-i="${i}" aria-label="Naikkan foto ${i + 1}" ${i ? '' : 'disabled'}><i data-lucide="arrow-up"></i></button>
      <button type="button" data-a="dn" data-i="${i}" aria-label="Turunkan foto ${i + 1}" ${i < items.length - 1 ? '' : 'disabled'}><i data-lucide="arrow-down"></i></button>
      <button type="button" data-a="rm" data-i="${i}" aria-label="Hapus foto ${i + 1}"><i data-lucide="trash-2"></i></button></li>`).join('');
    $('#cnt2', m).textContent = items.length + ' foto';
    icons();
  };
  dropzone($('#d2', m), $('#f2', m), true, files => {
    files.forEach(f => items.push({ file: f, url: URL.createObjectURL(f) }));
    render();
  });
  list.addEventListener('click', e => {
    const b = e.target.closest('button[data-a]');
    if (!b) return;
    const i = +b.dataset.i, a = b.dataset.a;
    if (a === 'rm') { URL.revokeObjectURL(items[i].url); items.splice(i, 1); }
    else { const j = a === 'up' ? i - 1 : i + 1; [items[i], items[j]] = [items[j], items[i]]; }
    render();
  });
  $('#mk2', m).addEventListener('click', async e => {
    const btn = e.currentTarget;
    if (!items.length) { toast('Pilih minimal satu foto dulu.', 'err'); return; }
    const J = window.jspdf && window.jspdf.jsPDF;
    if (!J) { toast('Pustaka PDF belum termuat. Periksa koneksi internet.', 'err'); return; }
    btn.disabled = true;
    try {
      const fmt = $('#paper', m).value, ori = $('#ori', m).value;
      let pdf = null;
      for (const it of items) {
        const im = await loadImg(it.url);
        const o = ori === 'auto' ? (im.naturalWidth > im.naturalHeight ? 'l' : 'p') : ori[0];
        if (!pdf) pdf = new J({ orientation: o, unit: 'mm', format: fmt }); else pdf.addPage(fmt, o);
        const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), mg = 10;
        const s = Math.min((W - 2 * mg) / im.naturalWidth, (H - 2 * mg) / im.naturalHeight);
        const w = im.naturalWidth * s, h = im.naturalHeight * s;
        const k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(im, 0, 0, c.width, c.height);
        pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', (W - w) / 2, (H - h) / 2, w, h);
      }
      pdf.save('lokalkit-foto.pdf');
      toast('PDF berhasil dibuat.');
    } catch (err) { toast('Gagal membuat PDF. Coba foto lain.', 'err'); }
    btn.disabled = false;
  });
  cleanups.push(() => items.forEach(it => URL.revokeObjectURL(it.url)));
}

/* ---------- Alat 3: Nota & Surat ---------- */
const rowHtml = () => `<div class="row"><input class="in-n" placeholder="Nama barang" aria-label="Nama barang"><input class="in-q" type="number" min="0" value="1" aria-label="Jumlah"><input class="in-p" type="number" min="0" placeholder="Harga satuan" aria-label="Harga satuan"><button type="button" data-rm aria-label="Hapus baris"><i data-lucide="x"></i></button></div>`;
const T3 = `
<div class="tabs" role="tablist"><button type="button" role="tab" data-tab="p-nota" aria-selected="true">Nota / Invoice</button><button type="button" role="tab" data-tab="p-surat" aria-selected="false">Surat Izin</button></div>
<div class="pane" id="p-nota">
  <div class="g2"><label>Nama toko<input id="n-toko" placeholder="Toko Berkah"></label><label>Nama pembeli<input id="n-beli" placeholder="Nama pembeli"></label></div>
  <label>Tanggal<input id="n-tgl" type="date"></label>
  <div id="rows">${rowHtml()}</div>
  <button class="btn" id="addrow" type="button" style="margin-bottom:1rem"><i data-lucide="plus"></i>Tambah baris</button>
  <div class="g2"><label>Diskon (%)<input id="n-disc" type="number" min="0" max="100" value="0"></label><label>Pajak (%)<input id="n-tax" type="number" min="0" max="100" value="0"></label></div>
  <div class="doc" id="doc-nota"></div>
</div>
<div class="pane" id="p-surat" hidden>
  <div class="g2"><label>Jenis izin<select id="s-jenis"><option value="sekolah">Izin Sekolah</option><option value="kerja">Izin Kerja</option></select></label><label>Tanggal izin<input id="s-tgl" type="date"></label></div>
  <div class="g2"><label>Nama pengirim<input id="s-nama" placeholder="Nama lengkap"></label><label>Tujuan / penerima<input id="s-tujuan" placeholder="Bapak/Ibu Wali Kelas"></label></div>
  <label>Alasan<textarea id="s-alasan" rows="3" placeholder="Contoh: sakit demam"></textarea></label>
  <div class="doc" id="doc-surat"></div>
</div>
<div class="acts"><button class="btn" id="cp3" type="button"><i data-lucide="copy"></i>Salin Teks</button><button class="btn pri" id="pr3" type="button"><i data-lucide="printer"></i>Cetak / Simpan PDF</button></div>`;

function tool3(m) {
  $('#n-tgl', m).value = today(); $('#s-tgl', m).value = today();
  let text = { nota: '', surat: '' };
  const active = () => $('#p-nota', m).hidden ? 'surat' : 'nota';

  const nota = () => {
    const items = $$('.row', m).map(r => ({ n: $('.in-n', r).value.trim(), q: num($('.in-q', r).value), p: num($('.in-p', r).value) })).filter(i => i.n || i.p);
    const sub = items.reduce((a, i) => a + i.q * i.p, 0);
    const disc = sub * Math.min(100, num($('#n-disc', m).value)) / 100;
    const tax = (sub - disc) * Math.min(100, num($('#n-tax', m).value)) / 100;
    const total = sub - disc + tax;
    const toko = $('#n-toko', m).value.trim() || 'Nama Toko', beli = $('#n-beli', m).value.trim() || '-', tgl = fdate($('#n-tgl', m).value);
    $('#doc-nota', m).innerHTML = `<h3>${esc(toko)}</h3><div>NOTA PEMBELIAN<br>Tanggal: ${esc(tgl)}<br>Pembeli: ${esc(beli)}</div>
      <table><thead><tr><th>Barang</th><th class="r">Qty</th><th class="r">Harga</th><th class="r">Jumlah</th></tr></thead><tbody>
      ${items.map(i => `<tr><td>${esc(i.n || '-')}</td><td class="r">${i.q}</td><td class="r">${rp(i.p)}</td><td class="r">${rp(i.q * i.p)}</td></tr>`).join('') || '<tr><td colspan="4">Belum ada barang</td></tr>'}
      </tbody></table><div class="r">Subtotal: ${rp(sub)}<br>Diskon: -${rp(disc)}<br>Pajak: ${rp(tax)}<br><b>Grand Total: ${rp(total)}</b></div>`;
    text.nota = [toko, 'NOTA PEMBELIAN', `Tanggal: ${tgl}`, `Pembeli: ${beli}`, '', ...items.map(i => `${i.n || '-'} | ${i.q} x ${rp(i.p)} = ${rp(i.q * i.p)}`), '', `Subtotal: ${rp(sub)}`, `Diskon: -${rp(disc)}`, `Pajak: ${rp(tax)}`, `Grand Total: ${rp(total)}`].join('\n');
  };
  const surat = () => {
    const kerja = $('#s-jenis', m).value === 'kerja';
    const nama = $('#s-nama', m).value.trim() || '[Nama Pengirim]';
    const tujuan = $('#s-tujuan', m).value.trim() || (kerja ? 'Bapak/Ibu Pimpinan' : 'Bapak/Ibu Wali Kelas');
    const alasan = $('#s-alasan', m).value.trim() || '[alasan izin]';
    const tgl = fdate($('#s-tgl', m).value);
    const t = `Perihal: Permohonan Izin ${kerja ? 'Tidak Masuk Kerja' : 'Tidak Masuk Sekolah'}\n\nKepada Yth.\n${tujuan}\ndi tempat\n\nDengan hormat,\n\nSaya yang bertanda tangan di bawah ini:\nNama : ${nama}\n\nDengan ini mengajukan permohonan izin tidak masuk ${kerja ? 'kerja' : 'sekolah'} pada tanggal ${tgl} dikarenakan ${alasan}.\n\nDemikian surat ini saya sampaikan. Atas perhatian dan pengertian ${tujuan}, saya ucapkan terima kasih.\n\nHormat saya,\n\n\n\n(${nama})`;
    text.surat = t;
    $('#doc-surat', m).textContent = t;
  };
  const all = () => { nota(); surat(); };
  m.addEventListener('input', all);
  m.addEventListener('change', all);
  $('#addrow', m).addEventListener('click', () => { $('#rows', m).insertAdjacentHTML('beforeend', rowHtml()); icons(); });
  $('#rows', m).addEventListener('click', e => {
    const b = e.target.closest('[data-rm]');
    if (!b) return;
    if ($$('.row', m).length > 1) { b.closest('.row').remove(); nota(); }
    else { $$('input', b.closest('.row')).forEach(i => { i.value = i.classList.contains('in-q') ? '1' : ''; }); nota(); }
  });
  $('#cp3', m).addEventListener('click', () => copyText(text[active()]));
  $('#pr3', m).addEventListener('click', () => {
    const doc = $(active() === 'nota' ? '#doc-nota' : '#doc-surat', m);
    const root = $('#print-root');
    root.innerHTML = '';
    root.appendChild(doc.cloneNode(true));
    window.print();
  });
  tabs(m);
  all();
}
addEventListener('afterprint', () => { $('#print-root').innerHTML = ''; });

/* ---------- Alat 4: Kalkulator ---------- */
const T4 = `
<div class="tabs" role="tablist"><button type="button" role="tab" data-tab="p-hpp" aria-selected="true">HPP &amp; Margin Usaha</button><button type="button" role="tab" data-tab="p-tab" aria-selected="false">Target Tabungan</button></div>
<div class="pane" id="p-hpp">
  <div class="g2"><label>Biaya bahan baku / modal (Rp)<input id="h-bahan" type="number" min="0" placeholder="500000"></label><label>Biaya operasional / kemasan (Rp)<input id="h-ops" type="number" min="0" placeholder="100000"></label>
  <label>Jumlah unit produksi<input id="h-unit" type="number" min="1" placeholder="50"></label><label>Target margin keuntungan (%)<input id="h-margin" type="number" min="0" value="30"></label></div>
  <div class="res" id="r-hpp"></div>
</div>
<div class="pane" id="p-tab" hidden>
  <div class="g2"><label>Nominal target (Rp)<input id="t-target" type="number" min="0" placeholder="10000000"></label><label>Tabungan saat ini (Rp)<input id="t-now" type="number" min="0" placeholder="1000000"></label></div>
  <label>Tenggat waktu (bulan)<input id="t-bln" type="number" min="1" placeholder="12"></label>
  <div class="res" id="r-tab"></div>
</div>`;

function tool4(m) {
  const cell = (l, v) => `<div><small>${l}</small><b>${v}</b></div>`;
  const hpp = () => {
    const modal = num($('#h-bahan', m).value) + num($('#h-ops', m).value), unit = num($('#h-unit', m).value), mg = num($('#h-margin', m).value);
    const per = unit ? modal / unit : 0, jual = per * (1 + mg / 100), laba = jual - per;
    $('#r-hpp', m).innerHTML = cell('Total Modal', rp(modal)) + cell('HPP per Unit', rp(per)) + cell('Harga Jual Rekomendasi', rp(jual)) + cell('Laba Bersih per Unit', rp(laba)) + cell('Estimasi Laba Total', rp(laba * unit));
  };
  const tab = () => {
    const sisa = Math.max(0, num($('#t-target', m).value) - num($('#t-now', m).value)), b = num($('#t-bln', m).value);
    const bulan = b ? sisa / b : 0, minggu = b ? sisa / (b * 52 / 12) : 0, hari = b ? sisa / (b * 365 / 12) : 0;
    $('#r-tab', m).innerHTML = cell('Sisa yang Perlu Dikumpulkan', rp(sisa)) + cell('Per Bulan', rp(bulan)) + cell('Per Minggu', rp(minggu)) + cell('Per Hari', rp(hari));
  };
  m.addEventListener('input', () => { hpp(); tab(); });
  tabs(m); hpp(); tab();
}

/* ---------- Info ---------- */
const INFO = {
  about: ['Tentang LokalKit', `<div class="info"><p>LokalKit adalah kumpulan alat digital gratis untuk kebutuhan sehari-hari: kompres foto, foto ke PDF, nota dan surat izin, serta kalkulator HPP dan tabungan.</p><p>Semua alat berjalan sepenuhnya di browser Anda. Tidak ada akun, tidak ada watermark, dan tidak ada server yang memproses file Anda.</p></div>`],
  contact: ['Kontak', `<div class="info"><p>Punya saran atau menemukan masalah? Kirim pesan ke <a href="mailto:halo@GANTI-DOMAIN-ANDA.com">halo@GANTI-DOMAIN-ANDA.com</a>.</p><p>Kami membaca setiap masukan dan membalas secepat mungkin.</p></div>`],
  privacy: ['Kebijakan Privasi', `<div class="info"><p><b>Tidak ada file yang diunggah atau disimpan di server mana pun.</b> Seluruh pemrosesan foto, pembuatan PDF, nota, surat, dan perhitungan berjalan di browser Anda sendiri.</p><p>Data yang Anda ketik atau pilih hanya ada di memori perangkat selama halaman terbuka, lalu hilang saat Anda menutup alat atau halaman.</p><p>LokalKit tidak meminta akun dan tidak menjual data pribadi. Jika iklan ditampilkan, penyedia iklan pihak ketiga (misalnya Google AdSense) dapat memakai cookie sesuai kebijakan mereka sendiri; file Anda tetap tidak pernah dikirim ke mereka.</p></div>`]
};
const TOOLS = {
  t1: ['Kompresor & Konverter Foto', T1, tool1],
  t2: ['Foto ke PDF', T2, tool2],
  t3: ['Generator Nota & Surat Izin', T3, tool3],
  t4: ['Kalkulator HPP & Target Tabungan', T4, tool4]
};
$$('[data-open]').forEach(b => b.addEventListener('click', () => { const t = TOOLS[b.dataset.open]; openModal(t[0], t[1], t[2]); }));
$$('[data-info]').forEach(b => b.addEventListener('click', () => { const t = INFO[b.dataset.info]; openModal(t[0], t[1]); }));
icons();
})();
