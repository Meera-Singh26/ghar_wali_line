// Repo interface: save / list / get / update. Swap this file for Mongo/Postgres without touching services.
const fs = require('fs'), path = require('path');
const FILE = process.env.CARDS_FILE || path.join(__dirname, '../../data/cards.json');
let queue = Promise.resolve();
const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return []; } };
function write(data) { // atomic: temp file then rename
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(data, null, 1)); fs.renameSync(tmp, FILE);
}
const serial = fn => (queue = queue.then(fn, fn));
module.exports = {
  save: card => serial(() => { const d = read(); d.unshift(card); write(d.slice(0, 500)); return card; }),
  list: () => read(),
  get: id => read().find(c => c.id === id),
  update: (id, patch) => serial(() => { const d = read(); const c = d.find(x => x.id === id); if (c) Object.assign(c, patch); write(d); return c; })
};
