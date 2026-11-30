/**
 * Sprecherin oben rechts – 20261130
 * Antippen: "Schön, dass du meine Sprache lernen willst." erst auf Deutsch,
 * dann in der Sprache der Seite. Sprache und Satz stehen am Bild:
 *   <img class="sprecherin" data-lang="pt-BR" data-say="Que bom ...">
 */
(function () {
  'use strict';
  const DE = 'Schön, dass du meine Sprache lernen willst.';
  if (!('speechSynthesis' in window)) return;

  // Stimme passend zur Sprache: erst genau (pt-PT), dann nur Hauptsprache (pt), Google-Stimmen bevorzugt
  function voiceFor(lang) {
    const all = speechSynthesis.getVoices(), norm = s => s.replace('_', '-').toLowerCase();
    const exact = all.filter(v => norm(v.lang) === lang.toLowerCase());
    const base = all.filter(v => norm(v.lang).split('-')[0] === lang.toLowerCase().split('-')[0]);
    const pick = list => list.find(v => /google/i.test(v.name)) || list[0];
    return pick(exact) || pick(base) || null;
  }

  function say(text, lang) {
    return new Promise(res => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang; u.rate = 0.95; u.pitch = 1.1;
      const v = voiceFor(lang); if (v) u.voice = v;
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      u.onend = fin; u.onerror = fin;
      setTimeout(fin, 3000 + text.length * 150); // falls onend nie kommt
      speechSynthesis.speak(u);
    });
  }

  let token = 0;
  async function greet(img) {
    const my = ++token;
    speechSynthesis.cancel();
    img.classList.add('spricht');
    await say(DE, 'de-DE');
    if (my === token) await new Promise(r => setTimeout(r, 300));
    if (my === token) await say(img.dataset.say, img.dataset.lang);
    if (my === token) img.classList.remove('spricht');
  }

  function init() {
    speechSynthesis.getVoices(); // Liste anstoßen (Android lädt sie verzögert)
    document.querySelectorAll('img.sprecherin[data-say]').forEach(img => {
      img.setAttribute('role', 'button');
      img.setAttribute('tabindex', '0');
      img.title = 'Antippen – ich begrüße dich';
      img.addEventListener('click', e => { e.stopPropagation(); greet(img); });
      img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); greet(img); } });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
