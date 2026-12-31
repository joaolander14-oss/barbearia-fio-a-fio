// Os clientes falam em voz alta com as vozes em português do próprio aparelho (nenhum arquivo de áudio).
const sint = window.speechSynthesis;
let ligada = true, atualU = null, vozes = [];
const carrega = () => { const pt = (sint?.getVoices() || []).filter(v => /^pt/i.test(v.lang)), br = pt.filter(v => /br/i.test(v.lang)); vozes = br.length ? br : pt; };
if (sint) { carrega(); sint.addEventListener?.('voiceschanged', carrega); }

const FEM = /maria|francisca|female|feminin|luciana|fernanda|helo|thalita|vit[oó]ria|google portugu/i;
const MASC = /daniel|antonio|ant[oô]nio|male\b|masculin|ricardo|felipe|duarte/i;
const semente = nome => [...nome].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);

// cada pessoa tem voz, tom e velocidade próprios
export function jeito(pf) {
  const s = semente(pf.nome), idoso = /^(Seu|Dona)/.test(pf.nome);
  const cabe = vozes.filter(v => pf.mulher ? FEM.test(v.name) && !MASC.test(v.name) : MASC.test(v.name));
  const lista = cabe.length ? cabe : vozes;
  const voz = lista.length ? lista[s % lista.length] : null;
  let tom = pf.menino ? 1.6 : pf.mulher ? 1.15 : .85;
  if (!cabe.length && voz) tom = pf.menino ? 1.7 : pf.mulher ? 1.35 : .6;   // só há uma voz: muda bastante o tom
  tom += (s % 9 - 4) * .035;
  let pressa = 1.05 + (s % 7 - 3) * .03;
  if (idoso) { tom -= .08; pressa -= .14; }
  return { voz, tom: Math.max(.4, Math.min(2, tom)), pressa };
}
export function calar() { atualU = null; sint?.cancel(); }
export const temVoz = () => !!sint && ligada && vozes.length > 0;
export const falando = () => !!atualU && !!sint?.speaking;
export function alternaVoz(v = !ligada) { ligada = v; if (!v) calar(); return ligada; }

export function dizer(texto, pf, raiva = 0, fim) {
  if (!temVoz() || !pf) return false;
  sint.cancel();
  const j = jeito(pf), u = new SpeechSynthesisUtterance(texto.replace(/<[^>]+>/g, '').replace(/…/g, '...'));
  u.voice = j.voz; u.lang = j.voz.lang; u.pitch = Math.min(2, j.tom * (1 + raiva * .0012)); u.rate = j.pressa * (1 + raiva * .0022);
  u.onend = u.onerror = () => { if (atualU === u) { atualU = null; fim?.(); } };
  atualU = u;      // guardar a referência evita o navegador descartar a fala no meio
  sint.speak(u);
  return true;
}
