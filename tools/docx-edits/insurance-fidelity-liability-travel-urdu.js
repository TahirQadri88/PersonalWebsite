var b = text.split(/\n\n/);
if (b[0].indexOf('اِنشورنس') < 0) throw new Error('the first block is not the title');
b.shift();                       /* the page prints the title itself */
b = b.filter(function (x) { return !/^\[en\] \[picture \d+\]$/.test(x); });
return b.join('\n\n');
