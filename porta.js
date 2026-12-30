// Chiede la password, ne ricava la chiave e decifra i file del gioco nel telefono. Password e chiave non vengono inviate ne' salvate.
const $ = i => document.getElementById(i), enc = new TextEncoder(), dec = new TextDecoder(), scarica = self.fetch.bind(self);
const apri = async (key, nome) => { // file: 12 byte di IV, poi AES-256-GCM; il nome e' autenticato
  const r = await scarica('d/' + nome); if (!r.ok) throw new Error('rete ' + r.status); const b = new Uint8Array(await r.arrayBuffer());
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: enc.encode(nome) }, key, b.subarray(12)));
};
const gonfia = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')));
$('porta').addEventListener('submit', async ev => {
  ev.preventDefault(); const ok = $('ok'), e = $('e'), say = t => { e.textContent = t; ok.disabled = false; ok.textContent = 'Entra'; }; e.textContent = ''; ok.disabled = true; ok.textContent = 'Apro…';
  if (!self.crypto?.subtle || !self.DecompressionStream) return say('Serve un browser più recente (iPhone: iOS 16.4 o successivo).');
  let key, indice;
  try {
    const pw = $('pw').value.toLowerCase().replace(/[^a-z0-9]/g, ''), k = await (await scarica('d/chiave.json')).json();
    key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(atob(k.sale), c => c.charCodeAt(0)), iterations: k.giri }, await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    indice = JSON.parse(dec.decode(await apri(key, 'indice.bin')));
  } catch (x) { return say(x.name === 'OperationError' ? 'Password sbagliata, riprova.' : 'Connessione assente: riprova.'); }
  try {
    const leggi = async f => { const [nome, gz] = indice[f], b = await apri(key, nome); return gz ? gonfia(b) : new Response(b); };
    self.fetch = (u, o) => typeof u === 'string' && Object.hasOwn(indice, u) ? leggi(u) : scarica(u, o);
    const [html, css, js] = await Promise.all(['gioco.html', 'gioco.css', 'gioco.js'].map(f => leggi(f).then(r => r.text())));
    $('gs').textContent = css; document.body.innerHTML = html; const u = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })); await import(u); URL.revokeObjectURL(u);
  } catch (x) { if ($('e')) say('Caricamento fallito: riapri la pagina.'); else if ($('go')) $('go').textContent = 'Caricamento fallito: riapri la pagina'; console.error(x); }
});
