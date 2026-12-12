/* www.mismo.org: certified lists that keep themselves current (CN-458 step 3, CN-459, CN-465; Jonna, Dec 11-12, 2026).
 * This is the source of the "__mmCertLists" block in the website's Site Footer script widget; paste it there after a change.
 * It reads the CMS feed resources.mismo.org/certified/providers.json (every company with a current certification and its
 * programs: [{program, product, certifiedSince, certifiedOn, termEnds}], logo) and, on two kinds of page:
 *   - a program's certified list (RON, eClose, eVault, Product, Consultant, FRAME, AI Governance): adds a card for any
 *     certified company the page doesn't show yet (copied from a card already there), hides a card whose company is in the
 *     feed but no longer holds that certification, and sets the count;
 *   - a provider's own page: adds the badge card (and hero chip) for a certification it now holds, and hides one it no
 *     longer holds.
 * A page the feed can't be read for stays exactly as it is, and nothing is ever removed from the page itself (only hidden).
 * A company is matched by its page address (PAGE maps the CMS slug to the page's address where they differ), else by name. */
(function(){
  if (window.__mmCertLists) return; window.__mmCertLists = 1;
  var FEED = 'https://resources.mismo.org/certified/providers.json';
  var IMG = 'https://higherlogicdownload.s3.amazonaws.com/MISMO/b0af7660-1193-44cf-ad90-4073559f7527/UploadedImages/';
  var PROG = {
    'RON':           { list: 'ron-certified-providers',      card: 'RON Certified Provider',     chip: 'RON Certification',    badge: 'mismo-certified-ron-provider.png',          about: 'ron' },
    'eClosing':      { list: 'eclosing-certified-providers', card: 'eClose Certified Provider',  chip: 'eClose Certification', badge: 'mismo-certified-eclose-provider.png',       about: 'eclose' },
    'eVault':        { list: 'evault-certified-providers',   card: 'eVault Certified System',    chip: 'eVault Certification', badge: 'mismo-certified-evault-system.png',         about: 'evault', product: true },
    'Product':       { list: 'certified-product-providers',  card: 'MISMO Certified Product',    chip: 'Certified Product',    badge: 'badge-product-integration-640.png',         about: 'product' },
    'Consultant':    { list: 'certified-consultants',        card: 'MISMO Certified Consultant', chip: 'Certified Consultant', badge: 'mismo-certified-consultant.png',            about: 'certified-consultant' },
    'FRAME':         { list: 'frame-advisory-partners',      card: 'FRAME Advisory Partner',     chip: 'FRAME Advisory Partner', badge: 'mismo-certified-frame-advisory-partner.png', about: 'frame' },
    'AI Governance': { list: 'ai-governance-certified-providers', card: 'AI Governance Certified Product', chip: 'AI Governance Certification', badge: 'mismo-certified-ai-governance-badge.png', about: 'ai-governance', product: true }
  };
  /* the CMS slug -> the page's address on www.mismo.org, where they differ (checked Dec 12, 2026) */
  var PAGE = { 'bluenotary': 'blue-notary', 'qualia-labs-inc': 'qualia', 'ncino-opco-inc': 'ncino', 'usa-notary-services-llc': 'usa-notary',
    'stellar-innovative-solutions-corp': 'stellar-innovations', 'falcon-capital-advisors-llc': 'falcon-capital-advisors',
    'teraverde-financial': 'teraverde', 'trex-tidgewell-results-experience': 'tidgewell', 'maestro-tech-inc': 'maestro-tech',
    'icreditworks-inc': 'icreditworks' };
  var path = location.pathname.replace(/\/+$/, '').toLowerCase(), last = path.split('/').pop();
  function nz(s){ return String(s || '').toLowerCase().replace(/&/g, 'and').replace(/\b(inc|llc|corp|corporation|co|opco|labs)\b\.?/g, '').replace(/[^a-z0-9]/g, ''); }
  function pageOf(p){ return p.page || PAGE[p.slug] || p.slug; }   /* CN-491: the feed gives each company its page; PAGE stays as a fallback */
  function held(p, prog){ return (p.programs || []).filter(function(x){ return x && x.program === prog && x.certifiedOn; })[0] || null; }
  function main(){ return document.getElementById('MPContentArea'); }
  function cardKey(a){ return String(a.getAttribute('href') || '').split(/[?#]/)[0].replace(/\/+$/, '').split('/').pop().toLowerCase(); }

  function listPage(prog, L){
    var m = main(); if (!m) return;
    var h2 = [].filter.call(m.querySelectorAll('h2'), function(h){ return h.parentElement && h.parentElement.querySelector('span'); })[0];
    var sec = h2 && h2.parentElement && h2.parentElement.parentElement;
    var grid = sec && [].filter.call(sec.querySelectorAll('div'), function(d){ return !d.closest('[data-mm-empty]') && d.querySelector(':scope > a img'); })[0];
    var cnt = h2 && [].filter.call(h2.parentElement.querySelectorAll('span'), function(s){ return /^\s*\d+\s*$/.test(s.textContent); })[0];
    var want = L.filter(function(p){ return held(p, prog); });
    if (!grid) {   /* a list with no cards yet (AI Governance): the page's own empty message stays until the first card can be made */
      return;
    }
    var cards = [].slice.call(grid.querySelectorAll(':scope > a')), tpl = cards[0];
    var bySlug = {}, byName = {};
    L.forEach(function(p){ bySlug[pageOf(p)] = p; bySlug[p.slug] = p; byName[nz(p.org)] = p; });
    var seen = {};
    cards.forEach(function(a){
      if (a.hasAttribute('data-mm-template')) return;
      var nm = [].map.call(a.querySelectorAll('span'), function(s){ return s.textContent.trim(); }).filter(function(t){ return t && !/Profile/i.test(t); })[0] || '';
      var p = bySlug[cardKey(a)] || byName[nz(nm)];
      if (!p) return;                                   /* not a company the feed knows: leave it */
      seen[p.slug] = 1;
      if (!held(p, prog)) { a.style.display = 'none'; a.setAttribute('data-mm-cms', 'hidden'); }
    });
    want.forEach(function(p){
      if (seen[p.slug] || !tpl) return;
      var a = tpl.cloneNode(true); a.style.display = ''; a.removeAttribute('data-mm-template'); a.setAttribute('data-mm-cms', 'added');
      a.setAttribute('href', '/standards-resources/' + pageOf(p));
      var img = a.querySelector('img');
      if (img) {
        if (p.logo) { img.setAttribute('src', p.logo); img.setAttribute('alt', p.org + ' logo'); }
        else {   /* no logo in the CMS yet: the company's name in its place */
          var nm = document.createElement('span'); nm.textContent = p.org;
          nm.setAttribute('style', 'display:block;font-family:inherit;font-size:19px;font-weight:bold;line-height:1.25;color:#0d314c;text-align:center;padding:0 8px;');
          img.parentNode.replaceChild(nm, img);
        }
      }
      [].forEach.call(a.querySelectorAll('span'), function(s){ if (!s.querySelector('img') && s.textContent.trim() && !/Profile/i.test(s.textContent)) s.textContent = p.org; });
      /* keep A to Z order by name */
      var after = null; [].slice.call(grid.querySelectorAll(':scope > a')).forEach(function(c){
        var t = ([].map.call(c.querySelectorAll('span'), function(s){ return s.textContent.trim(); }).filter(function(x){ return x && !/Profile/i.test(x); })[0] || '');
        if (!after && t.localeCompare(p.org, 'en', { sensitivity: 'base' }) > 0) after = c;
      });
      grid.insertBefore(a, after);
    });
    var shown = [].filter.call(grid.querySelectorAll(':scope > a'), function(a){ return a.style.display !== 'none' && !a.hasAttribute('data-mm-template'); }).length;
    if (cnt) cnt.textContent = String(shown);
    /* a list page may keep a hidden template card (data-mm-template) and a "none yet" message (data-mm-empty) */
    [].forEach.call(m.querySelectorAll('[data-mm-empty]'), function(e){ e.style.display = shown ? 'none' : ''; });
  }

  function providerPage(p){
    var m = main(); if (!m) return;
    var h2 = [].filter.call(m.querySelectorAll('h2'), function(h){ return /Certifications Held/i.test(h.textContent); })[0];
    var grid = h2 && [].filter.call(h2.parentElement.querySelectorAll('div'), function(d){ return d.querySelector(':scope > a'); })[0];
    if (!grid) return;
    var cards = [].slice.call(grid.querySelectorAll(':scope > a')), have = {};
    cards.forEach(function(a){
      var title = (a.querySelector(':scope > div') || {}).textContent || '';
      Object.keys(PROG).forEach(function(k){
        if (title.trim().toLowerCase() !== PROG[k].card.toLowerCase()) return;
        have[k] = a;
        if (!held(p, k)) { a.style.display = 'none'; a.setAttribute('data-mm-cms', 'hidden'); hideChip(m, PROG[k].chip); }
      });
    });
    Object.keys(PROG).forEach(function(k){
      var h = held(p, k); if (!h || have[k] || !PROG[k].badge) return;
      var tpl = cards[0]; if (!tpl) return;
      var a = tpl.cloneNode(true); a.style.display = ''; a.setAttribute('data-mm-cms', 'added');
      a.setAttribute('href', '/standards-resources/' + PROG[k].about);
      var img = a.querySelector('img'); if (img) { img.setAttribute('src', IMG + PROG[k].badge); img.setAttribute('alt', PROG[k].card + ' badge'); }
      var ds = [].slice.call(a.querySelectorAll(':scope > div'));
      if (ds[0]) ds[0].textContent = PROG[k].card;
      var link = ds[ds.length - 1];
      if (ds.length > 2) { if (PROG[k].product && h.product) ds[1].textContent = h.product; else ds[1].parentNode.removeChild(ds[1]); }
      else if (PROG[k].product && h.product && link && ds[0]) { var pd = ds[0].cloneNode(false); pd.textContent = h.product; pd.style.fontWeight = 'normal'; a.insertBefore(pd, link); }
      grid.appendChild(a);
      addChip(m, PROG[k].chip);
    });
  }
  function chipSpans(m){
    var names = Object.keys(PROG).map(function(k){ return PROG[k].chip; });
    return [].filter.call(m.querySelectorAll('span'), function(s){ return names.indexOf(s.textContent.trim()) >= 0; });
  }
  function addChip(m, text){
    var have = chipSpans(m); if (!have.length || have.some(function(s){ return s.textContent.trim() === text; })) return;
    var c = have[have.length - 1].cloneNode(true); c.textContent = text; c.style.display = ''; c.setAttribute('data-mm-cms', 'added');
    have[have.length - 1].parentNode.appendChild(c);
  }
  function hideChip(m, text){
    [].forEach.call(m.querySelectorAll('span'), function(s){ if (s.textContent.trim() === text) s.style.display = 'none'; });
  }

  function go(){
    var prog = null; Object.keys(PROG).forEach(function(k){ if (PROG[k].list === last) prog = k; });
    var onStd = /\/standards-resources\//.test(path);
    if (!onStd) return;
    fetch(FEED + '?h=' + Math.floor(Date.now() / 9e5)).then(function(r){ return r.ok ? r.json() : null; }).then(function(f){
      var L = f && f.providers; if (!L || !L.length) return;
      if (prog) return listPage(prog, L);
      var p = L.filter(function(x){ return pageOf(x) === last || x.slug === last; })[0];
      if (p) providerPage(p);
    }).catch(function(){});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
