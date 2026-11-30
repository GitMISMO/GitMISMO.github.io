// The people list in pieces (CN-124, approved by Jonna, Nov 30, 2026): the shape the desk reads, and a reference splitter.
// Member 360 writes membership-desk/data/people; this file is how the desk's checks build that shape, and the reference for
// the writer. Each piece is measured the way the relay stores it (laid out with 2-space indents) and kept to 400 KB or less.
//
//   people      { pieces: { ver, n, companies }, applied, writtenAt, writtenBy }   (small: it only points at the pieces)
//   people-<i>  { ver, i, n, companiesPacked: "<JSON of this piece's companies>" }   for i = 0 … n-1
//
// Write the pieces first and data/people last, all with the same new ver, so a reader never puts two versions together.
// When the list shrinks, a piece numbered n or above is no longer needed: remove it (or write it empty) after data/people.
"use strict";
const LIMIT = 400 * 1024;
const stored = (x) => Buffer.byteLength(JSON.stringify(x, null, 2), "utf8");

function split(companies, ver, limit = LIMIT) {
  const groups = [];
  let cur = [], size = 0;
  const head = 120; /* ver, i, n and the brackets */
  for (const c of companies) {
    const one = Buffer.byteLength(JSON.stringify(JSON.stringify(c)), "utf8") - 1; /* its share of the packed line, escapes included */
    if (one + head > limit) throw new Error("one company alone is bigger than a piece");
    if (cur.length && size + one + head > limit) { groups.push(cur); cur = []; size = 0; }
    cur.push(c); size += one;
  }
  if (cur.length || !groups.length) groups.push(cur);
  const n = groups.length;
  const pieces = groups.map((g, i) => ({ ver, i, n, companiesPacked: JSON.stringify(g) }));
  pieces.forEach((p, i) => { if (stored(p) > limit) throw new Error("piece " + i + " is " + stored(p) + " bytes"); });
  return { pieces, n };
}

/* a store (name → data) holding the list in pieces, as the relay would after a save */
function pieced(people, ver, limit) {
  const companies = people.companies || JSON.parse(people.companiesPacked || "[]");
  const { pieces, n } = split(companies, ver, limit);
  const head = Object.assign({}, people, { pieces: { ver, n, companies: companies.length } });
  delete head.companies; delete head.companiesPacked;
  const out = { people: head };
  pieces.forEach((p, i) => { out["people-" + i] = p; });
  return out;
}

module.exports = { split, pieced, stored, LIMIT };
