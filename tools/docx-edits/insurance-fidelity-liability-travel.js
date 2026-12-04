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
/* The site's own spelling of the word, as every other page has it. */
return out.join('\n\n').replace(/\bShariah\b/g, 'Sharīʿah');
