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
  var SPONSOR_LOGO = [[/\bNSF\b/, 'nsf'], [/AFOSR/, 'afosr'], [/\bNGA\b/, 'nga'], [/AFRL/, 'afrl'], [/\bNIH\b/, 'nih'], [/\bDoD\b|Department of Defense/, 'dod']];
  function sponsorMark(sp) {
    for (var i = 0; i < SPONSOR_LOGO.length; i++) if (SPONSOR_LOGO[i][0].test(sp)) return '<span class="smark"><img src="assets/sponsors/' + SPONSOR_LOGO[i][1] + '.png" alt="" loading="lazy"></span>';
    var w = clean(sp).split(/\s*[\/,]\s*/)[0], t = w.length > 8 ? w.split(/\s+/).filter(function (x) { return /^[A-Z]/.test(x); }).map(function (x) { return x[0]; }).join('').slice(0, 4) : w;
    return '<span class="smark txt" aria-hidden="true">' + esc(t) + '</span>';
  }

  /* ---------- parse the personal page ---------- */
  function parseCV(doc, base) {
    var content = doc.getElementById('layout-content');
    if (!content) throw new Error('layout-content not found');
    var D = { pubs: [], grants: { current: [], past: [] }, sponsorText: '', people: { phd: [], phdAlumni: [], ms: [], msAlumni: [] }, distinctions: [], news: [], courses: [], bio: '', cites: '' };
    var sec = '', group = '', label = '';
    var cites = doc.getElementById('scholar-cites'); D.cites = cites ? clean(cites.textContent) : '';
    function news(li, cat, d, html) {
      if (!d || !html) return;
      var nt = li && li.getAttribute('data-news-text');
      D.news.push({ y: d.y, m: d.m, cat: cat, html: nt || html, order: D.news.length });
    }
    function handle(li, list) {
      var dn = li.getAttribute('data-news'), lab = li.getAttribute('data-lab');
      if (lab === 'skip') return;
      var override = parseDataDate(li.getAttribute('data-date'));
      var s = entryText(li), ctx = group + ' | ' + label, d, t, skipNews = dn === 'skip';
      if (sec === 'sec:research') {
        var kind = list.getAttribute('data-pubs'); if (!kind) return;
        var noDoi = s.replace(/\bDOI:.*$/, '').replace(/\bISBN:.*$/, '').replace(/pp?\.\s*\d+(\s*[–-]\s*\d+)?/g, '').replace(/⋆.*$/, '');
        var ds = findDates(noDoi); d = override || ds[ds.length - 1];
        var a = li.querySelector('a[href*="doi.org"]'), em = li.querySelector('em');
        var ttl = title(s), acc = /accepted to appear/i.test(s);
        var adv = s.split('“')[0].split(/\s+and\s+|,\s*/).filter(function (x) { return x.indexOf('†') >= 0 && /[A-Za-z]/.test(x); }).map(function (x) { return clean(x.replace(/[†‡]/g, '')); });
        var award = (/⋆\s*(.+)$/.exec(s) || [])[1];
        D.pubs.push({ kind: kind, d: d, text: s, node: importHTML(li, base), student: adv.length > 0 });
        if (skipNews) return;
        var tHtml = a ? '<a href="' + esc(a.href) + '" target="_blank" rel="noopener noreferrer">“' + esc(ttl) + '”</a>' : '“' + esc(ttl) + '”';
        var lead = kind === 'journal' ? 'Journal paper' + (acc ? ' accepted' : '') + ' in <em>' + esc(em ? clean(em.textContent) : '') + '</em>'
          : kind === 'chapter' ? 'Book chapter in <em>' + esc(em ? clean(em.textContent) : '') + '</em>'
          : 'Conference paper' + (acc ? ' accepted' : '') + ' at ' + esc(em ? venueShort(em.textContent, d ? d.y : '') : '');
        news(li, dn || 'Paper', d, lead + ': ' + tHtml + (adv.length ? ' by lab member' + (adv.length > 1 ? 's ' : ' ') + esc(joinNames(adv)) : '') + (award ? ' — ⋆ ' + esc(award) : ''));
      } else if (sec === 'sec:ip') {
        d = override || findDates(s)[0];
        var ptitle = s.split(/\.\s+/)[0];
        var inv = ((/Inventors:\s*(.+?)\.?$/.exec(s) || [])[1] || '').split(/,\s*|\s+and\s+/).map(clean).filter(function (x) { return x && !/Markopoulos/.test(x); });
        D.pubs.push({ kind: 'patent', d: d, text: s, node: importHTML(li, base), student: inv.length > 0 });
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
        if (la) g.link = { href: la.href, text: clean(la.textContent) };
        (/Current/i.test(group) ? D.grants.current : D.grants.past).push(g);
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
          partial: /partial advising/i.test(s), advised: ((/advising,\s*([^)]+)\)/i.exec(s) || [])[1] || '').replace(/\s*[–-]\s*/, ' – '), fullname: li.getAttribute('data-fullname') || '',
          distinctions: Array.prototype.map.call(li.querySelectorAll('strong'), function (x) { return clean(x.textContent); }).filter(Boolean),
          linkedin: (Array.prototype.find.call(li.querySelectorAll('a'), function (x) { return /linkedin\.com/.test(x.href); }) || {}).href || ''
        };
        var phd = /Doctoral/i.test(group);
        if (phd && grad) D.people.phdAlumni.push(person);
        else if (phd) D.people.phd.push(person);
        else if (grad) D.people.msAlumni.push(clean(s));
        else D.people.ms.push(person);
        if (skipNews) return;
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
        D.courses.push(parseCourse(s, /UT San Antonio/i.test(group) ? 'utsa' : 'rit'));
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
      if (el.tagName === 'DETAILS') Array.prototype.forEach.call(el.children, function (u) { if (u.tagName === 'UL' || u.tagName === 'OL') Array.prototype.forEach.call(u.children, function (li) { if (li.tagName === 'LI') handle(li, u); }); });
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
    $('alumni-ms').innerHTML = ms.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    box.querySelector('summary').textContent = 'M.S. and B.S. alumni (' + ms.length + ')';
  }
  function startKey(g) {
    var m = /(\d{1,2})\/((?:19|20)\d{2})/.exec(g.dates || '');
    if (m) return (+m[2]) * 12 + (+m[1]);
    return (g.y || 0) * 12;
  }
  function projectCard(g, status) {
    var badge = status + (g.sponsor ? ' · ' + g.sponsor : '');
    var meta = [];
    if (g.dates) meta.push('<span>' + esc(fmtRange(g.dates)) + '</span>');
    if (g.role) meta.push('<span>Role: ' + esc(g.role) + '</span>');
    if (g.num) meta.push('<span>Award #' + esc(g.num) + '</span>');
    if (g.total) meta.push('<span>Total: ' + esc(g.total) + '</span>');
    if (g.share) meta.push('<span>Own share: ' + esc(g.share) + '</span>');
    return '<article class="card proj"><div class="proj-head">' + sponsorMark(g.sponsor) +
      '<div class="proj-body"><span class="badge">' + esc(badge) + '</span>' +
      '<h3>' + esc(g.title) + '</h3>' +
      (meta.length ? '<div class="meta">' + meta.join('') + '</div>' : '') +
      (g.note ? '<p class="proj-note">' + esc(g.note) + '</p>' : '') +
      (g.link ? '<p class="proj-link"><a href="' + esc(g.link.href) + '" target="_blank" rel="noopener noreferrer">' + esc(g.link.text) + ' ↗</a></p>' : '') +
      '</div></div></article>';
  }
  function renderProjects(D) {
    $('projects-current').innerHTML = D.grants.current.map(function (g) { return projectCard(g, 'Active'); }).join('') || '<p class="empty">No active projects listed.</p>';
    var past = D.grants.past.slice().sort(function (a, b) { return startKey(b) - startKey(a); });
    $('projects-past').classList.add('grid', 'g2');
    $('projects-past').innerHTML = past.map(function (g) { return projectCard(g, 'Past'); }).join('');
    $('sponsor-text').textContent = D.sponsorText;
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
    var filtered = state.type !== 'all' || state.student || q;
    var years = Array.from(new Set(list.map(function (p) { return p.d ? p.d.y : 0; }))).sort(function (a, b) { return b - a; });
    var cutoff = years.length ? years[0] - 3 : 0, hidden = 0, frag = document.createDocumentFragment();
    years.forEach(function (y) {
      var items = list.filter(function (p) { return (p.d ? p.d.y : 0) === y; });
      if (!filtered && !state.all && y < cutoff) { hidden += items.length; return; }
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
    var more = $('pub-more'); more.hidden = !hidden; more.textContent = 'Show earlier years (' + hidden + ' more)'; fixLinks();
  }
  function renderPubControls(D) {
    var c = D.counts;
    $('pub-summary').textContent = c.journal + ' journal articles · ' + c.conference + ' conference papers · ' + c.chapter + ' book chapters · ' + c.patent + ' patent filing' + (c.patent === 1 ? '' : 's');
    $('pub-type').querySelectorAll('button').forEach(function (b) {
      var k = b.getAttribute('data-type'), n = k === 'all' ? D.pubs.length : c[k] || 0;
      b.innerHTML = b.textContent.replace(/\s*\d+$/, '') + '<span class="n">' + n + '</span>';
    });
  }
  function newsCard(p) {
    return '<article class="rec-row news-item" data-cat="' + esc(p.cat) + '"><time class="rec-date">' + fmtDate(p) + '</time><span class="news-tag">' + esc(p.cat) + '</span><div class="news-text">' + p.html + '</div></article>';
  }
  function renderNews(D) {
    var posts = D.news.slice().sort(function (a, b) { return (b.y - a.y) || (b.m - a.m) || (a.order - b.order); });
    var html = '', yr = null, cnt = {};
    posts.forEach(function (p) { cnt[p.y] = (cnt[p.y] || 0) + 1; });
    posts.forEach(function (p) {
      if (p.y !== yr) { yr = p.y; html += '<h3 class="news-year">' + yr + ' <span class="n">(' + cnt[yr] + ')</span></h3>'; }
      html += newsCard(p);
    });
    $('news-grid').innerHTML = html;
    $('news-note').textContent = 'Latest 6 shown · scroll for ' + Math.max(0, posts.length - 6) + ' more';
    sizeNews();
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
  function updateFade() {
    var sc = $('news-scroll'); if (!sc) return;
    $('news-wrap').classList.toggle('at-end', sc.scrollHeight - sc.scrollTop - sc.clientHeight < 6);
  }
  /* Lab bio: the personal-page bio without its closing memberships/education sentences (roughly a third shorter) */
  function shortBio(html) {
    var i = html.search(/\s*He is an? IEEE Senior Member/);
    return i > 0 ? html.slice(0, i) : html;
  }
  function renderTeaching(D) {
    var us = D.courses.filter(function (c) { return c.group === 'utsa'; }), rit = D.courses.filter(function (c) { return c.group === 'rit'; });
    $('courses').innerHTML = us.map(function (c) {
      var info = COURSE_INFO.filter(function (x) { return x[0].test(c.title); })[0] || [];
      var terms = c.terms ? '<p class="c-terms"><b>Taught</b> ' + esc(c.terms) + '</p>' : '';
      return '<article class="card course"><div class="c-codes">' + esc(c.codes) + '</div><h3>' + esc(c.title) + '</h3>' +
        (c.level ? '<div class="c-level">' + esc(c.level) + '</div>' : '') +
        (info[1] ? '<p class="c-desc">' + esc(info[1]) + '</p>' : '') +
        '<div class="c-foot">' + terms + (c.rating ? '<p class="c-terms"><b>Student rating</b> ' + esc(c.rating) + ' (course / instructor, out of 5)</p>' : '') + '</div></article>';
    }).join('');
    $('rit-box').hidden = !rit.length;
    $('courses-rit').innerHTML = rit.map(function (c) {
      return '<li><span class="r-title">' + esc(c.title) + '</span> <span class="muted">' + esc(c.codes) + (c.level ? ' · ' + esc(c.level) : '') + (c.terms ? ' · ' + esc(c.terms) : '') + '</span></li>';
    }).join('');
  }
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
    $('pub-more').addEventListener('click', function () { state.all = true; renderPubs(); });
    $('news-scroll').addEventListener('scroll', updateFade, { passive: true });
    window.addEventListener('resize', sizeNews);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeNews);
    window.addEventListener('load', sizeNews);
    // theme (same key as markopoulos.us)
    var tb = $('theme-toggle');
    function applyTheme(dark) { document.body.classList.toggle('dark', dark); document.documentElement.classList.toggle('dark', dark); document.documentElement.classList.remove('pre-dark'); tb.textContent = dark ? '☀️' : '🌙'; tb.setAttribute('aria-pressed', dark); }
    var saved = null; try { saved = localStorage.getItem('theme'); } catch (e) {}
    applyTheme(saved !== 'light'); // default dark; only an explicit "light" choice overrides
    tb.addEventListener('click', function () { var d = !document.body.classList.contains('dark'); applyTheme(d); try { localStorage.setItem('theme', d ? 'dark' : 'light'); } catch (e) {} });
    // mobile nav
    var nt = $('nav-toggle');
    nt.addEventListener('click', function () { var o = document.body.classList.toggle('nav-open'); nt.setAttribute('aria-expanded', o); });
    document.querySelectorAll('.nav-links a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('nav-open'); nt.setAttribute('aria-expanded', false); }); });
    // scrollspy
    var links = {}; document.querySelectorAll('.nav-links a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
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
  if (PRE) state.all = true; // build step: put every publication in the static HTML (SEO)
  var snap = fromSnapshot();
  if (snap) { renderAll(snap.D); setSync('snapshot', 'Snapshot of markopoulos.us · ' + (snap.date || '')); }
  if (PRE) return; // build step: snapshot only
  state.all = false;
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
