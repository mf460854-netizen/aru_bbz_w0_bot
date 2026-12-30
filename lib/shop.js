// Premium shop (bKash / Nagad / Rocket, manual approval).
// The buyer sends money to the owner's number, then  .paid <plan> <TrxID>  — the owners get the order, check their
// wallet app, and  .approve <id>  gives premium at once. (There is no public bKash/Nagad API a bot can use to verify
// money by itself, so the owner's one tap is the safe verification.)
const fs = require('fs');
const path = require('path');
const premium = require('./premium');

const FILE = path.join(__dirname, '..', 'data', 'shop.json');
let db = {
  currency: 'BDT',
  plans: [
    { id: 'u7', name: 'Premium 7 days', days: 7, type: 'user', price: 50 },
    { id: 'u30', name: 'Premium 30 days', days: 30, type: 'user', price: 150 },
    { id: 'g30', name: 'Group premium 30 days', days: 30, type: 'group', price: 300 }
  ],
  pay: { bkash: '', nagad: '', rocket: '' },
  orders: [],
  next: 1
};
try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (_) {}
let t = null;
const save = () => { clearTimeout(t); t = setTimeout(() => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db, null, 1)); } catch (_) {} }, 400); };
const num = (j) => String(j || '').split('@')[0].split(':')[0];

const plans = () => db.plans;
const plan = (id) => db.plans.find((p) => p.id === String(id || '').toLowerCase());
const pay = () => db.pay;
const currency = () => db.currency;
const setPay = (method, number) => { if (!['bkash', 'nagad', 'rocket'].includes(method)) return false; db.pay[method] = String(number || '').replace(/[^\d+]/g, '').slice(0, 16); save(); return true; };
const setPlan = ({ id, days, price, type, name }) => {
  id = String(id || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8); if (!id) return null;
  const p = { id, days: Math.max(1, Math.min(3650, Number(days) || 30)), price: Math.max(0, Number(price) || 0), type: type === 'group' ? 'group' : 'user', name: String(name || '').trim().slice(0, 40) };
  if (!p.name) p.name = `${p.type === 'group' ? 'Group premium' : 'Premium'} ${p.days} days`;
  const i = db.plans.findIndex((x) => x.id === id); if (i >= 0) db.plans[i] = p; else db.plans.push(p);
  save(); return p;
};
const delPlan = (id) => { const n = db.plans.length; db.plans = db.plans.filter((p) => p.id !== String(id || '').toLowerCase()); save(); return db.plans.length < n; };

const create = ({ from, name, planId, trx, method, where, isGroup }) => {
  const p = plan(planId); if (!p) return { error: 'unknown plan' };
  const id = String(trx || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (id.length < 6 || id.length > 20) return { error: 'the TrxID looks wrong (6-20 letters/numbers)' };
  if (db.orders.some((o) => o.trx === id && o.status !== 'rejected')) return { error: 'this TrxID was already used' };
  if (p.type === 'group' && !isGroup) return { error: 'a GROUP plan must be ordered inside the group you want to upgrade' };
  const mine = db.orders.filter((o) => o.buyer === num(from) && o.status === 'pending');
  if (mine.length >= 3) return { error: 'you already have 3 orders waiting — please wait for approval' };
  const order = { id: db.next++, buyer: num(from), from, name: name || '', plan: p.id, planName: p.name, days: p.days, type: p.type, price: p.price, trx: id, method: ['bkash', 'nagad', 'rocket'].includes(method) ? method : 'bkash', where: p.type === 'group' ? where : '', at: Date.now(), status: 'pending' };
  db.orders.push(order); save(); return { order };
};
const get = (id) => db.orders.find((o) => o.id === Number(id));
const list = (status) => db.orders.filter((o) => !status || o.status === status);
const mine = (n) => db.orders.filter((o) => o.buyer === num(n)).slice(-5);
const approve = (id, by) => {
  const o = get(id); if (!o) return { error: 'order not found' };
  if (o.status !== 'pending') return { error: 'order is already ' + o.status };
  premium.grant(o.type === 'group' ? o.where : o.buyer, o.days);
  o.status = 'approved'; o.by = num(by); o.doneAt = Date.now(); save(); return { order: o };
};
const reject = (id, by, reason) => {
  const o = get(id); if (!o) return { error: 'order not found' };
  if (o.status !== 'pending') return { error: 'order is already ' + o.status };
  o.status = 'rejected'; o.by = num(by); o.reason = String(reason || '').slice(0, 120); o.doneAt = Date.now(); save(); return { order: o };
};
const stats = () => { const ok = db.orders.filter((o) => o.status === 'approved'); return { total: db.orders.length, pending: list('pending').length, approved: ok.length, revenue: ok.reduce((s, o) => s + o.price, 0) }; };
module.exports = { plans, plan, pay, currency, setPay, setPlan, delPlan, create, get, list, mine, approve, reject, stats };
