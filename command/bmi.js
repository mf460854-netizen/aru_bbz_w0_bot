const f = require('../lib/cmd-factory');
module.exports = f.tool('bmi', 'tools', 'tool: bmi', (args) => { const w = Number(args[0]); const h = Number(args[1]) / 100; if (!w || !h) return 'usage: .bmi <weight_kg> <height_cm>'; const b = w / (h * h); return `BMI: ${b.toFixed(1)} (${b < 18.5 ? 'underweight' : b < 25 ? 'normal' : b < 30 ? 'overweight' : 'obese'})`; });
