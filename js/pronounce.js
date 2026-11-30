/**
 * Aussprache prüfen (Thai) – 20261130
 * Knopf 🎙 neben jedem Thai-Lautsprecher: nach dem Ton nachsprechen, die
 * Spracherkennung (th-TH, Chrome) hört zu, danach Trefferquote und Vergleich.
 *
 * Vergleich je Thai-Zeichen (mit seinen Vokal-/Tonzeichen) über die längste gemeinsame Teilfolge (LCS): Thai
 * schreibt ohne Leerzeichen, und Vokal-/Tonzeichen wiederholen sich so oft,
 * dass ein einfaches "kommt vor" fast immer 100 % ergäbe.
 * Logik des Sprechfensters wie im Chinesisch-Trainer (chinesisch/index.html).
 */
(function () {
  'use strict';

  const WIN_S = 7;          // Sprechzeit in Sekunden
  const SILENCE_MS = 1500;  // nach erkannter Sprache so lange still -> fertig
  let busy = false, stopFn = null, actx = null;

  const ERR = {
    'not-allowed': 'Das Mikrofon ist blockiert. Links neben der Adresse auf das Symbol tippen, dann Berechtigungen, und das Mikrofon erlauben.',
    'service-not-allowed': 'Die Spracherkennung ist blockiert. Bitte die Seite in Chrome öffnen und das Mikrofon erlauben.',
    'audio-capture': 'Es wurde kein Mikrofon gefunden.',
    'network': 'Die Spracherkennung braucht eine Internetverbindung.',
    'language-not-supported': 'Die Spracherkennung kann hier kein Thai. Bitte Chrome nutzen.'
  };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Leerzeichen und Satzzeichen weg; Thai-Wiederholungszeichen ๆ bleibt
  const clean = s => String(s).replace(/[\s.,!?;:'"()\-–…。、？！ฯ]/g, '');

  function beep(f, d) {
    f = f || 880; d = d || 0.25;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.25, actx.currentTime); o.start(); o.stop(actx.currentTime + d);
    } catch (e) { /* ohne Ton weiter */ }
    return new Promise(r => setTimeout(r, (d + 0.15) * 1000));
  }

  // Thai-Zeichen mit ihren Vokal-/Tonzeichen darüber/darunter zusammenhalten (ดี statt ด + ี)
  function clusters(t) {
    return t.match(/.[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]*/gu) || [];
  }

  // Längste gemeinsame Teilfolge: liefert, welche Zeichen von a und b zusammenpassen
  function lcsMatch(a, b) {
    const A = clusters(a), B = clusters(b), n = A.length, m = B.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const okA = new Array(n).fill(false), okB = new Array(m).fill(false);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { okA[i] = okB[j] = true; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
    }
    return { A, B, okA, okB, len: dp[0][0] };
  }

  function score(heard, target) {
    const t = clean(target);
    if (!t.length) return 0;
    return Math.round(lcsMatch(clean(heard), t).len / clusters(t).length * 100);
  }

  function rowHtml(chars, ok) {
    return '<div class="pron-row">' + chars.map((c, i) =>
      '<span class="pron-ch' + (ok[i] ? '' : ' bad') + '">' + esc(c) + '</span>').join('') + '</div>';
  }

  function compareHtml(heard, target) {
    const m = lcsMatch(clean(heard), clean(target));
    return '<div class="pron-lbl">Du hast gesagt (rot = passt nicht):</div>' + rowHtml(m.A, m.okA) +
      '<div class="pron-lbl">Richtig wäre (rot = fehlte bei dir):</div>' + rowHtml(m.B, m.okB);
  }

  // Sprechfenster: continuous + interimResults, Neustart bei vorzeitigem Ende
  function listen(bar) {
    return new Promise(res => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { res({ txt: '', err: 'nosr' }); return; }
      const t0 = Date.now();
      let finals = '', interim = '', done = false, fatal = null, silenceT = null, rec = null;
      const tick = setInterval(() => { bar.style.width = Math.min(100, (Date.now() - t0) / (WIN_S * 10)) + '%'; }, 100);
      const endT = setTimeout(finish, WIN_S * 1000);
      function finish() {
        if (done) return; done = true;
        clearInterval(tick); clearTimeout(endT); clearTimeout(silenceT); stopFn = null;
        try { rec && rec.abort(); } catch (e) { /* schon beendet */ }
        res({ txt: (finals + interim).trim(), err: fatal });
      }
      stopFn = finish;
      function start() {
        if (done) return;
        rec = new SR(); rec.lang = 'th-TH'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
        rec.onresult = e => {
          interim = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const t = e.results[i][0].transcript;
            if (e.results[i].isFinal) finals += t; else interim += t;
          }
          clearTimeout(silenceT); silenceT = setTimeout(finish, SILENCE_MS);
        };
        rec.onerror = e => { if (ERR[e.error]) { fatal = e.error; finish(); } };
        rec.onend = () => {
          if (done) return;
          if (finals || interim) { finish(); return; }
          if (Date.now() - t0 < WIN_S * 1000 - 500) setTimeout(start, 200); else finish();
        };
        try { rec.start(); } catch (e) { setTimeout(start, 300); }
      }
      start();
    });
  }

  // Ergebnisfeld direkt unter der Zeile mit dem Knopf (wird wiederverwendet)
  function resultBox(btn) {
    const row = btn.closest('.thai-row') || btn.parentElement;
    let box = row.nextElementSibling;
    if (!box || !box.classList.contains('pron-res')) {
      box = document.createElement('div');
      box.className = 'pron-res';
      box.addEventListener('click', e => e.stopPropagation()); // Wortliste nicht zuklappen
      row.parentNode.insertBefore(box, row.nextSibling);
    }
    return box;
  }

  window.recordThai = async function (btn, thai) {
    if (busy) { if (stopFn) stopFn(); return; }   // zweites Tippen = früher fertig
    const box = resultBox(btn);
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) {
      box.innerHTML = 'Spracherkennung gibt es nur in Chrome (Android/Desktop). Bitte die Seite dort öffnen.';
      return;
    }
    busy = true;
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* egal */ }
    btn.classList.add('rec');
    box.innerHTML = '🎙 Nach dem Ton auf Thai sprechen: <b class="thai-text">' + esc(thai) + '</b>' +
      '<div class="pron-bar"><div></div></div><div class="pron-hint">Nochmal auf 🎙 tippen = fertig</div>';
    const bar = box.querySelector('.pron-bar div');
    await beep(); await new Promise(r => setTimeout(r, 300));
    const { txt, err } = await listen(bar);
    await beep(440, 0.15);
    btn.classList.remove('rec');
    busy = false;
    if (err) { box.innerHTML = '⚠ ' + esc(ERR[err] || err); return; }
    if (!txt) { box.innerHTML = '🔇 Nichts gehört. Mikrofon prüfen und nochmal auf 🎙 tippen.'; return; }
    const s = score(txt, thai);
    box.innerHTML = '<div class="pron-score">Treffer: <b>' + s + '%</b> ' + (s === 100 ? '👑' : s >= 70 ? '❤️' : '🔁') + '</div>' +
      compareHtml(txt, thai);
  };

  // Für das Audio-Lernen (js/app.js): ein Durchgang Zuhören ohne eigenes Ergebnisfeld
  // check(thai, barEl) -> { txt, err, score, html }; err 'nosr' = keine Spracherkennung
  async function check(thai, bar) {
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) return { txt: '', err: 'nosr', score: 0, html: '' };
    busy = true;
    await beep(); await new Promise(r => setTimeout(r, 300));
    const { txt, err } = await listen(bar || document.createElement('div'));
    await beep(440, 0.15);
    busy = false;
    const s = txt && !err ? score(txt, thai) : 0;
    return { txt, err, score: s, html: txt && !err ? compareHtml(txt, thai) : '' };
  }

  window.PRONOUNCE = {
    score, check,
    stop: () => { if (stopFn) stopFn(); },
    errText: e => e === 'nosr' ? 'Spracherkennung gibt es nur in Chrome.' : (ERR[e] || e),
    fatal: e => e === 'nosr' || !!ERR[e]
  };
})();
