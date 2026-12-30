const f = require('../lib/cmd-factory');
module.exports = f.text('morse2', 'text', 'text transform', (s) => s.toUpperCase().split('').map((c) => ({A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'.-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..'}[c] || c)).join(' '));
