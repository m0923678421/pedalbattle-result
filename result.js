// PedalBattle 成績卡: draws one game's result from the numbers in the link (after the #).
// Nothing is sent anywhere: the part after # never leaves the phone. See README.md for the fields.
(() => {
  const SITE = window.PB_SITE || {};
  const DEMO = 'v=1&m=hp&d=202612121530&t=30&s=' + encodeURIComponent('範例單車店') + '&n=' + encodeURIComponent('小明|阿傑') +
    '&ig=example_bikeshop&w=0&hp=100,55&avg=200,181&max=212,254&cad=87,86&hr=131,128&bu=0,1&me=0';
  const raw = location.hash.replace(/^#/, '');
  // the short forms the game writes: 2~m~yymmddhhmm~t~b~n~w~hp~avg~max~cad~hr~bu~pc~s~ig (v1.85),
  // 3~… the same with n and s as base64url of their UTF-8 (v1.86: only plain URL letters)
  // (v1.99: a 16th field, the game's 比賽編號 such as 1114-07)
  const SHORT = ['m', 'd', 't', 'b', 'n', 'w', 'hp', 'avg', 'max', 'cad', 'hr', 'bu', 'pc', 's', 'ig', 'id'];
  const dec = (x) => { try { return decodeURIComponent(x); } catch { return x; } };
  const unb64 = (x) => {
    try {
      const bin = atob(x.replace(/-/g, '+').replace(/_/g, '/'));
      return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
    } catch { return ''; }
  };
  const fromShort = (r) => {
    const f = r.split('~').map(dec), p = new URLSearchParams('v=2');
    if (f[0] === '3') { if (f[5]) f[5] = unb64(f[5]); if (f[14]) f[14] = unb64(f[14]); }
    SHORT.forEach((k, i) => f[i + 1] && p.set(k, f[i + 1]));
    // (v2.24) 競賽: ~contestName~badges~sponsorIg~sponsorKey after the id (names and badges base64url)
    if (f[0] === '3' && f[17]) {
      p.set('cn', unb64(f[17]));
      if (f[18]) p.set('cb', unb64(f[18]));
      if (f[19]) p.set('cig', f[19]);
      if (f[20]) p.set('ck', f[20]);
    }
    p.set('m', { h: 'hp', a: 'avg', f: 'ftp' }[p.get('m')] || 'hp');
    if (/^\d{10}$/.test(p.get('d') || '')) p.set('d', '20' + p.get('d'));
    return p;
  };
  // 4~m~yymmddhhmm~planned~b~names~games~s~ig: 連續自動開始's 總成績 (v1.90), every game of a
  // series; names = every rider once, games '.'-joined "i0,i1,w,t,a0,a1,x0,x1,h0,h1,p0,p1"
  const series = /^4~/.test(raw) ? (() => {
    const f = raw.split('~');
    const num = (x) => (x === '' || x == null || isNaN(+x) ? null : +x);
    const games = (f[6] || '').split('.').filter(Boolean).slice(0, 30).map((g) => {
      const v = g.split(',').map(num);
      return { who: [v[0], v[1]], winner: v[2], seconds: v[3], avg: [v[4], v[5]], max: [v[6], v[7]], hp: [v[8], v[9]], pct: [v[10], v[11]] };
    });
    const p = new URLSearchParams('v=4');
    p.set('m', { h: 'hp', a: 'avg', f: 'ftp' }[f[1]] || 'hp');
    if (/^\d{10}$/.test(f[2] || '')) p.set('d', '20' + f[2]);
    if (f[4]) p.set('b', f[4]);
    p.set('n', unb64(f[5] || '') || 'P1|P2');
    if (f[7]) p.set('s', unb64(f[7]));
    if (f[8]) p.set('ig', f[8]);
    // (v1.99) each game's 比賽編號, '.'-joined
    (f[9] || '').split('.').forEach((id, i) => games[i] && (games[i].id = /^\d{6}-\d{2,3}$/.test(id) ? id : null));
    return { games, planned: num(f[3]), q: p, noSave: f[10] === 'z' };
  })() : null;
  const isShort = /^[234]~/.test(raw);
  const isDemo = !isShort && !/(^|&)v=/.test(raw);
  const q = series ? series.q : isShort ? fromShort(raw) : new URLSearchParams(isDemo ? DEMO : raw);
  // (v2.29) the venue's host may turn picture saving off: format 3 field 21 / format 4 field 10 = 'z'
  const noSave = series ? series.noSave : /^3~/.test(raw) && raw.split('~')[21] === 'z';
  const pair = (k) => (q.get(k) || '').split(',').map((x) => (x === '' || isNaN(+x) ? null : +x));
  const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, '').slice(0, n);
  const handle = (s) => clean(s, 30).replace(/^@/, '').replace(/[^\w.]/g, '');
  const names = (q.get('n') || 'P1|P2').split('|').map((s, i) => clean(s, 30) || 'P' + (i + 1));
  const R = {
    mode: q.get('m') || 'hp', shop: clean(q.get('s'), 30), ig: handle(q.get('ig')), brand: clean(q.get('b'), 40).replace(/[^\w-]/g, ''),
    names, winner: q.get('w') === null ? null : +q.get('w'),
    seconds: +q.get('t') || null, date: q.get('d') || '', hp: pair('hp'), avg: pair('avg'), max: pair('max'),
    cad: pair('cad'), hr: pair('hr'), burst: pair('bu'), pct: pair('pc'),
    id: /^\d{6}-\d{2,3}$/.test(q.get('id') || '') ? q.get('id') : '',
    contest: q.get('cn') ? { name: clean(q.get('cn'), 30), badges: (q.get('cb') || '').split('|').map((x) => clean(x, 12)), ig: handle(q.get('cig')), key: clean(q.get('ck'), 40).replace(/[^\w-]/g, '') } : null,
  };
  // 比賽編號 on the card: one game's, or a series' first to last (#261114-07～09)
  const gameIds = () => {
    if (!series) return R.id ? '#' + R.id : '';
    const ids = series.games.map((g) => g.id).filter(Boolean);
    if (!ids.length) return '';
    const a = ids[0], b = ids[ids.length - 1];
    return '#' + a + (b !== a ? '～' + (b.slice(0, 6) === a.slice(0, 6) ? b.slice(7) : b) : '');
  };
  let me = q.get('me') === '1' ? 1 : 0;
  const MODE = { hp: '血條對戰', avg: '平均功率賽', ftp: 'FTP％血條對戰' };
  const COLOR = ['#ff4d4d', '#3da5ff', '#3ddc84', '#ffb340', '#c77dff', '#ff6fb5', '#4dd8e8', '#f4f6fb'];
  const cv = document.getElementById('card');
  const c = cv.getContext('2d');
  const FONT = 'system-ui, -apple-system, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  const font = (px, w = 700) => (c.font = `${w} ${px}px ${FONT}`);
  const fit = (text, px, max, w = 800) => { let s = px; do { font(s, w); s -= 4; } while (c.measureText(text).width > max && s > 24); };
  const when = () => {
    const m = /^(\d{4})(\d\d)(\d\d)(\d\d)?(\d\d)?/.exec(R.date);
    return m ? `${m[1]}/${m[2]}/${m[3]}${m[4] ? `  ${m[4]}:${m[5] || '00'}` : ''}` : '';
  };
  const art = { bg: null, logo: null, pb: null, sponsor: null }; // the pictures, each drawn once it has loaded
  const shadow = (blur, color = 'rgba(0,0,0,.75)') => { c.shadowColor = color; c.shadowBlur = blur; };
  const box = (x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

  function draw() {
    const W = 1080, H = 1920, col = COLOR[me % COLOR.length];
    c.save();
    c.fillStyle = '#0b0e17'; c.fillRect(0, 0, W, H);
    // the game poster behind everything, dimmed so the numbers read
    if (art.bg) {
      const s = Math.max(W / art.bg.width, H / art.bg.height);
      c.globalAlpha = 0.55;
      c.drawImage(art.bg, (W - art.bg.width * s) / 2, (H - art.bg.height * s) / 2, art.bg.width * s, art.bg.height * s);
      c.globalAlpha = 1;
    }
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(11,14,23,.9)'); g.addColorStop(0.24, 'rgba(11,14,23,.72)'); g.addColorStop(0.5, 'rgba(11,14,23,.86)'); g.addColorStop(1, 'rgba(11,14,23,.96)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W / 2, 760, 40, W / 2, 760, 820);
    g.addColorStop(0, col + '66'); g.addColorStop(1, col + '00');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // a frame in the rider's colour
    c.strokeStyle = col; c.lineWidth = 10; c.beginPath(); c.roundRect(24, 24, W - 48, H - 48, 44); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';

    // top: the shop's logo (or its name), its IG, what was played and when
    let y = 96;
    shadow(24);
    if (art.logo) {
      const max = series ? 190 : 300, s = Math.min(max / art.logo.height, 760 / art.logo.width);
      const w = art.logo.width * s, h = art.logo.height * s;
      c.drawImage(art.logo, (W - w) / 2, y, w, h); y += h + 26;
    } else if (R.shop) { c.fillStyle = '#f4f6fb'; fit(R.shop, 72, 900); c.fillText(R.shop, W / 2, y + 90); y += 130; }
    if (art.logo && R.shop) { c.fillStyle = '#f4f6fb'; fit(R.shop, 44, 900, 700); c.fillText(R.shop, W / 2, y + 30); y += 62; }
    if (R.ig) { c.fillStyle = '#c9d0e0'; font(36, 600); c.fillText('@' + R.ig, W / 2, y + 26); y += 52; }
    const meta = [MODE[R.mode] || '', series ? `連續 ${series.games.length} 場` : R.seconds ? R.seconds + ' 秒' : '', when(), gameIds()].filter(Boolean).join('  ·  ');
    font(32, 600);
    const mw = c.measureText(meta).width + 56;
    shadow(0);
    box((W - mw) / 2, y + 8, mw, 58, 29, 'rgba(255,255,255,.12)');
    c.fillStyle = '#e6eaf3'; c.fillText(meta, W / 2, y + 49);

    if (series) drawSeries(W, col);
    else drawOne(W, col);
    bottom(W, H);
    contestMarks(W);
    c.restore();
  }

  // 連續 N 場: this rider's games, their wins, the average of their averages, each game a line
  const mine = (k) => (series?.games || []).map((g, n) => ({ ...g, n: n + 1, side: g.who[0] === k ? 0 : g.who[1] === k ? 1 : -1 })).filter((g) => g.side >= 0);
  const seriesSum = (k) => {
    const g = mine(k), avgs = g.map((x) => x.avg[x.side]).filter((v) => v != null), maxs = g.map((x) => x.max[x.side]).filter((v) => v != null);
    return {
      games: g, wins: g.filter((x) => x.winner === x.side).length, ties: g.filter((x) => x.winner === 2).length,
      avg: avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length) : null,
      bestAvg: avgs.length ? Math.max(...avgs) : null, max: maxs.length ? Math.max(...maxs) : null,
    };
  };
  function drawSeries(W, col) {
    const S = seriesSum(me), N = S.games.length;
    c.textAlign = 'center';
    shadow(30);
    c.fillStyle = col; fit(R.names[me], 130, 940, 900); c.fillText(R.names[me], W / 2, 640);
    c.fillStyle = '#ffe066'; font(66, 900);
    c.fillText(`${N} 場  勝 ${S.wins} 場${S.ties ? `  平手 ${S.ties}` : ''}`, W / 2, 735);
    shadow(40, 'rgba(255,200,40,.45)');
    c.fillStyle = '#ffe066'; font(210, 900);
    c.fillText(S.avg === null ? '--' : String(S.avg), W / 2, 935);
    shadow(16);
    c.fillStyle = '#f4f6fb'; font(40, 700); c.fillText(`${N} 場平均功率  W`, W / 2, 992);
    shadow(0);
    const boxes = [['最高功率', S.max, 'W'], ['單場最佳平均', S.bestAvg, 'W']].filter((b) => b[1] != null);
    const gap = 24, x0 = 72, bw = (W - 2 * x0 - gap) / 2, bh = 120;
    boxes.forEach(([label, v, unit], i) => {
      const x = x0 + (boxes.length === 1 ? (bw + gap) / 2 : i * (bw + gap)), yy = 1024;
      box(x, yy, bw, bh, 22, 'rgba(18,22,34,.82)');
      c.textAlign = 'left'; c.fillStyle = '#9aa3b8'; font(28, 600); c.fillText(label, x + 24, yy + 44);
      c.fillStyle = '#f4f6fb'; font(56, 800); const t = String(Math.round(v)); c.fillText(t, x + 24, yy + 104);
      const tw = c.measureText(t).width; c.fillStyle = '#9aa3b8'; font(28, 600); c.fillText(unit, x + 32 + tw, yy + 104);
    });
    // each game: number, opponent, average W, how it ended
    const top = 1176, room = 1662 - top, rh = Math.min(84, room / Math.max(1, N)), px = Math.max(18, Math.min(40, rh * 0.55));
    S.games.forEach((g, i) => {
      const y = top + i * rh;
      if (i % 2 === 0) box(72, y, W - 144, rh - 4, 12, 'rgba(255,255,255,.06)');
      const mid = y + rh / 2 + px * 0.36, foe = R.names[g.who[1 - g.side]] ?? '';
      c.textAlign = 'left'; c.fillStyle = '#9aa3b8'; font(px, 600); c.fillText(`第 ${g.n} 場`, 96, mid);
      c.fillStyle = '#e6eaf3'; font(px, 600);
      let f = foe; while (c.measureText('vs ' + f).width > 380 && f.length > 1) f = f.slice(0, -1);
      c.fillText('vs ' + (f === foe ? f : f + '…'), 96 + px * 5, mid);
      c.textAlign = 'right';
      const a = g.avg[g.side];
      c.fillStyle = '#f4f6fb'; font(px, 800); c.fillText(a == null ? '--' : `${a} W`, W - 260, mid);
      const won = g.winner === g.side, tie = g.winner === 2;
      c.fillStyle = won ? '#ffe066' : tie ? '#c9d0e0' : '#9aa3b8'; font(px, 900); c.fillText(won ? '勝' : tie ? '平手' : '敗', W - 96, mid);
    });
  }

  function drawOne(W, col) {
    // who and how it ended (placed from the bottom block up, so a tall logo never pushes it off)
    const won = R.winner === me, tie = R.winner === 2;
    shadow(30);
    c.fillStyle = col; fit(R.names[me], 150, 940, 900); c.fillText(R.names[me], W / 2, 760);
    c.fillStyle = won ? '#ffe066' : '#f4f6fb'; font(84, 900);
    c.fillText(R.winner === null ? '完賽' : tie ? '平手' : won ? '獲勝！' : '惜敗', W / 2, 872);
    c.fillStyle = '#c9d0e0'; font(38, 600);
    c.fillText('VS  ' + R.names[1 - me], W / 2, 936);

    // the big number
    const avg = R.avg[me];
    shadow(40, 'rgba(255,200,40,.45)');
    c.fillStyle = '#ffe066'; font(280, 900);
    c.fillText(avg === null ? '--' : String(Math.round(avg)), W / 2, 1212);
    shadow(16);
    c.fillStyle = '#f4f6fb'; font(46, 700); c.fillText('平均功率  W', W / 2, 1284);
    shadow(0);

    // the rest, three per row
    const rows = [
      ['最高功率', R.max[me], 'W'], ['最高踏頻', R.cad[me], 'rpm'], ['最高心率', R.hr[me], 'bpm'],
      R.mode === 'avg' ? null : ['剩餘血量', R.hp[me], ''], R.mode === 'avg' ? null : ['爆發', R.burst[me], '次'],
      R.pct[me] === null || R.pct[me] === undefined ? null : ['FTP', R.pct[me], '%'],
    ].filter((r) => r && r[1] !== null && r[1] !== undefined).slice(0, 6);
    const per = rows.length <= 4 ? 2 : 3, gap = 24, x0 = 72;
    const bw = (W - 2 * x0 - gap * (per - 1)) / per, bh = 150;
    rows.forEach(([label, v, unit], i) => {
      const inRow = Math.min(per, rows.length - Math.floor(i / per) * per);
      const off = ((per - inRow) * (bw + gap)) / 2; // a short last row sits in the middle
      const x = x0 + off + (i % per) * (bw + gap), yy = 1336 + Math.floor(i / per) * (bh + gap);
      box(x, yy, bw, bh, 22, 'rgba(18,22,34,.82)');
      c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 2; c.beginPath(); c.roundRect(x, yy, bw, bh, 22); c.stroke();
      c.textAlign = 'left'; c.fillStyle = '#9aa3b8'; font(30, 600); c.fillText(label, x + 24, yy + 50);
      c.fillStyle = '#f4f6fb'; font(66, 800); const t = String(Math.round(v)); c.fillText(t, x + 24, yy + 122);
      const tw = c.measureText(t).width; c.fillStyle = '#9aa3b8'; font(30, 600); c.fillText(unit, x + 34 + tw, yy + 122);
    });
  }

  // 競賽 (v2.24): this rider's place on a gold ribbon across the top-right corner, the contest's name
  // under it, and the sponsor's logo (sponsors/<key>.png on this site) in the bottom-right corner
  function contestMarks(W) {
    const C = R.contest;
    if (!C) return;
    const badge = C.badges[me] || '';
    if (badge) {
      c.save();
      c.translate(W - 24, 24);
      c.rotate(Math.PI / 4);
      const g = c.createLinearGradient(-260, 0, 260, 0);
      g.addColorStop(0, '#b8860b'); g.addColorStop(0.5, '#ffe066'); g.addColorStop(1, '#b8860b');
      shadow(18);
      c.fillStyle = g; c.fillRect(-240, 92, 480, 76);
      shadow(0);
      c.fillStyle = '#2a1c00'; c.textAlign = 'center';
      fit(badge, 46, 230, 900); c.fillText(badge, 0, 146);
      c.restore();
      c.save();
      c.textAlign = 'right'; c.fillStyle = '#ffe066'; shadow(12);
      fit(C.name, 30, 300, 800); c.fillText(C.name, W - 60, 262);
      c.restore();
    }
    if (art.sponsor) {
      const s = Math.min(84 / art.sponsor.height, 170 / art.sponsor.width);
      const w = art.sponsor.width * s, h = art.sponsor.height * s;
      const x = W - 60 - w, y = 1920 - 80 - h; // (inside the frame, beside the game's logo)
      c.save();
      c.textAlign = 'center'; c.fillStyle = '#9aa3b8'; font(24, 700); c.fillText('贊助', x + w / 2, y - 14);
      shadow(14);
      c.drawImage(art.sponsor, x, y, w, h);
      c.restore();
    }
  }

  function bottom(W, H) {
    // bottom: the game's logo and who made it
    const by = H - 232;
    if (art.pb) {
      const h = 170, w = (art.pb.width / art.pb.height) * h;
      // logo + the two lines, centred together
      font(50, 900); const t1 = c.measureText('PEDALBATTLE').width;
      font(28, 600); const t2 = c.measureText('Powered by DVPBEAR').width + 2;
      const x0 = (W - (w + 22 + Math.max(t1, t2))) / 2;
      shadow(20);
      c.drawImage(art.pb, x0, by, w, h);
      shadow(0);
      c.textAlign = 'left'; c.fillStyle = '#f4f6fb'; font(50, 900); c.fillText('PEDALBATTLE', x0 + w + 22, by + 86);
      c.fillStyle = '#9aa3b8'; font(28, 600); c.fillText('Powered by DVPBEAR', x0 + w + 24, by + 132);
    } else {
      c.textAlign = 'center'; c.fillStyle = '#9aa3b8'; font(30, 600); c.fillText('PedalBattle  ·  Powered by DVPBEAR', W / 2, H - 80);
    }
    if (isDemo) { c.textAlign = 'right'; c.fillStyle = '#ffe066'; font(40, 800); c.fillText('範例', W - 70, by + 100); }
  }

  // which rider's card
  const pick = document.getElementById('pick');
  pick.hidden = false;
  if (series) { // 連續: one button per rider who rode
    const who = R.names.map((_, i) => i).filter((i) => mine(i).length).slice(0, 8);
    pick.innerHTML = who.map((i) => `<button data-me="${i}" style="--c:${COLOR[i % COLOR.length]}"></button>`).join('');
    pick.classList.add('many');
    if (!who.includes(me)) me = who[0] ?? 0;
  }
  pick.querySelectorAll('button').forEach((b) => {
    const i = +b.dataset.me; b.textContent = R.names[i];
    b.onclick = () => { me = i; mark(); draw(); };
  });
  const mark = () => pick.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.me === me));
  document.getElementById('demo').hidden = !isDemo;
  mark(); draw();

  // pictures: same folder, so the saved card can hold them (no outside images)
  const load = (src, then, fallback) => {
    const img = new Image();
    img.onload = () => { then(img); draw(); };
    img.onerror = () => fallback && load(fallback, then);
    img.src = src;
  };
  load('bg.jpg', (i) => (art.bg = i));
  load('pb-logo.png', (i) => (art.pb = i));
  // the customer's logo: brands/<b>.png when the link names one, else the site's default
  const fallbackLogo = SITE.defaultLogo || 'logo.png';
  load(R.brand ? `brands/${R.brand}.png` : fallbackLogo, (i) => (art.logo = i), R.brand ? fallbackLogo : null);
  if (R.contest?.key) load(`sponsors/${R.contest.key}.png`, (i) => (art.sponsor = i));

  // under the card: the shop's and DVPBEAR's Instagram
  const IG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></svg>';
  const link = (id, name, ig) => {
    const a = document.getElementById(id);
    if (!ig) return;
    a.href = 'https://www.instagram.com/' + encodeURIComponent(ig) + '/';
    a.innerHTML = IG;
    a.append(Object.assign(document.createElement('span'), { textContent: name }));
    a.hidden = false;
  };
  link('shopLink', R.shop || '@' + R.ig, R.ig);
  if (R.contest?.ig) link('sponsorLink', '贊助 @' + R.contest.ig, R.contest.ig);
  // DVPBEAR: its link page (site.js dvpbearLink), else its Instagram
  const LINK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
  if (/^https:\/\//.test(SITE.dvpbearLink || '')) {
    const a = document.getElementById('dvpLink');
    a.href = SITE.dvpbearLink; a.innerHTML = LINK; a.append(Object.assign(document.createElement('span'), { textContent: 'DVPBEAR' })); a.hidden = false;
  } else link('dvpLink', 'DVPBEAR', handle(SITE.dvpbearIg));

  const blob = () => new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const fileName = () => `pedalbattle-${(R.date || 'result').slice(0, 12)}.png`;
  async function save() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await blob()); a.download = fileName(); a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  document.getElementById('save').onclick = save;
  if (noSave) {
    document.getElementById('save').hidden = true;
    cv.classList.add('nosave');
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    document.getElementById('share').textContent = '分享成績連結';
  }
  document.getElementById('share').onclick = async () => {
    const file = new File([await blob()], fileName(), { type: 'image/png' });
    // 30 秒平均: the game's real length (a K.O. or an early end gives the time it really took)
    const S = series && seriesSum(me);
    let text = S ? `${R.names[me]} 連續 ${S.games.length} 場 勝 ${S.wins} 場 平均 ${S.avg ?? '--'} W` + (R.shop ? `  ${R.shop}` : '') + (R.ig ? `  @${R.ig}` : '') : `${R.names[me]} ${R.seconds ? R.seconds + ' 秒' : ''}平均 ${R.avg[me] === null ? '--' : Math.round(R.avg[me])} W` + (R.shop ? `  ${R.shop}` : '') + (R.ig ? `  @${R.ig}` : '');
    const C = R.contest, badge = C?.badges[me];
    if (C && badge) text += `  ${C.name} ${badge}` + (C.ig ? `  @${C.ig}` : '');
    try {
      if (noSave) {
        if (navigator.share) await navigator.share({ text, url: location.href });
        else await navigator.clipboard?.writeText(location.href);
        return;
      }
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text });
      else if (navigator.share) await navigator.share({ text, url: location.href });
      else await save();
    } catch (e) { if (e.name !== 'AbortError' && !noSave) save(); }
  };
  // only the part after # changed (a link pasted over the one open): the browser keeps the page as
  // it is, so read the new one
  window.addEventListener('hashchange', () => location.reload());
})();
