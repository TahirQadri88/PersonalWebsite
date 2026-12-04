var O = '\u0002', C = '\u0003';
var b = text.split(/\n\n/);
if (b.length < 54) throw new Error('unexpected shape: ' + b.length + ' blocks');
var pick = function (from, to) { return b.slice(from - 1, to); };
/* The order of the signed PDF: 2:275, 5:90, Abu Hurayrah, al-Mu'jam, Jabir, Khazin, Ibn Hanzalah. */
var out = [].concat(pick(1, 13), pick(17, 19), pick(14, 16), pick(26, 32), pick(20, 25),
  pick(40, 43), pick(36, 39), pick(33, 35), pick(44, 47), pick(48, 52));
out.push('[en] And Allah knows best.');
out.push('[ar] ' + O + 'b' + 'هٰذا ما ظهر لى، والله تعالىٰ ورسوله (ﷺ) أعلم بالصواب' + C);
out.push('[ar] ' + O + 'b' + '(المُتَخَصّصّ فى الفِقهِ الإسلَامِى)' + C);
out = out.concat(b.slice(54));
if (b[52].indexOf('And Allah knows best') < 0 || b[53].indexOf('[picture 1]') < 0) throw new Error('signature lines moved');
out[0] = '## [en] Question';
out[11] = '## [en] Islamic ruling regarding insurance';

/* The attestations as the signed PDF carries them — five, where the Word
   file had kept two. Read from the scan (page 6), in its order. */
var O2 = '\u0002', C2 = '\u0003';
var attest = [
  ['الدكتور المفتى محمد عطاء الله النّعيمى', 'شيخ الحديث جامعة النّور ورئيس دار الإفتاء النّور، جمعية إشاعة أهل السنة (باكستان)، كراتشى'],
  ['المفتى محمد جنيد العطارى النّعيمى', 'دار الإفتاء، جمعية إشاعة أهل السنة (باكستان)'],
  ['المفتى شهزاد العطارى المدنى', 'دار الإفتاء، جمعية إشاعة أهل السنة (باكستان)، كراتشى'],
  ['أبو الضياء المفتى محمد فرحان القادرى النّعيمى', 'رئيس دار الإفتاء الضيائيه، كراتشى'],
  ['المفتى عبد الرحمن القادرى', 'دار الإفتاء غريب نواز، لمبى جامع مسجد، ملاوى، وسطى افريقه']
].reduce(function (all, a) {
  return all.concat(['[ar] [st] الجواب صحيح', '[ar] [st] ' + O2 + 'b' + a[0] + C2, '[ar] ' + O2 + 's' + a[1] + C2]);
}, []);

/* The signature, set as one block: the name, then what stands under it,
   smaller and close — not seven paragraphs a full gap apart. */
function tight(lines) { return lines.map(function (l, i) { return i < lines.length - 1 ? mark(l, 'st') : l; }); }
function small(t) { return '\u0002s' + t + '\u0003'; }
var SIGN = tight([
  '[ar] [l] \u0002b(المُتَخَصّصّ فى الفِقهِ الإسلَامِى)\u0003',
  '[ar] [l] ' + small('بـ دارالإفتاء النّور، جمعية اشاعة أهل السنّة (باكستان)، كراتشى'),
  '[en] \u0002bAbul Laith Muhammad Tahir Qadri\u0003',
  '[en] ' + small('Dars e Nizami with Specialization in Hanafi Jurisprudence'),
  '[en] ' + small('ACCA (Affiliate), MA Islamic Studies, Bachelors (Commerce) (UOK)'),
  '[en] ' + small('Research Fellow at Dar ul Ifta AnNoor, Jamiat Ishaat Ahlus Sunnah Pakistan'),
  '[en] ' + small('25 December 2024 CE · 22 Jumādā al-Ukhra 1446 AH'),
  '[en] ' + small('Fatwa no. TF-2034')
]);
var cut = -1;
out.forEach(function (x, i) { if (cut < 0 && x.indexOf('(المُتَخَصّصّ') >= 0) cut = i; });
if (cut < 0) throw new Error('no signature line');
if (!out.some(function (x) { return x.indexOf('ENDORSED BY') >= 0; })) throw new Error('no attestation heading');
out = out.slice(0, cut).concat(SIGN, ['## [en] Endorsed by'], attest);

/* Tokens go after the block's kind and its other tokens. */
function mark(block, token) {
  return block.replace(/^((?:## |### |> |- |\d+\. )?(?:\[[a-z][a-z0-9]?\]\s*)*)/, function (m) { return m + '[' + token + '] '; });
}
function centre(block) { return /\[c\]/.test(block.slice(0, 20)) ? block : mark(block, 'c'); }
var answer = -1;
out.forEach(function (x, i) { if (answer < 0 && x.indexOf('باسمه تعالى') >= 0) answer = i; });
if (answer < 2) throw new Error('no opening of the answer');
for (var q = 1; q < answer; q += 1) out[q] = mark(out[q], 'sq');
out[answer] = centre(out[answer]);
out = out.map(function (x) { return x.indexOf('هٰذا ما ظهر لى') >= 0 || x === '[en] And Allah knows best.' ? centre(x) : x; });
/* The site's own spelling of the word, as every other page has it. */
/* The page's own language goes unmarked, as the importer leaves it. */
out = out.map(function (x) { return x.replace(/^((?:## |### |> |- |\d+\. |\[fn\] )?)\[en\] /, '$1'); });
return out.join('\n\n').replace(/\bShariah\b/g, 'Sharīʿah');
