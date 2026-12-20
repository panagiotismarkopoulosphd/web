/* MILOS Lab page — builds publications, projects, people, news, stats from Prof. Markopoulos's
   personal page (markopoulos.us). Uses the embedded build-time snapshot first, then the live page. */
(function () {
  'use strict';

  /* ---------- lab-side enrichment (photos / full names only; membership comes from markopoulos.us) ----------
     Key = family name as written on markopoulos.us. Add a photo file to assets/people/ and an entry here. */
  var PEOPLE = {
    'Davis':      { name: 'LeVreese Davis' },   // no photo yet -> initials avatar (add photo: 'assets/people/davis.jpg')
    'Mozaffari':  { name: 'Mahsa Mozaffari' },
    'Haque':      { name: 'Rakib Ul Haque', photo: 'assets/people/haque.jpg' },
    'Nguyen':     { name: 'Van Tien Nguyen', photo: 'assets/people/nguyen.jpg' },
    'Tomeo':      { name: 'Ian Tomeo', photo: 'assets/people/tomeo.jpg' },
    'Husain':     { name: 'Syed Mohammed Husain', photo: 'assets/people/husain.jpg' },
    'Mills':      { name: 'Blake Mills', photo: 'assets/people/mills.jpg' },
    'Sharma':     { name: 'Manish Sharma', photo: 'assets/people/sharma.jpg' },
    'Dhanaraj':   { name: 'Mayur Dhanaraj', photo: 'assets/people/dhanaraj.jpg' },
    'Chachlakis': { name: 'Dimitris G. Chachlakis', photo: 'assets/people/chachlakis.jpg' },
    'Liang':      { name: 'Yilong Liang', photo: 'assets/people/liang.jpg' }
  };
  /* ---------- helpers ---------- */
  var MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
  var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DATE_RE = /\b(?:(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(?:\d{1,2},\s*)?((?:19|20)\d{2})|(\d{1,2})\/((?:19|20)\d{2})|((?:19|20)\d{2}))\b/g;
  function findDates(s) {
    var out = [], m; DATE_RE.lastIndex = 0;
    while ((m = DATE_RE.exec(s))) {
      if (m[1]) out.push({ y: +m[2], m: MONTHS[m[1].toLowerCase()] });
      else if (m[3]) out.push({ y: +m[4], m: +m[3] });
      else out.push({ y: +m[5], m: 0 });
    }
    return out;
  }
  function parseDataDate(v) { var m = /^(\d{4})(?:-(\d{1,2}))?/.exec(v || ''); return m ? { y: +m[1], m: m[2] ? +m[2] : 0 } : null; }
  function degreeDate(s) {
    var core = String(s || '').replace(/\([^)]*\)/g, ' ');
    var head = core.split(/\.\s+(?:Dissertation|First employment|Research|Graduate|Undergraduate|Klesse|RIT Honors|M\.S\.|B\.S\.)/i)[0];
    var range = /,\s*((?:19|20)\d{2})\s*[–-]\s*((?:19|20)\d{2})\b/.exec(head);
    if (range) return { y: +range[2], m: 0 };
    var one = /,\s*((?:19|20)\d{2})\b/.exec(head);
    if (one) return { y: +one[1], m: 0 };
    var ds = findDates(head);
    return ds.length ? ds[ds.length - 1] : findDates(s)[0] || null;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function $(id) { return document.getElementById(id); }
  function fmtDate(d) { return d ? (d.m ? MN[d.m - 1] + ' ' : '') + d.y : ''; }
  function entryText(li) {
    var c = li.cloneNode(true);
    c.querySelectorAll('ul,ol').forEach(function (x) { x.remove(); });
    c.querySelectorAll('a').forEach(function (a) { if (/^(LinkedIn|Project page|Event page|Award announcement)$/i.test(clean(a.textContent))) a.remove(); });
    c.querySelectorAll('br').forEach(function (b) { b.replaceWith(' '); });
    return clean(c.textContent);
  }
  function tailSplit(s) {
    s = clean(s).replace(/\.$/, '');
    var i = s.lastIndexOf(', ');
    if (i > 0) { var t = s.slice(i + 2); if (findDates(t).length) return { body: s.slice(0, i), tail: t }; }
    return { body: s, tail: '' };
  }
  function title(s) { var m = /“([^”]+)”/.exec(s); return m ? m[1].replace(/[,.]\s*$/, '') : ''; }
  function joinNames(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function venueShort(em, y) {
    var v = clean(em).replace(/^(in\s+)?Proc\.\s*/i, '');
    var re = /\(([A-Z][A-Za-z0-9&\-]*[A-Z0-9](?: \d{4})?)\)/g, m, last = 0, parts = [];
    while ((m = re.exec(v))) {
      var seg = v.slice(last, m.index);
      parts.push((/\bIEEE\b/.test(seg) && !/^IEEE/.test(m[1]) ? 'IEEE ' : '') + (/\bSPIE\b/.test(seg) && !/^SPIE/.test(m[1]) ? 'SPIE ' : '') + m[1]);
      last = m.index + m[0].length;
    }
    if (!parts.length) return v;
    var s = parts.join(' @ ');
    return /\d{4}/.test(s) ? s : s + ' ' + y;
  }
  function familyName(n) { var p = clean(n).replace(/,.*$/, '').split(' '); return p[p.length - 1]; }
  function initials(n) { var p = clean(n).replace(/[^A-Za-z .\-]/g, '').split(/[ .\-]+/).filter(Boolean); return ((p[0] || '')[0] || '') + ((p[p.length - 1] || '')[0] || ''); }
  /* safe import of a fragment from the source page: no scripts/handlers, absolute links, new tabs for external */
  function importHTML(el, base) {
    var c = el.cloneNode(true);
    c.querySelectorAll('script,style,iframe,object,embed,input').forEach(function (x) { x.remove(); });
    [c].concat(Array.prototype.slice.call(c.querySelectorAll('*'))).forEach(function (n) {
      Array.prototype.slice.call(n.attributes || []).forEach(function (a) { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name); });
      if (n.tagName === 'A') {
        var h = n.getAttribute('href') || '';
        if (h && !/^(https?:|mailto:)/i.test(h)) { try { n.setAttribute('href', new URL(h, base).href); } catch (e) { n.removeAttribute('href'); } }
        if (/^https?:/i.test(n.getAttribute('href') || '')) { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener noreferrer'); }
      }
    });
    return c;
  }


  /* ---------- teaching ---------- */
  var COURSE_INFO = [   // lab-side short descriptions (matched on the course title from markopoulos.us); each is written to wrap to 3 lines at desktop card width
    [/^Machine Learning$/i, 'Supervised, unsupervised and introductory reinforcement learning: core models, the mathematics, and hands-on Python experiments.'],
    [/^Probability and Stochastic Processes$/i, 'Probability theory, random variables and stochastic processes, applied to signal processing, communications and machine learning.'],
    [/Graduate Seminar/i, 'A one-credit graduate seminar in which invited speakers present current research in electrical and computer engineering.']
  ];
  var TERM = { S: 'Spring', F: 'Fall', U: 'Summer', M: 'Summer' };
  function fmtTerms(s) {
    return clean(s).replace(/\s*\(\d+\)/g, '').replace(/(\d{4})-([SFUM])/g, function (_, y, t) { return (TERM[t] || t) + ' ' + y; });
  }
  function parseCourse(s, group) {
    var m = /^(.*?)\.\s+Level:\s*(.*?)\.\s+Terms:\s*(.*?)\.\s+Rating:\s*(.*?)\.?$/.exec(clean(s));
    var head = m ? m[1] : clean(s).replace(/\.$/, ''), c = { group: group, title: head, codes: '', level: m ? m[2] : '', terms: m ? fmtTerms(m[3]) : '', rating: m ? m[4] : '' };
    var h = /^(.*?)\s+((?:[A-Z]{2,5}[- ]?\d{3,4})(?:\s*\/\s*[A-Z]{2,5}[- ]?\d{3,4})*)$/.exec(head);
    if (h) { c.title = h[1]; c.codes = h[2].replace(/\s*\/\s*/g, ' · '); }
    c.level = c.level.replace(/UG\/G/g, 'Undergraduate/graduate').replace(/^Undergraduate\/graduate cross-listed/i, 'Undergraduate/graduate, cross-listed');
    if (/^[—–-]$/.test(c.rating)) c.rating = '';
    return c;
  }
  var MON = function (m) { return MN[+m - 1]; };
  function fmtRange(r) { return clean(r).replace(/(\d{1,2})\/(\d{4})/g, function (_, m, y) { return MON(m) + ' ' + y; }); }
  /* Sponsor / partner registry: official names, logo files (assets/sponsors/), group on the Sponsors section */
  var SPONSORS = [
    { key: 'nsf', re: /\bNSF\b/, logo: 'nsf.png', name: 'National Science Foundation (NSF)', group: 'fed' },
    { key: 'afosr', re: /AFOSR/, logo: 'afosr.png', name: 'Air Force Office of Scientific Research (AFOSR)', group: 'fed', detail: function (s) { return s.replace(/^AFOSR,?\s*/, ''); } },
    { key: 'nga', re: /\bNGA\b/, logo: 'nga.png', name: 'National Geospatial-Intelligence Agency (NGA)', group: 'fed' },
    { key: 'afrl', re: /AFRL/, logo: 'afrl.png', name: 'Air Force Research Laboratory (AFRL)', group: 'fed' },
    { key: 'unthsc', re: /UNTHSC|UNT Health|AIM-AHEAD/, logo: 'nih-unthsc.svg', name: 'NIH AIM-AHEAD (subaward from UNTHSC, AIM-AHEAD Administrative Coordinating Center)',
      detail: function (s) { return /MATRIX/.test(s) ? 'MATRIX AI Consortium' : ''; } },
    { key: 'nih', re: /\bNIH\b/, logo: 'nih.png', name: 'National Institutes of Health (NIH)', group: 'fed' },
    { key: 'dod', re: /\bDoD\b|Department of Defense/, logo: 'dod.png', name: 'U.S. Department of Defense (DoD)', group: 'fed' },
    { key: 'nystar', re: /NYSTAR|University of Rochester/, logo: 'nystar.svg', name: 'NYSTAR Center of Excellence in Data Science and Artificial Intelligence, University of Rochester', group: 'partner' },
    { key: 'rit', re: /\bRIT\b/, logo: 'rit.svg', name: 'Rochester Institute of Technology (RIT)', group: 'partner',
      detail: function (s) { return s.replace(/^RIT\s*\/?\s*/, '').replace(/^KGCOE$/, 'Kate Gleason College of Engineering (KGCOE)').replace(/^OVPR$/, 'Office of the Vice President for Research (OVPR)'); } },
    { key: 'harris', re: /Harris/, logo: 'harris.svg', name: 'Harris Corporation', group: 'partner' }
  ];
  function sponsorInfo(sp) { for (var i = 0; i < SPONSORS.length; i++) if (SPONSORS[i].re.test(sp)) return SPONSORS[i]; return null; }
  function sponsorKey(sp) { var e = sponsorInfo(sp); return e ? e.key : clean(sp); }
  function sponsorName(sp) {
    var e = sponsorInfo(sp); if (!e) return clean(sp);
    if (e.key === 'unthsc' && /NIH AIM-AHEAD/.test(sp)) return clean(sp); // personal page already uses the full wording
    var d = e.detail ? clean(e.detail(clean(sp))) : '';
    return e.name + (d ? ', ' + d : '');
  }
  function logoCell(file, label, fallback) {
    if (file) return '<span class="logo-cell' + (/-unthsc\.svg$/.test(file) ? ' split' : '') + '" title="' + esc(label) + '"><img src="' + esc(file) + '" alt="" loading="lazy"></span>';
    var w = clean(fallback || label).split(/\s*[\/,]\s*/)[0], t = w.length > 8 ? w.split(/\s+/).filter(function (x) { return /^[A-Z]/.test(x); }).map(function (x) { return x[0]; }).join('').slice(0, 4) : w;
    return '<span class="logo-cell txt" title="' + esc(label) + '" aria-hidden="true">' + esc(t) + '</span>';
  }
  function sponsorMark(sp) { var e = sponsorInfo(sp); return logoCell(e ? 'assets/sponsors/' + e.logo : '', sponsorName(sp), sp); }
  var INSTITUTIONS = {
    utsa: { name: 'UT San Antonio', logo: 'assets/institutions/utsa-crest.svg', full: 'The University of Texas at San Antonio' },
    rit: { name: 'Rochester Institute of Technology (RIT)', logo: 'assets/sponsors/rit.svg', full: 'Rochester Institute of Technology' }
  };

  /* ---------- parse the personal page ---------- */
  function parseCV(doc, base) {
    indexSource(doc);
    var content = doc.getElementById('layout-content');
    if (!content) throw new Error('layout-content not found');
    var D = { pubs: [], grants: { current: [], past: [] }, sponsorText: '', people: { phd: [], phdAlumni: [], ms: [], msAlumni: [] }, distinctions: [], news: [], courses: [], msAlumniLis: [], bio: '', cites: '', highlights: [] };
    var sec = '', group = '', label = '';
    var cites = doc.getElementById('scholar-cites'); D.cites = cites ? clean(cites.textContent) : '';
    function news(li, cat, d, html) {
      if (!d || !html) return;
      var nt = li && li.getAttribute('data-news-text');
      D.news.push({ y: d.y, m: d.m, cat: cat, html: nt || html, order: D.news.length, src: li || null, hl: isHL(li), key: NEWS_KEY });
    }
    function isHL(li) { return !!li && /^(true|yes|1)$/i.test((li.getAttribute('data-highlight') || '').trim()); }
    var NEWS_KEY = '';
    function handle(li, list) {
      NEWS_KEY = '';
      var dn = li.getAttribute('data-news'), lab = li.getAttribute('data-lab');
      if (lab === 'skip') return;
      var override = parseDataDate(li.getAttribute('data-date'));
      if (isHL(li)) D.highlights.push({ li: li, sec: sec, group: group, label: label });
      var s = entryText(li), ctx = group + ' | ' + label, d, t, skipNews = dn === 'skip';
      if (sec === 'sec:research') {
        var kind = list.getAttribute('data-pubs'); if (!kind) return;
        var noDoi = s.replace(/\bDOI:.*$/, '').replace(/\bISBN:.*$/, '').replace(/pp?\.\s*\d+(\s*[–-]\s*\d+)?/g, '').replace(/⋆.*$/, '');
        var ds = findDates(noDoi); d = override || ds[ds.length - 1];
        var a = li.querySelector('a[href*="doi.org"]'), em = li.querySelector('em');
        var ttl = title(s), acc = /accepted to appear/i.test(s);
        var adv = s.split('“')[0].split(/\s+and\s+|,\s*/).filter(function (x) { return x.indexOf('†') >= 0 && /[A-Za-z]/.test(x); }).map(function (x) { return clean(x.replace(/[†‡]/g, '')); });
        var award = (/⋆\s*(.+)$/.exec(s) || [])[1];
        D.pubs.push({ li: li, kind: kind, d: d, text: s, node: importHTML(li, base), student: adv.length > 0 });
        if (skipNews) return;
        var tHtml = a ? '<a href="' + esc(a.href) + '" target="_blank" rel="noopener noreferrer">“' + esc(ttl) + '”</a>' : '“' + esc(ttl) + '”';
        var lead = kind === 'journal' ? 'Journal paper' + (acc ? ' accepted' : '') + ' in <em>' + esc(em ? clean(em.textContent) : '') + '</em>'
          : kind === 'chapter' ? 'Book chapter in <em>' + esc(em ? clean(em.textContent) : '') + '</em>'
          : 'Conference paper' + (acc ? ' accepted' : '') + ' at ' + esc(em ? venueShort(em.textContent, d ? d.y : '') : '');
        NEWS_KEY = ttl;
        news(li, dn || 'Paper', d, lead + ': ' + tHtml + (adv.length ? ' by lab member' + (adv.length > 1 ? 's ' : ' ') + esc(joinNames(adv)) : '') + (award ? ' — ⋆ ' + esc(award) : ''));
      } else if (sec === 'sec:ip') {
        d = override || findDates(s)[0];
        var ptitle = s.split(/\.\s+/)[0];
        var inv = ((/Inventors:\s*(.+?)\.?$/.exec(s) || [])[1] || '').split(/,\s*|\s+and\s+/).map(clean).filter(function (x) { return x && !/Markopoulos/.test(x); });
        D.pubs.push({ li: li, kind: 'patent', d: d, text: s, node: importHTML(li, base), student: inv.length > 0 });
        NEWS_KEY = ptitle;
        if (!skipNews) news(li, dn || 'Patent', d, (/provisional/i.test(s) ? 'Provisional patent application filed' : 'Patent') + ': “' + esc(ptitle) + '”' + (inv.length ? ' with ' + esc(joinNames(inv)) : ''));
      } else if (sec === 'sec:grants') {
        var dates = (/Dates:\s*([^.]+?)\.\s/.exec(s + ' ') || [])[1] || '';
        d = override || findDates(dates)[0];
        var head = s.split(/\.\s+Sponsor:/)[0];
        var num = (/\(#(\d+)\)/.exec(head) || [])[1];
        var gtitle = clean(head.replace(/\s*\(#\d+\)/, ''));
        var note = '';
        var nm = /^(.*?)\.\s+((?:Originally|Three renewals)\b.*)$/i.exec(gtitle);
        if (nm) { gtitle = clean(nm[1]); note = clean(nm[2]).replace(/\.$/, ''); }
        var g = {
          title: gtitle, num: num, note: note,
          sponsor: (/Sponsor:\s*(.*?)\.\s+Total:/.exec(s) || [])[1] || '',
          total: (/Total:\s*([^.]+)/.exec(s) || [])[1] || '',
          share: (/Own share:\s*([^.]+)/.exec(s) || [])[1] || '',
          dates: dates.replace(/\s*[–-]\s*/, ' – '),
          role: (/Role:\s*([^.]+)/.exec(s) || [])[1] || '', link: null, y: d ? d.y : 0
        };
        var la = Array.prototype.find.call(li.querySelectorAll('a'), function (x) { return /Project page|Award announcement/i.test(x.textContent); });
        g.li = li; if (la) g.link = { href: la.href, text: clean(la.textContent) };
        (/Current/i.test(group) ? D.grants.current : D.grants.past).push(g);
        NEWS_KEY = g.title;
        if (!skipNews) news(li, dn || 'Grant', d, 'New project' + (g.role ? ' (' + esc(g.role) + ')' : '') + ': ' + esc(g.title) + (g.sponsor ? ' — ' + esc(g.sponsor) : ''));
      } else if (sec === 'sec:team') {
        var p = s.split(', '), name = p[0];
        var grad = /Graduated/i.test(label);
        d = override || (grad ? degreeDate(s) : findDates(s)[0]);
        var person = {
          name: name, prog: p[1] || '', inst: (p[2] || '').replace(/\s*\(.*$/, ''), start: d,
          research: ((/Research:\s*(.+?)(?:\.\s|\.$|$)/.exec(s) || [])[1] || '').replace(/\s*Received .*$/, ''),
          coadv: (/Co-advised with\s+((?:Dr\.\s*)?(?:[A-Z]\.\s*)*[A-Z][\w'’\-]+)/.exec(s) || [])[1] || '',
          diss: (/Dissertation:\s*(.+?)\.\s/.exec(s) || [])[1] || '',
          emp: ((/First employment:\s*(.+?)\.?$/.exec(s) || [])[1] || '').replace(/\s*(LinkedIn)\s*$/, ''),
          partial: /partial advising/i.test(s), advised: ((/advising,\s*([^)]+)\)/i.exec(s) || [])[1] || '').replace(/\s*[–-]\s*/, ' – '), li: li, fullname: li.getAttribute('data-fullname') || '',
          distinctions: Array.prototype.map.call(li.querySelectorAll('strong'), function (x) { return clean(x.textContent); }).filter(Boolean),
          linkedin: (Array.prototype.find.call(li.querySelectorAll('a'), function (x) { return /linkedin\.com/.test(x.href); }) || {}).href || ''
        };
        var phd = /Doctoral/i.test(group);
        if (phd && grad) D.people.phdAlumni.push(person);
        else if (phd) D.people.phd.push(person);
        else if (grad) { person.text = clean(s); D.people.msAlumni.push(person); D.msAlumniLis.push(li); }
        else D.people.ms.push(person);
        if (skipNews) return;
        NEWS_KEY = name;
        if (grad) news(li, dn || 'Students', d, esc(name) + ' earned the ' + esc(person.prog) + ' (' + esc(person.inst) + (person.partial ? '; partially advised' : '') + ')' + (person.emp ? '; first position: ' + esc(person.emp) : ''));
        // Current advisees are listed on the page but do not generate News posts
      } else if (sec === 'sec:awards') {
        var adv = /Advisee/i.test(ctx), paper = /Paper Awards/i.test(ctx);
        if (adv) D.distinctions.push(clean(s));
        if (skipNews || !(adv || paper || lab === 'news')) return;
        t = tailSplit(s); d = override || findDates(t.tail || s)[0];
        news(li, dn || 'Award', d, esc(t.body));
      } else if (sec === 'sec:presentations') {
        if (skipNews || !/Invited|Tutorial/i.test(ctx)) return;
        var cut = s.replace(/\.\s+Panelists:.*$/, '');
        t = tailSplit(cut); d = override || findDates(t.tail)[0] || findDates(s)[0];
        var ttl2 = title(s), rest2 = t.body.split('”').slice(1).join('”').replace(/^[,\s]+/, ''), html;
        if (/Panelist/i.test(s)) html = 'Prof. Markopoulos was a panelist at ' + esc(rest2) + ': “' + esc(ttl2) + '”';
        else if (/tutorial presented at/i.test(s)) html = 'Tutorial at ' + esc(rest2.replace(/^tutorial presented at\s*/i, '')) + ': “' + esc(ttl2) + '”';
        else html = 'Invited talk at ' + esc(rest2.replace(/^presented at\s*/i, '')) + ': “' + esc(ttl2) + '”';
        news(li, dn || 'Talk', d, html);
      } else if (sec === 'sec:service') {
        if (skipNews || !(/Conference Organization/i.test(group + label) || lab === 'news')) return;
        t = tailSplit(s); d = override || findDates(t.tail)[0];
        news(li, dn || 'Event', d, esc(t.body));
      } else if (sec === 'sec:teaching') {
        var cc = parseCourse(s, /\bRIT\b|Rochester/i.test(group) ? 'rit' : 'utsa'); cc.groupLabel = group; cc.li = li; D.courses.push(cc);
      } else if (lab === 'news') {
        t = tailSplit(s); d = override || findDates(t.tail || s)[0];
        news(li, dn || 'News', d, esc(t.body));
      }
    }
    Array.prototype.forEach.call(content.children, function (el) {
      if (el.matches('h2.sec')) { sec = el.id; group = ''; label = ''; return; }
      if (el.matches('h3.sub, h3')) { group = clean(el.textContent); label = ''; return; }
      if (el.matches('h4.subsub, h4')) { label = clean(el.textContent); return; }
      if (el.tagName === 'P' && el.querySelector('u')) {
        var txt = clean(el.querySelector('u').textContent);
        if (el.querySelector('u strong') && !el.querySelector('u em')) { group = txt; label = ''; } else label = txt;
        return;
      }
      if (sec === 'sec:bio' && el.tagName === 'P' && !D.bio) D.bio = el;
      if (sec === 'sec:grants' && el.classList.contains('stat-box')) { var m = /Sponsors include[^.]*\./.exec(clean(el.textContent)); if (m) D.sponsorText = m[0]; }
      if (el.tagName === 'UL' || el.tagName === 'OL') Array.prototype.forEach.call(el.children, function (li) { if (li.tagName === 'LI') handle(li, el); });
      if (el.tagName === 'DETAILS') {
        // Collapsed lists on markopoulos.us: <details class="alumni-ms"> holds the GRADUATED M.S./B.S. advisees (its <summary> says so).
        var prevLabel = label, dsum = el.querySelector('summary');
        if (el.classList.contains('alumni-ms') || (dsum && /Graduated|Alumni|Past|Former/i.test(dsum.textContent))) label = 'Graduated';
        Array.prototype.forEach.call(el.children, function (u) { if (u.tagName === 'UL' || u.tagName === 'OL') Array.prototype.forEach.call(u.children, function (li) { if (li.tagName === 'LI') handle(li, u); }); });
        label = prevLabel;
      }
    });
    Array.prototype.forEach.call(doc.querySelectorAll('#news-manual > li'), function (li) {
      if (/^(true|yes|1)$/i.test((li.getAttribute('data-highlight') || '').trim())) D.highlights.push({ li: li, sec: 'manual', group: '', label: '', manual: true });
      if (li.getAttribute('data-lab') === 'news') { var d0 = parseDataDate(li.getAttribute('data-date')); if (d0) D.news.push({ y: d0.y, m: d0.m, cat: li.getAttribute('data-news') || 'News', html: importHTML(li, base).innerHTML.trim(), order: D.news.length, src: li, hl: isHL(li), key: '' }); }
    });
    var c = { journal: 0, conference: 0, chapter: 0, patent: 0 };
    D.pubs.forEach(function (p) { c[p.kind] = (c[p.kind] || 0) + 1; });
    D.counts = c;
    if (D.bio) {
      var b = importHTML(D.bio, base);
      b.querySelectorAll('[data-count="refereed"]').forEach(function (x) { x.textContent = c.journal + c.conference; });
      if (D.cites) b.querySelectorAll('[data-cites]').forEach(function (x) { x.textContent = D.cites; });
      D.bio = b.innerHTML;
    }
    return D;
  }

  /* ---------- render ---------- */
  var state = { type: 'all', student: false, q: '', all: false }, DATA = null;

  function avatar(p) {
    var e = PEOPLE[familyName(p.name)];
    var full = p.fullname || (e ? e.name : p.name);
    return { full: full, html: e && e.photo ? '<img class="avatar" src="' + esc(e.photo) + '" alt="' + esc(full) + '" loading="lazy" width="92" height="92">'
      : '<span class="avatar" aria-hidden="true">' + esc(initials(full)) + '</span>' };
  }
  function renderPeople(D) {
    var cur = function (p) {
      var a = avatar(p);
      var since = p.start ? 'since ' + fmtDate(p.start) : '';
      return '<article class="card person">' + a.html + '<h3>' + esc(a.full) + '</h3>' +
        '<div class="deg">' + esc(p.prog) + (p.inst ? ', ' + esc(p.inst) : '') + (since ? ' · ' + since : '') + '</div>' +
        (p.research ? '<div class="res">' + esc(p.research) + '</div>' : '') +
        (p.coadv ? '<div class="deg">Co-advised with ' + esc(p.coadv) + '</div>' : '') +
        p.distinctions.map(function (x) { return '<div class="distinction">★ ' + esc(x.replace(/^Received\s+/i, '')) + '</div>'; }).join('') +
        (p.linkedin ? '<div class="links"><a href="' + esc(p.linkedin) + '" target="_blank" rel="noopener noreferrer">LinkedIn</a></div>' : '') + '</article>';
    };
    $('people-phd').innerHTML = D.people.phd.map(cur).join('') || '<p class="empty">—</p>';
    $('people-ms').innerHTML = D.people.ms.map(cur).join('') || '<p class="empty">—</p>';
    $('alumni-phd').innerHTML = D.people.phdAlumni.map(function (p) {
      var a = avatar(p), yr = p.start ? p.start.y : '';
      return '<div class="card alum">' + a.html.replace('class="avatar"', 'class="avatar" width="56" height="56"') + '<div><h3>' + esc(a.full) + '</h3>' +
        '<p class="muted small">' + esc(p.prog) + ', ' + esc(p.inst) + (yr ? ', ' + yr : '') + (p.advised ? ' · advised ' + esc(p.advised) + (p.partial ? ' (partial)' : '') : p.partial ? ' (partial advising)' : '') + (p.coadv ? ' · co-advised with ' + esc(p.coadv) : '') + '</p>' +
        (p.diss ? '<p class="small"><em>' + esc(p.diss) + '</em></p>' : '') +
        p.distinctions.map(function (x) { return '<div class="distinction">★ ' + esc(x.replace(/^Received\s+/i, '')) + '</div>'; }).join('') +
        (p.emp ? '<p class="pos">First position: ' + esc(p.emp) + '</p>' : '') + '</div></div>';
    }).join('');
    var ms = D.people.msAlumni, box = $('ms-alumni-box');
    box.hidden = !ms.length;
    box.open = false; // collapsed by default: no past M.S./UG researcher is visible until clicked
    $('alumni-ms').innerHTML = ms.map(function (p) {
      var rest = clean(p.text.slice(p.name.length)).replace(/^,\s*/, '');
      var yr = p.start ? p.start.y : '';
      var kind = /\bM\.S\./.test(p.prog) ? (/\bB\.S\./.test(p.prog) ? 'B.S./M.S.' : 'M.S.') : /\bB\.S\./.test(p.prog) ? 'B.S.' : /\bBBA\b/.test(p.prog) ? 'BBA' : 'M.S./B.S.';
      // split "degree, institution, year. remainder" -> head line + detail line
      var m = /^(.*?,\s*(?:19|20)\d{2}(?:\s*[–-]\s*(?:(?:19|20)\d{2}|present))?)\.?\s*(.*)$/.exec(rest);
      var head = m ? m[1] : rest, detail = m ? clean(m[2]) : '';
      return '<li class="pub alum-row"' + setSrcAttr(p.li) + '><span class="kind">' + esc(kind) + '</span><div class="body">' +
        '<p class="alum-head"><strong>' + esc(p.fullname || p.name) + '</strong>, ' + esc(head) + '</p>' +
        (detail ? '<p class="alum-detail">' + esc(detail) + '</p>' : '') +
        (p.linkedin ? '<p class="row-link"><a href="' + esc(p.linkedin) + '" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></p>' : '') + '</div></li>';
    }).join('');
    box.querySelector('summary').innerHTML = '<span class="ms-alumni-title">Past M.S. &amp; undergraduate researchers</span> <span class="n">(' + ms.length + ')</span>';
  }
  function startKey(g) {
    var m = /(\d{1,2})\/((?:19|20)\d{2})/.exec(g.dates || '');
    if (m) return (+m[2]) * 12 + (+m[1]);
    return (g.y || 0) * 12;
  }
  function startYear(g) { var m = /(?:19|20)\d{2}/.exec(g.dates || ''); return m ? +m[0] : (g.y || 0); }
  var ps = { status: 'all', sponsor: '', role: '', q: '' }, cs = { inst: 'all', q: '' };
  function allProjects(D) {
    D.grants.current.forEach(function (g) { g.status = 'active'; });
    D.grants.past.forEach(function (g) { g.status = 'past'; });
    return D.grants.current.concat(D.grants.past);
  }
  function projRow(g) {
    var active = g.status === 'active', meta = [];
    if (g.dates) meta.push('<span>' + esc(fmtRange(g.dates)) + '</span>');
    if (g.role) meta.push('<span>Role: ' + esc(g.role) + '</span>');
    if (g.num) meta.push('<span>Award #' + esc(g.num) + '</span>');
    if (g.total) meta.push('<span>Total: ' + esc(g.total) + '</span>');
    if (g.share) meta.push('<span>Own share: ' + esc(g.share) + '</span>');
    var si = sponsorInfo(g.sponsor), split = !!(si && /-unthsc\.svg$/.test(si.logo));
    return '<li class="pub logo-row proj-row' + (split ? ' split-row' : '') + '" data-status="' + g.status + '">' + sponsorMark(g.sponsor) + '<div class="body">' +
      '<p class="row-title">' + esc(g.title) + ' <span class="status ' + (active ? 'active' : 'past') + '">' + (active ? 'Active' : 'Past') + '</span></p>' +
      '<p class="row-sub">' + esc(sponsorName(g.sponsor)) + '</p>' +
      (meta.length ? '<p class="row-meta">' + meta.join('') + '</p>' : '') +
      (g.note ? '<p class="row-note">' + esc(g.note) + '</p>' : '') +
      (g.link ? '<p class="row-link"><a href="' + esc(g.link.href) + '" target="_blank" rel="noopener noreferrer">' + esc(g.link.text) + ' ↗</a></p>' : '') +
      '</div></li>';
  }
  function fillSelect(sel, items, label) {
    var cur = sel.value;
    sel.innerHTML = '<option value="">' + label + '</option>' + items.map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>'; }).join('');
    sel.value = items.some(function (x) { return x[0] === cur; }) ? cur : '';
  }
  function renderProjects(D) {
    var all = allProjects(D), sp = {}, roles = {};
    all.forEach(function (g) { var k = sponsorKey(g.sponsor), e = sponsorInfo(g.sponsor); sp[k] = e ? e.name.replace(/\s*\(.*$/, '').replace(/^NYSTAR .*/, 'NYSTAR CoE, Univ. of Rochester') : clean(g.sponsor); if (g.role) roles[g.role] = 1; });
    fillSelect($('proj-sponsor'), Object.keys(sp).map(function (k) { return [k, sp[k]]; }).sort(function (a, b) { return a[1].localeCompare(b[1]); }), 'All sponsors');
    fillSelect($('proj-role'), Object.keys(roles).sort().map(function (r) { return [r, r]; }), 'All roles');
    ps.sponsor = $('proj-sponsor').value; ps.role = $('proj-role').value;
    var na = D.grants.current.length;
    $('proj-summary').textContent = all.length + ' projects · ' + na + ' active · ' + (all.length - na) + ' past · grouped by start year';
    renderProjectList();
  }
  function renderProjectList() {
    var D = DATA, q = ps.q.toLowerCase();
    var list = allProjects(D).filter(function (g) {
      if (ps.status !== 'all' && g.status !== ps.status) return false;
      if (ps.sponsor && sponsorKey(g.sponsor) !== ps.sponsor) return false;
      if (ps.role && g.role !== ps.role) return false;
      return !q || [g.title, sponsorName(g.sponsor), g.role, g.num, g.total, g.note, g.dates].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    list.sort(function (a, b) { return startKey(b) - startKey(a); });
    var html = '';
    function group(label, items) { return '<div class="pub-year">' + label + ' <span class="n">' + items.length + '</span></div><ol class="pubs">' + items.map(projRow).join('') + '</ol>'; }
    var yrs = Array.from(new Set(list.map(startYear))).sort(function (a, b) { return b - a; });
    yrs.forEach(function (y) { html += group(y || 'Undated', list.filter(function (g) { return startYear(g) === y; })); });
    $('proj-list').innerHTML = html || '<p class="empty">No projects match these filters.</p>';
    fixLinks(); sizeScrollBoxes();
  }
  function highlightAdvisees(node) {
    node.querySelectorAll('sup').forEach(function (sup) {
      if (!/[†]/.test(sup.textContent)) return;
      var prev = sup.previousSibling;
      if (!prev || prev.nodeType !== 3) return;
      var m = /((?:[A-Z][\w'’\-]*\.?\s)+[A-Z][\w'’\-]+)\s*$/.exec(prev.textContent);
      if (!m) return;
      var before = prev.textContent.slice(0, m.index), mk = document.createElement('mark');
      mk.className = 'adv'; mk.textContent = m[1];
      prev.textContent = before; prev.after(mk); mk.appendChild(sup);
    });
    return node;
  }
  var KIND = { journal: 'Journal', conference: 'Conference', chapter: 'Chapter', patent: 'Patent' };
  function renderPubs() {
    var D = DATA, q = state.q.toLowerCase();
    var list = D.pubs.filter(function (p) {
      return (state.type === 'all' || p.kind === state.type) &&
        (!state.student || p.student) && (!q || p.text.toLowerCase().indexOf(q) >= 0);
    });
    var years = Array.from(new Set(list.map(function (p) { return p.d ? p.d.y : 0; }))).sort(function (a, b) { return b - a; });
    var frag = document.createDocumentFragment();
    years.forEach(function (y) {
      var items = list.filter(function (p) { return (p.d ? p.d.y : 0) === y; });
      items.sort(function (a, b) { return ((b.d && b.d.m) || 0) - ((a.d && a.d.m) || 0); });
      var h = document.createElement('div'); h.className = 'pub-year'; h.innerHTML = (y || 'Undated') + ' <span class="n">' + items.length + '</span>';
      var ul = document.createElement('ol'); ul.className = 'pubs';
      items.forEach(function (p) {
        var li = document.createElement('li'); li.className = 'pub';
        var body = highlightAdvisees(p.node.cloneNode(true)); body.className = 'body';
        li.innerHTML = '<span class="kind" data-k="' + p.kind + '">' + KIND[p.kind] + '</span>';
        li.appendChild(body); ul.appendChild(li);
      });
      frag.appendChild(h); frag.appendChild(ul);
    });
    var box = $('pub-list'); box.innerHTML = '';
    if (!list.length) box.innerHTML = '<p class="empty">No publications match these filters.</p>';
    box.appendChild(frag);
    fixLinks(); sizeScrollBoxes();
  }
  function renderPubControls(D) {
    var c = D.counts;
    $('pub-summary').textContent = c.journal + ' journal articles · ' + c.conference + ' conference papers · ' + c.chapter + ' book chapters · ' + c.patent + ' patent filing' + (c.patent === 1 ? '' : 's');
    $('pub-type').querySelectorAll('button').forEach(function (b) {
      var k = b.getAttribute('data-type'), n = k === 'all' ? D.pubs.length : c[k] || 0;
      b.innerHTML = b.textContent.replace(/\s*\d+$/, '') + '<span class="n">' + n + '</span>';
    });
  }
  function renderNews(D) {
    var posts = D.news.slice().sort(function (a, b) { return (b.y - a.y) || (b.m - a.m) || (a.order - b.order); });
    var html = '', yr = null, cnt = {};
    posts.forEach(function (p) { cnt[p.y] = (cnt[p.y] || 0) + 1; });
    posts.forEach(function (p) {
      if (p.y !== yr) { yr = p.y; html += '<h3 class="news-year">' + yr + ' <span class="n">(' + cnt[yr] + ')</span></h3>'; }
      html += newsCard(p, posts.indexOf(p));
    });
    $('news-grid').innerHTML = html;
    $('news-note').textContent = 'Latest 6 shown · scroll for ' + Math.max(0, posts.length - 6) + ' more';
    NEWS_POSTS = posts;
    indexTargets();
    linkNews();
    renderFeatured();
    sizeNews();
  }

  /* ---------- News <-> entries on this page ----------
     Each news post remembers the markopoulos.us <li> it came from. Rendered entries get data-src="src-N"
     (N = position of that <li> in the source page), so a news item can jump to its project / publication / person. */
  var NEWS_POSTS = [], SRC_IDS = null, FEATURED = [];
  function norm(s) { return clean(String(s || '').replace(/[^\w\s]/g, ' ')).toLowerCase(); }
  function srcIdOf(li) {
    if (!li) return '';
    if (SRC_IDS) return SRC_IDS.get(li) || '';
    return li.__milosSrc || '';
  }
  function indexSource(doc) {
    var all = doc.querySelectorAll('li');
    if (typeof WeakMap === 'function') {
      SRC_IDS = new WeakMap();
      Array.prototype.forEach.call(all, function (li, i) { SRC_IDS.set(li, 'src-' + i); });
    } else Array.prototype.forEach.call(all, function (li, i) { li.__milosSrc = 'src-' + i; });
  }
  function setSrc(el, li) { var id = srcIdOf(li); if (el && id) el.setAttribute('data-src', id); }
  function setSrcAttr(li) { var id = srcIdOf(li); return id ? ' data-src="' + id + '"' : ''; }
  function indexTargets() {
    var D = DATA; if (!D) return;
    document.querySelectorAll('#pub-list li.pub').forEach(function (li) {
      var t = norm(li.textContent);
      var p = D.pubs.filter(function (x) { return x.li && t.indexOf(norm(x.text).slice(0, 60)) >= 0; })[0];
      if (p) setSrc(li, p.li);
    });
    document.querySelectorAll('#proj-list .proj-row').forEach(function (li) {
      var h = li.querySelector('.row-title'), t = norm(h ? h.textContent.replace(/\b(Active|Past)\s*$/, '') : li.textContent);
      var g = allProjects(D).filter(function (x) { return x.li && norm(x.title) === t; })[0];
      if (g) setSrc(li, g.li);
    });
    [['#people-phd .person', D.people.phd], ['#people-ms .person', D.people.ms], ['#alumni-phd .alum', D.people.phdAlumni]].forEach(function (pair) {
      Array.prototype.forEach.call(document.querySelectorAll(pair[0]), function (el) {
        var h = el.querySelector('h3'), name = norm(h ? h.textContent : '');
        var p = pair[1].filter(function (x) { return x.li && norm(avatar(x).full) === name; })[0];
        if (p) setSrc(el, p.li);
      });
    });
    document.querySelectorAll('#alumni-ms li').forEach(function (el) {
      var t = norm(el.textContent);
      var li = (D.msAlumniLis || []).filter(function (x) { return t.indexOf(norm(entryText(x)).slice(0, 25)) >= 0; })[0];
      if (li) setSrc(el, li);
    });
    document.querySelectorAll('#course-list .course-row').forEach(function (li) {
      var h = li.querySelector('.row-title'), t = norm(h ? h.textContent : '');
      var c = D.courses.filter(function (x) { return x.li && norm(x.title) === t; })[0];
      if (c) setSrc(li, c.li);
    });
  }
  function findTarget(p) {
    if (!p) return null;
    var id = srcIdOf(p.src);
    if (id) { var t = document.querySelector('main [data-src="' + id + '"]'); if (t) return t; }
    var k = norm(p.key); if (k.length < 4) return null;
    var pools = { Paper: '#pub-list li.pub', Patent: '#pub-list li.pub', Grant: '#proj-list .proj-row', Students: '#alumni-phd .alum, #alumni-ms li, #people-phd .person, #people-ms .person' };
    var sel = pools[p.cat]; if (!sel) return null;
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) if (norm(els[i].textContent).indexOf(k) >= 0) return els[i];
    return null;
  }
  function ensureVisible(p) {
    var t = findTarget(p);
    if (t || !p) return t;
    if ((p.cat === 'Paper' || p.cat === 'Patent') && (state.type !== 'all' || state.student || state.q)) { state.type = 'all'; state.student = false; state.q = ''; $('pub-student').checked = false; $('pub-q').value = ''; $('pub-type').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-type') === 'all'); }); renderPubs(); indexTargets(); }
    if (p.cat === 'Grant' && (ps.status !== 'all' || ps.sponsor || ps.role || ps.q)) { ps.status = 'all'; ps.sponsor = ''; ps.role = ''; ps.q = ''; $('proj-sponsor').value = ''; $('proj-role').value = ''; $('proj-q').value = ''; $('proj-status').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-status') === 'all'); }); renderProjectList(); indexTargets(); }
    return findTarget(p);
  }
  function flash(t) {
    var d = t.closest('details'); while (d) { d.open = true; d = d.parentElement && d.parentElement.closest('details'); }
    t.scrollIntoView({ behavior: 'smooth', block: 'center' });
    t.classList.remove('hl-flash'); void t.offsetWidth; t.classList.add('hl-flash');
    setTimeout(function () { t.classList.remove('hl-flash'); }, 2400);
  }
  function goToPost(p, itemEl) {
    var t = ensureVisible(p);
    if (t) { flash(t); return; }
    var a = itemEl && itemEl.querySelector('.news-text a[href^="http"], .featured-text a[href^="http"]');
    if (a) window.open(a.href, '_blank', 'noopener');
  }
  function linkNews() {
    Array.prototype.forEach.call(document.querySelectorAll('#news-grid .news-item'), function (el) {
      var p = NEWS_POSTS[+el.getAttribute('data-ni')];
      var t = findTarget(p), hasLink = !!el.querySelector('.news-text a[href^="http"]');
      el.classList.remove('news-linked'); el.removeAttribute('tabindex'); el.removeAttribute('title');
      if (t || hasLink) {
        el.classList.add('news-linked');
        el.setAttribute('tabindex', '0');
        el.setAttribute('title', t ? 'Go to this entry on the page' : 'Open link');
      }
    });
  }
  /* Featured box: entries marked data-highlight="true" on markopoulos.us (edit only there). Only items the lab
     page shows are listed (lab publications/patents/projects/people or lab news); hidden when there are none. */
  var SEC_TAG = { 'sec:research': 'Paper', 'sec:awards': 'Award', 'sec:grants': 'Grant', 'sec:ip': 'Patent', 'sec:presentations': 'Talk', 'sec:team': 'Students', 'sec:service': 'Event', 'sec:teaching': 'Teaching' };
  function renderFeatured() {
    var box = $('news-featured'), D = DATA;
    if (!box) return;
    var out = [];
    ((D && D.highlights) || []).forEach(function (h) {
      var li = h.li, id = srcIdOf(li);
      var post = NEWS_POSTS.filter(function (p) { return p.src === li; })[0];
      var onPage = id && document.querySelector('main [data-src="' + id + '"]');
      if (!post && !onPage) return; // personal-only items (service roles, positions, ...) stay off the lab page
      var text;
      if (post) text = post.html;
      else { var c = importHTML(li, 'https://markopoulos.us/'); c.querySelectorAll('ul,ol').forEach(function (x) { x.remove(); }); text = c.innerHTML.trim(); }
      var tag = (li.getAttribute('data-highlight-tag') || '').trim() || (post && post.cat) || SEC_TAG[h.sec] || 'News';
      out.push({ post: post || { src: li, cat: tag, key: '', html: text }, tag: tag, text: text, date: post ? fmtDate(post) : '' });
    });
    FEATURED = out;
    if (!out.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.innerHTML = '<div class="featured-head" id="featured-heading">Featured</div><ul class="featured-list" aria-labelledby="featured-heading">' +
      out.map(function (f, i) {
        return '<li><button type="button" class="featured-item" data-fi="' + i + '"><span class="news-meta">' +
          (f.date ? '<time>' + esc(f.date) + '</time>' : '') + '<span class="news-tag" data-cat="' + esc(f.tag) + '">' + esc(f.tag) + '</span></span>' +
          '<span class="featured-text">' + f.text + '</span></button></li>';
      }).join('') + '</ul>';
    box.hidden = false;
  }
  function newsCard(p, i) {
    return '<article class="rec-row news-item" data-cat="' + esc(p.cat) + '" data-ni="' + i + '"><time class="rec-date">' + fmtDate(p) + '</time><span class="news-tag" data-cat="' + esc(p.cat) + '">' + esc(p.cat) + '</span><div class="news-text">' + p.html + '</div></article>';
  }
  /* Fixed-height news box: exactly the first 6 posts are visible, the rest scroll inside the box */
  function sizeNews() {
    var sc = $('news-scroll'), items = sc.querySelectorAll('.news-item');
    if (!items.length) return;
    sc.style.maxHeight = 'none';
    var top = sc.getBoundingClientRect().top, k = Math.min(6, items.length), bottom = 0;
    for (var i = 0; i < k; i++) bottom = Math.max(bottom, items[i].getBoundingClientRect().bottom);
    var h = Math.ceil(bottom - top + 4);
    if (window.innerWidth <= 640) h = Math.min(h, Math.round(window.innerHeight * 0.78)); // phones: 6 stacked cards would exceed the screen
    if (bottom > top) sc.style.maxHeight = h + 'px';
    updateFade();
  }
  /* Scroll boxes (News, Projects, Publications, Courses): visible area sized to the first N rows / the latest year */
  function sizeScroll(sc, wrap, bottomEl) {
    if (!sc || !wrap) return;
    sc.style.maxHeight = 'none';
    if (bottomEl) {
      var h = Math.ceil(bottomEl.getBoundingClientRect().bottom - sc.getBoundingClientRect().top + 4);
      if (window.innerWidth <= 640) h = Math.min(h, Math.round(window.innerHeight * 0.82));
      if (h > 0) sc.style.maxHeight = h + 'px';
    }
    var scrolls = sc.scrollHeight - sc.clientHeight > 6;
    wrap.classList.toggle('no-scroll', !scrolls);
    wrap.classList.toggle('at-end', !scrolls || sc.scrollHeight - sc.scrollTop - sc.clientHeight < 6);
  }
  function sizeScrollBoxes() {
    // Projects: latest 5 projects
    var pr = document.querySelectorAll('#proj-list .proj-row');
    sizeScroll($('proj-list'), $('proj-list-wrap'), pr.length ? pr[Math.min(5, pr.length) - 1] : null);
    // Courses: latest 2 courses
    var cr = document.querySelectorAll('#course-list .course-row');
    sizeScroll($('course-list'), $('course-list-wrap'), cr.length ? cr[Math.min(2, cr.length) - 1] : null);
    // Publications: the latest year
    var py = document.querySelectorAll('#pub-list .pub-year');
    var firstList = py.length ? py[0].nextElementSibling : null;
    sizeScroll($('pub-list'), $('pub-wrap'), firstList);
  }
  function updateFade() {
    var sc = $('news-scroll'); if (!sc) return;
    $('news-wrap').classList.toggle('at-end', sc.scrollHeight - sc.scrollTop - sc.clientHeight < 6);
  }
  /* Lab bio: the personal-page bio without its closing memberships/education sentences (roughly a third shorter) */
  function shortBio(html) {
    var i = html.search(/\s*He is an? IEEE Senior Member/);
    return i > 0 ? html.slice(0, i) : html;
  }
  /* Latest term of a course as year*12+month (Spring 3, Summer 6, Fall 9); "Developed; not offered" -> 0 */
  function courseLatest(c) {
    var best = 0, re = /(Spring|Summer|Fall)\s+(\d{4})/g, m;
    while ((m = re.exec(c.terms || ''))) { var v = (+m[2]) * 12 + ({ Spring: 3, Summer: 6, Fall: 9 }[m[1]] || 0); if (v > best) best = v; }
    return best;
  }
  function courseInfo(c) { return (COURSE_INFO.filter(function (x) { return x[0].test(c.title); })[0] || [])[1] || ''; }
  function courseRow(c) {
    var inst = INSTITUTIONS[c.group] || INSTITUTIONS.utsa, desc = courseInfo(c), foot = [];
    if (c.terms) foot.push('<span><b>Taught</b> ' + esc(c.terms) + '</span>');
    if (c.rating) foot.push('<span><b>Student rating</b> ' + esc(c.rating) + (/\//.test(c.rating) ? ' (course / instructor, out of 5)' : ' (out of 5)') + '</span>');
    return '<li class="pub logo-row course-row">' + logoCell(inst.logo, inst.full, inst.name) + '<div class="body">' +
      (c.codes ? '<p class="c-codes">' + esc(c.codes) + '</p>' : '') +
      '<p class="row-title">' + esc(c.title) + '</p>' +
      (c.level ? '<p class="row-sub">' + esc(c.level) + '</p>' : '') +
      (desc ? '<p class="c-desc">' + esc(desc) + '</p>' : '') +
      (foot.length ? '<p class="row-meta">' + foot.join('') + '</p>' : '') + '</div></li>';
  }
  function renderCourses() {
    var D = DATA, q = cs.q.toLowerCase(), html = '';
    var list = D.courses.filter(function (c) {
      return (cs.inst === 'all' || c.group === cs.inst) && (!q || [c.title, c.codes, c.level, courseInfo(c)].join(' ').toLowerCase().indexOf(q) >= 0);
    });
    list = list.map(function (c, i) { return { c: c, i: i }; }).sort(function (a, b) { return (courseLatest(b.c) - courseLatest(a.c)) || (a.i - b.i); }).map(function (x) { return x.c; });
    ['utsa', 'rit'].forEach(function (g) {
      var items = list.filter(function (c) { return c.group === g; });
      if (items.length) html += '<div class="pub-year">' + esc(INSTITUTIONS[g].name) + ' <span class="n">' + items.length + '</span></div><ol class="pubs">' + items.map(courseRow).join('') + '</ol>';
    });
    $('course-list').innerHTML = html || '<p class="empty">No courses match this search.</p>';
    sizeScrollBoxes();
    var counts = { all: D.courses.length, utsa: 0, rit: 0 };
    D.courses.forEach(function (c) { counts[c.group] = (counts[c.group] || 0) + 1; });
    $('course-inst').querySelectorAll('button').forEach(function (b) {
      var k = b.getAttribute('data-inst'); b.innerHTML = b.textContent.replace(/\s*\d+$/, '') + '<span class="n">' + (counts[k] || 0) + '</span>';
    });
  }
  function renderTeaching(D) { renderCourses(); }
  function renderStats(D) {
    if (D.bio) $('pi-bio').innerHTML = shortBio(D.bio);
    renderTeaching(D);
  }
  /* Every external link opens in a new tab; in-page anchors and mailto stay as they are */
  function fixLinks() {
    document.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href') || '';
      if (/^https?:\/\//i.test(h)) {
        var same = false; try { same = new URL(h).host === location.host; } catch (e) {}
        if (!same) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer'); }
      } else if (h.charAt(0) === '#') { a.removeAttribute('target'); }
    });
  }
  function renderAll(D) {
    DATA = D;
    renderStats(D); renderProjects(D); renderPeople(D); renderPubControls(D); renderPubs(); renderNews(D); fixLinks();
  }

  /* ---------- data sources ---------- */
  function sourceURL() {
    var m = document.querySelector('meta[name="milos-source"]'), u = m ? m.content : 'https://markopoulos.us/';
    var q = new URLSearchParams(location.search).get('source');
    if (q && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) u = q; // test override (local only)
    return u;
  }
  function setSync(stateName, text) { var s = $('sync'); if (s) { s.setAttribute('data-state', stateName); s.textContent = text; } }
  function fromSnapshot() {
    var t = $('cv-snapshot'); if (!t) return null;
    var doc = new DOMParser().parseFromString('<!DOCTYPE html><body>' + t.innerHTML + '</body>', 'text/html');
    try { return { D: parseCV(doc, 'https://markopoulos.us/'), date: t.getAttribute('data-date') }; } catch (e) { return null; }
  }

  /* ---------- UI wiring (once) ---------- */
  function wire() {
    $('pub-type').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      state.type = b.getAttribute('data-type');
      this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      renderPubs();
    });
    $('pub-student').addEventListener('change', function () { state.student = this.checked; renderPubs(); });
    $('pub-q').addEventListener('input', function () { state.q = this.value.trim(); renderPubs(); });
    $('proj-status').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      ps.status = b.getAttribute('data-status');
      this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      renderProjectList();
    });
    $('proj-sponsor').addEventListener('change', function () { ps.sponsor = this.value; renderProjectList(); });
    $('proj-role').addEventListener('change', function () { ps.role = this.value; renderProjectList(); });
    $('proj-q').addEventListener('input', function () { ps.q = this.value.trim(); renderProjectList(); });
    $('course-inst').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      cs.inst = b.getAttribute('data-inst');
      this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      renderCourses();
    });
    $('course-q').addEventListener('input', function () { cs.q = this.value.trim(); renderCourses(); });
    $('news-scroll').addEventListener('scroll', updateFade, { passive: true });
    [['proj-list', 'proj-list-wrap'], ['pub-list', 'pub-wrap'], ['course-list', 'course-list-wrap']].forEach(function (x) {
      $(x[0]).addEventListener('scroll', function () { var sc = this, w = $(x[1]); w.classList.toggle('at-end', sc.scrollHeight - sc.scrollTop - sc.clientHeight < 6); }, { passive: true });
    });
    window.addEventListener('resize', sizeScrollBoxes);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeScrollBoxes);
    window.addEventListener('load', sizeScrollBoxes);
    window.addEventListener('resize', sizeNews);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeNews);
    window.addEventListener('load', sizeNews);
    // theme: 3-state System (default, follows the OS live) / Light / Dark — same 'theme' key and behavior as markopoulos.us
    var themeSwitch = $('theme-switch');
    var themeMQ = window.matchMedia('(prefers-color-scheme: dark)');
    function themePref() { var t = null; try { t = localStorage.getItem('theme'); } catch (e) {} return (t === 'light' || t === 'dark' || t === 'system') ? t : 'system'; }
    function applyThemePref(pref) {
      var dark = pref === 'dark' || (pref === 'system' && themeMQ.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.body.classList.toggle('dark', dark);
      document.documentElement.classList.remove('pre-dark');
      document.documentElement.setAttribute('data-theme-pref', pref);
      if (themeSwitch) themeSwitch.querySelectorAll('[data-pref]').forEach(function (b) { var on = b.getAttribute('data-pref') === pref; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    }
    applyThemePref(themePref());
    if (themeSwitch) {
      var chooseTheme = function (pref) { try { localStorage.setItem('theme', pref); } catch (e) {} applyThemePref(pref); };
      themeSwitch.addEventListener('click', function (e) { var b = e.target.closest('[data-pref]'); if (b) chooseTheme(b.getAttribute('data-pref')); });
      themeSwitch.addEventListener('keydown', function (e) {
        var order = ['system', 'light', 'dark'], i = order.indexOf(themePref()), j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % 3;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + 2) % 3;
        if (j === null) return;
        e.preventDefault(); chooseTheme(order[j]); themeSwitch.querySelector('[data-pref="' + order[j] + '"]').focus();
      });
    }
    var onSystemChange = function () { if (themePref() === 'system') applyThemePref('system'); };
    if (themeMQ.addEventListener) themeMQ.addEventListener('change', onSystemChange); else if (themeMQ.addListener) themeMQ.addListener(onSystemChange);
    // news items: click / Enter / Space jumps to the matching entry on this page (inline links still open normally)
    function newsActivate(e, item) {
      var a = e.target.closest && e.target.closest('a');
      if (a && item.contains(a)) return false;
      if (window.getSelection && String(window.getSelection())) return false;
      goToPost(NEWS_POSTS[+item.getAttribute('data-ni')], item);
      return true;
    }
    $('news-grid').addEventListener('click', function (e) { var item = e.target.closest('.news-item.news-linked'); if (item) newsActivate(e, item); });
    $('news-grid').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var item = e.target.closest && e.target.closest('.news-item.news-linked');
      if (!item || e.target !== item) return;
      e.preventDefault(); goToPost(NEWS_POSTS[+item.getAttribute('data-ni')], item);
    });
    if ($('news-featured')) $('news-featured').addEventListener('click', function (e) {
      var b = e.target.closest('.featured-item'); if (!b) return;
      var f = FEATURED[+b.getAttribute('data-fi')]; if (f) goToPost(f.post, b);
    });
    // back to top
    var bt = $('back-top');
    if (bt) {
      var updTop = function () { bt.classList.toggle('visible', window.scrollY > 600); };
      window.addEventListener('scroll', updTop, { passive: true }); updTop();
      bt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); var br = document.querySelector('.brand'); if (br) br.focus({ preventScroll: true }); });
    }
    // mobile nav
    var nt = $('nav-toggle');
    nt.addEventListener('click', function () { var o = document.body.classList.toggle('nav-open'); nt.setAttribute('aria-expanded', o); });
    document.querySelectorAll('.nav-links a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('nav-open'); nt.setAttribute('aria-expanded', false); }); });
    // scrollspy
    var links = {}; document.querySelectorAll('.nav-links a:not(.nav-cta)').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (en.isIntersecting && links[en.target.id]) {
            Object.keys(links).forEach(function (k) { links[k].removeAttribute('aria-current'); });
            links[en.target.id].setAttribute('aria-current', 'true');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(links).forEach(function (id) { var s = $(id); if (s) io.observe(s); });
    }
    $('yr').textContent = new Date().getFullYear();
    $('bio-more').addEventListener('click', function () { var b = $('pi-bio'), c = b.classList.toggle('clamp'); this.textContent = c ? 'Read full bio' : 'Show less'; this.setAttribute('aria-expanded', !c); });
  }

  /* ---------- boot ---------- */
  wire(); fixLinks();
  var PRE = /[?&]prerender=1/.test(location.search);
  var snap = fromSnapshot();
  if (snap) { renderAll(snap.D); setSync('snapshot', 'Snapshot of markopoulos.us · ' + (snap.date || '')); }
  if (PRE) return; // build step: snapshot only
  var src = sourceURL();
  var ctl = ('AbortController' in window) ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
  fetch(src, { cache: 'no-cache', signal: ctl ? ctl.signal : undefined, credentials: 'omit' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
    .then(function (html) {
      clearTimeout(timer);
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var D = parseCV(doc, src);
      if (!D.pubs.length) throw new Error('no publications parsed');
      renderAll(D); setSync('live', 'Live from markopoulos.us');
    })
    .catch(function (e) {
      clearTimeout(timer);
      if (window.console) console.warn('MILOS: live sync failed, using snapshot.', e);
      if (!snap) setSync('error', 'Could not load markopoulos.us');
    });
})();
