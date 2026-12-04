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
function tight(lines) { return lines.map(function (l, i) { return i < lines.length - 1 ? l.replace(/^\[(en|ar|ur)\] /, '[$1] [st] ') : l; }); }
function small(t) { return '\u0002s' + t + '\u0003'; }
var SIGN = tight([
  '[ar] \u0002b(المُتَخَصّصّ فى الفِقهِ الإسلَامِى)\u0003',
  '[ar] بـ دارالإفتاء النّور، جمعية اشاعة أهل السنّة (باكستان)، كراتشى',
  '[en] \u0002bAbul Laith Muhammad Tahir Qadri\u0003',
  '[en] ' + small('Dars e Nizami with Specialization in Hanafi Jurisprudence'),
  '[en] ' + small('ACCA (Affiliate), MA Islamic Studies, Bachelors (Commerce) (UOK)'),
  '[en] ' + small('Research Fellow at Dar ul Ifta AnNoor, Jamiat Ishaat Ahlus Sunnah Pakistan'),
  '[ur] ' + small('۲۵، دسمبر ۲۰۲۴ ء بمطابق 22 جمادیٰ الاخریٰ، ۱۴۴۶ھ۔'),
  '[en] ' + small('Fatwa no. TF-2034')
]);
var cut = -1;
b.forEach(function (x, i) { if (cut < 0 && x.indexOf('(المُتَخَصّصّ') >= 0) cut = i; });
if (cut < 0) throw new Error('no signature line');
if (!b.some(function (x) { return x.indexOf('تصدیقات') >= 0; })) throw new Error('no attestation heading');
b = b.slice(0, cut).concat(SIGN, ['## [ur] تصدیقات'], attest);
return b.join('\n\n');
