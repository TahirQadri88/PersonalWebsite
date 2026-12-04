var b = text.split(/\n\n/);
if (b[0].indexOf('اِنشورنس') < 0) throw new Error('the first block is not the title');
b.shift();                       /* the page prints the title itself */
b = b.filter(function (x) { return !/^\[en\] \[picture \d+\]$/.test(x); });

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
  '[ar] \u0002b(المُتَخَصّصّ فى الفِقهِ الإسلَامِى)\u0003',
  '[ar] ' + small('بـ دارالإفتاء النّور، جمعية اشاعة أهل السنّة (باكستان)، كراتشى'),
  '[en] [r] \u0002l\u0002bAbul Laith Muhammad Tahir Qadri\u0003\u0003',
  '[en] [r] ' + small('Dars e Nizami with Specialization in Hanafi Jurisprudence'),
  '[en] [r] ' + small('ACCA (Affiliate), MA Islamic Studies, Bachelors (Commerce) (UOK)'),
  '[en] [r] ' + small('Research Fellow at Dar ul Ifta AnNoor, Jamiat Ishaat Ahlus Sunnah Pakistan'),
  '[ur] ' + small('۲۵، دسمبر ۲۰۲۴ ء بمطابق ۲۲ جمادیٰ الاخریٰ، ۱۴۴۶ھ۔'),
  '[en] [r] ' + small('Fatwa no. TF-2034')
]);
var cut = -1;
b.forEach(function (x, i) { if (cut < 0 && x.indexOf('(المُتَخَصّصّ') >= 0) cut = i; });
if (cut < 0) throw new Error('no signature line');
if (!b.some(function (x) { return x.indexOf('تصدیقات') >= 0; })) throw new Error('no attestation heading');
b = b.slice(0, cut).concat(SIGN, ['## [ur] تصدیقات'], attest);

/* Tokens go after the block's kind and its other tokens. */
function mark(block, token) {
  return block.replace(/^((?:## |### |> |- |\d+\. )?(?:\[[a-z][a-z0-9]?\]\s*)*)/, function (m) { return m + '[' + token + '] '; });
}
function centre(block) { return /\[c\]/.test(block.slice(0, 20)) ? block : mark(block, 'c'); }
if (b[0].indexOf('الإستفتاء') < 0) throw new Error('the question heading moved');
b[0] = '## [ur] الإستفتاء';
var answer = -1;
b.forEach(function (x, i) { if (answer < 0 && x.indexOf('\uFDFD') >= 0) answer = i; });
if (answer < 2) throw new Error('no basmalah');
for (var q = 1; q < answer; q += 1) b[q] = mark(b[q], 'sq');
b[answer] = centre(b[answer]);
b[answer + 1] = centre(b[answer + 1]);
b = b.map(function (x) { return x.indexOf('هٰذا ما ظهر لى') >= 0 ? centre(x) : x; });
/* The page's own language goes unmarked, as the importer leaves it. */
b = b.map(function (x) { return x.replace(/^((?:## |### |> |- |\d+\. |\[fn\] )?)\[ur\] /, '$1'); });
/* Settled with the author (he said: do it): quotation marks that opened
   and never closed or closed and never opened, one pair in another style,
   and «وعلی ہذا القیاس» — Arabic — in the Arabic face. The date's Western
   22 among Urdu digits is set right in SIGN above. Each must find its
   place, or the import stops rather than publish the text unmended. */
var whole = b.join('\n\n');
[
  ['یعنی: اے ایمان والو اللہ سے', 'یعنی: ’’اے ایمان والو اللہ سے'],
  ['لینا جائز نہیں۔', 'لینا جائز نہیں۔‘‘'],
  ['قبول فرمائے گا ؟', 'قبول فرمائے گا؟‘‘'],
  ['”یسر“', '’’یسر‘‘'],
  ['وعلی ہذا القیاس', '\u0002Aوعلی ہذا القیاس\u0003']
].forEach(function (pair) {
  if (whole.split(pair[0]).length !== 2) throw new Error('expected exactly one: ' + pair[0] + ' (found ' + (whole.split(pair[0]).length - 1) + ')');
  whole = whole.replace(pair[0], pair[1]);
});
return whole;
