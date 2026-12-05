/* =====================================================================
   MMS Daily Digest: one engine, two places.
   - In the MMS (Settings > Daily Digest) it builds the preview and the
     "Send Now" emails from what is on screen.
   - On a schedule, mms/digest/run.mjs loads this same file in Node and
     builds the same emails from the same records.
   It knows nothing about the page: everything it needs is passed in.
   ===================================================================== */
(function (root) {
  'use strict';
  var D = {};
  var APP = 'https://resources.mismo.org/mms/';
  var LOGO = 'https://resources.mismo.org/mismo-signature-logo.png';
  var HOURS_URL = 'https://resources.mismo.org/contractor-hq/';
  var MT_URL = 'https://resources.mismo.org/meeting-trackers/';

  /* Every switch the digest has. Settings shows them as tick boxes. */
  D.SECTIONS = [
    { group: 'Every Day', items: [
      ['yourMove', 'Your move', 'Work requests waiting on the facilitator right now, with the next step.'],
      ['overdue', 'Past target', 'Work past its Target to Submit to IM date.'],
      ['targetUpdate', 'Update your Target to Submit to IM date', 'Targets that have passed or are coming up, with a nudge to change the date if it is no longer right.'],
      ['stalled', 'Sitting too long', 'Work that has not moved in longer than the stalled limit.'],
      ['cpToday', 'Comment period ends today', ''],
      ['cpTomorrow', 'Comment period ends tomorrow', ''],
      ['cpWeek', 'Comment period ends this week', 'Ending in the next seven days, after tomorrow.'],
      ['cpOpening', 'Comment period opens soon', 'Opening in the next seven days.'],
      ['cpAll', 'Show every open comment period, not just their own', 'Applies to the four comment period lines above.'],
      ['comments', 'New comments received', 'Comments sent through the comment form since the last digest.'],
      ['attendance', 'Meeting attendance still to log', 'Workgroup meetings in Meeting Trackers with no attendance logged yet.'],
      ['asks', 'Their requests waiting on MISMO staff', 'Hold, close or cancel requests not decided yet.'],
      ['arch', 'Architecture Help', 'Their open architecture requests and where each stands.'],
      ['media', 'MISMO Media requests for their work', 'Calls for Participation, posts and announcements in progress.'],
      ['movedToday', 'What moved today', 'Changes other people made to their work today.']
    ] },
    { group: 'Friday: the Weekly Wrap-Up', items: [
      ['wkOn', 'Send a weekly wrap-up on Fridays', 'Friday’s email becomes a look back at the week and ahead to next week.'],
      ['wkMoved', 'What moved this week', ''],
      ['wkPublished', 'Published this week (all MISMO)', ''],
      ['wkComment', 'Comment periods that opened or closed this week', ''],
      ['wkNext', 'Coming up next week', 'Targets and comment dates in the next seven days.'],
      ['wkOverdue', 'Still past target', '']
    ] },
    { group: 'Monday', items: [
      ['hours', 'Hours still to log in Contractor HQ', 'Weeks the facilitator has not submitted yet. Only for people who log time.']
    ] }
  ];
  D.DEFAULTS = {
    on: false, days: [1, 2, 3, 4, 5], hour: 16, cc: [], ccNames: '',
    skipEmpty: true, actionOnly: true, targetSoonDays: 14, staleDays: 45, attendanceDays: 60,
    sections: { yourMove: true, overdue: true, targetUpdate: true, stalled: true, cpToday: true, cpTomorrow: true, cpWeek: true, cpOpening: false, cpAll: false,
      comments: true, attendance: true, asks: true, arch: true, media: false, movedToday: true,
      wkOn: true, wkMoved: true, wkPublished: true, wkComment: true, wkNext: true, wkOverdue: true, hours: true },
    skip: {}
  };
  D.settings = function (s) {
    var o = JSON.parse(JSON.stringify(D.DEFAULTS));
    if (!s) return o;
    Object.keys(s).forEach(function (k) { if (k !== 'sections' && k !== 'skip') o[k] = s[k]; });
    Object.assign(o.sections, s.sections || {}); Object.assign(o.skip, s.skip || {});
    return o;
  };

  /* ---------- dates, always in Eastern time ---------- */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function et(d) {
    var p = {};
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    } catch (e) { p = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), minute: d.getMinutes() }; }
    var ymd = p.year + '-' + String(p.month).padStart(2, '0') + '-' + String(p.day).padStart(2, '0');
    return { ymd: ymd, min: (+p.hour) * 60 + (+p.minute), dow: U(ymd).getUTCDay() };
  }
  function U(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; }
  function Y(d) { return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }
  function add(s, n) { var d = U(s); d.setUTCDate(d.getUTCDate() + n); return Y(d); }
  function diff(a, b) { var x = U(a), y = U(b); return (x && y) ? Math.round((y - x) / 864e5) : null; }
  function f(s) { var d = U(s); return d ? MON[d.getUTCMonth()] + ' ' + d.getUTCDate() : ''; }
  function fl(s) { var d = U(s); return d ? DOW[d.getUTCDay()] + ', ' + MON[d.getUTCMonth()] + ' ' + d.getUTCDate() : ''; }
  function ageTxt(n) { if (n == null) return ''; if (n < 60) return n + ' day' + (n === 1 ? '' : 's'); if (n < 365) return Math.round(n / 30.4) + ' months'; const y = (n / 365).toFixed(1).replace(/\.0$/, ''); return y + (y === '1' ? ' year' : ' years'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function same(a, b) { a = String(a || '').trim().toLowerCase(); b = String(b || '').trim().toLowerCase(); if (!a || !b) return false; if (a === b) return true; var fa = a.split(/\s+/), fb = b.split(/\s+/); return fa.length === 1 ? fa[0] === fb[0] : (fb.length === 1 ? fb[0] === fa[0] : false); }

  /* ---------- the process, from the same settings the MMS uses ---------- */
  function proc(process) { var p = process || {}; return (p.presets && p.presets[p.active]) || { stages: [], gov: 'GC' }; }
  function stageName(P, k) { var s = (P.stages || []).find(function (x) { return x.key === k; }); return s ? s.name : (k === 'published' ? 'Published' : k); }
  var ENTRY = { approved: ['bet', 'submitted'], cfp: ['bet'], kickoff: ['cfpPublished', 'bet'], work: ['workStart', 'kickoffMeeting', 'kickoffGc', 'bet'], aireview: ['aiSubmitted'], im: ['imSubmitted', 'aiDecision'], awg: ['awgSubmitted', 'imDecision'], designation: ['awgDecision'], 'gc-comment': ['designation', 'awgDecision'], comment: ['commentStart', 'commentPublished', 'gcComment'], post: ['commentEnd'], 'gc-publish': ['commentEnd', 'postGc'], release: ['postGc'] };
  // work brought over from Smartsheet was stamped with its IM or work start date: use the date it entered its current stage
  function stageAge(t, today) { var d = t.dates || {}, imp = t.importedAt && t.source === 'smartsheet' && t.stageSince === (d.imSubmitted || d.workStart || t.importedAt), since = t.stageSince;
    if (!since || imp) { var c = (ENTRY[t.stage] || []).map(function (k) { return d[k]; }).filter(function (x) { return x && x <= today; }).sort(); since = c.length ? c[c.length - 1] : (t.importedAt || t.stageSince || d.workStart || ''); }
    return diff(String(since).slice(0, 10), today); }
  function pastTarget(t, today) { var d = t.dates || {}; return t.state === 'active' && !t.split && !t.rides && d.targetIM && d.targetIM < today && ['approved', 'cfp', 'kickoff', 'work', 'aireview'].indexOf(t.stage) >= 0; }
  /* ---------- whose move it is: the MMS's own My Queue rule, so the scheduled sender's email
     matches My Queue. A copy of whoseMove() (app1.js) with its wrappers: Architecture Help
     (archwr.js) and the Reference Model QC step (imdesk.js); isMine() with the IM and AWG
     facilitator rule (cpcard.js); dueNow() and waitingOn() (app1.js). The MMS passes its own
     moveFor, which always wins; this is used when nothing is passed (the GitHub sender). ---------- */
  var ASK_THIS = { hold: 'put this on hold', resume: 'resume this', close: 'close this', cancel: 'cancel this' };
  function allPeople(people) { var p = people || {}, out = (p.facilitators || []).slice(); Object.keys(p.roles || {}).forEach(function (r) { out = out.concat(p.roles[r] || []); }); return out.filter(function (x) { return x && x.name; }); }
  function personByName(people, n) { var all = allPeople(people), l = String(n || '').toLowerCase(); return all.find(function (p) { return String(p.name).toLowerCase() === l; }) || all.find(function (p) { return same(p.name, n); }); }
  function peopleFor(ctx, role, t) {
    if (role === 'facilitator') return t && t.facilitator ? [personByName(ctx.people, t.facilitator) || { name: t.facilitator, email: '' }] : [];
    return ((ctx.people && ctx.people.roles && ctx.people.roles[role]) || []).filter(Boolean);
  }
  function portalItemFor(ctx, t, k) {
    var Q = (k === 'im' ? ctx.imPortalQ : ctx.awgPortalQ) || {};
    return Object.keys(Q).map(function (x) { return Q[x]; }).filter(function (q) { return q && !q.hist && (q.status === 'awaiting' || q.status === 'carried') && (q.ticket === t.id || (!q.ticket && q.wr === t.wr)); })
      .sort(function (a, b) { return (a.test ? 1 : 0) - (b.test ? 1 : 0); })[0] || null;
  }
  function archOpenFor(ctx, t) {
    var A = ctx.arch || {};
    return Object.keys(A).map(function (k) { return A[k]; }).filter(function (a) { return a && a.ticket === t.id && ['Done', 'Declined'].indexOf(a.status) < 0; })
      .sort(function (a, b) { return String(b.id).localeCompare(String(a.id)); });
  }
  function rlMoveD(t) { var L = t.links || {}, R = t.rl || {}, round = Number(t.commentRound) || 1, card = String((t.cpCard && t.cpCard.text) || '').trim();
    if (t.state !== 'active' || t.rides || t.practice) return null;
    if (t.stage === 'comment' && ((t.sub || '') === 'setup' || !(t.dates && t.dates.commentStart) || (!L.resourceLibrary && t.cpFile && t.cpFile.url && (Number(t.cpFile.round) || 1) === (Number(t.commentRound) || 1)))) { var c = R.comment && R.comment.round === round ? R.comment : null;
      if (c && c.status === 'posted') return null;
      if (c && c.status === 'requested') return { role: '', text: 'The systems account is making the Resource Library entry; the comment period starts when it is posted' };
      if (c && c.status === 'failed') return { role: 'website', text: 'The Resource Library posting did not go through: try again, or make the entry by hand' };
      if (t.rlByHand) return { role: 'website', text: 'Make the Resource Library entry and add its link: the comment period starts that day' };
      var posted = !!(t.cpFile && t.cpFile.url && (Number(t.cpFile.round) || 1) === round), drafted = !!(t.cpDraft && t.cpDraft.card && String(t.cpDraft.card.text || '').trim());
      if ((t.sub || '') !== 'setup' && t.dates && t.dates.commentStart) return { role: 'website', text: 'Open for comment without its Resource Library entry: review the posting and press Publish for Comment (its dates stay as they are)' };
      if (!posted) return null;   /* the facilitator suggests the files; MISMO staff choose and post them (the rule below) */
      if (!card) return drafted ? { role: 'staff', text: 'Post the Comment Period card the facilitator drafted, then review the Resource Library posting' } : { role: 'facilitator', text: 'Draft the Comment Period card; MISMO staff post it and publish it to the Resource Library' };
      return { role: 'website', text: 'Review the Resource Library posting and press Publish for Comment: the comment period starts when it is posted' }; }
    if (t.stage === 'release' && t.kind !== 'Reference Model Change') { var r = R.final || null;
      if (!(t.finalFiles && (t.finalFiles.files || []).length) && !(r && r.status === 'posted') && !t.rlByHand) return { role: 'facilitator', text: 'Put the license language in the files and Choose the Final Files; MISMO staff then publish them' };
      if (r && r.status === 'requested') return { role: '', text: 'The systems account is replacing the files on the Resource Library entry' };
      if (r && r.status === 'failed') return { role: 'website', text: 'The final Resource Library posting did not go through: try again, or replace the files by hand' };
      if (r && r.status === 'posted') return { role: 'website', text: 'Review Website: Find a Work Product and press Mark Published' };
      var fd = String(t.rlFinalDesc || (t.wp && t.wp.summary) || card.split(/(?<=[.!?])\s+/).filter(function (x) { return !/\b(comment|open through|proposed)\b/i.test(x); }).join(' ')).trim();
      if (!(r && r.status) && !t.rlByHand && !fd) return { role: 'facilitator', text: 'Write the final description for the Resource Library entry (Edit the Title, Category or Description); then the Website Admin publishes it' };
      return { role: 'website', text: 'Review the final Resource Library posting and press Publish Final, then Mark Published' }; }
    return null; }
  function baseMove(ctx, t) {
    if (t.request) return { role: 'staff', text: (t.request.by || 'The facilitator') + ' asked to ' + (ASK_THIS[t.request.kind] || t.request.kind) };
    if (t.split) return { role: '', text: '' };
    if (t.rides && t.state === 'active' && t.kind !== 'Reference Model Change' && t.stage === 'post' && !t.commentReport) return { role: 'facilitator', text: 'Report what came back from comment (then it moves with the release)' };
    if (t.rides && t.state === 'active') return { role: '', text: '' };
    if (t.state === 'hold') return { role: 'staff', hold: true, text: 'On hold' + (t.holdReason ? ': ' + t.holdReason : '') };
    if (t.state !== 'active') return { role: '', text: '' };
    var g = 'Governance', sub = t.sub || '';
    var rlw = rlMoveD(t); if (rlw) return rlw;   /* CN-109 / CN-111 (Nov 29, 2026): staff post; the systems account makes the Resource Library entry */
    switch (t.stage) {
      case 'approved': return { role: 'staff', text: 'Set the start date, size and target' };
      case 'cfp': return sub === 'published' ? { role: 'staff', text: 'Confirm the Call for Participation is out' } : { role: 'media', text: 'Draft and publish the Call for Participation' };
      case 'kickoff': return { role: 'facilitator', text: 'Hold the kickoff meeting (the MMS records it from Meeting Trackers)' };
      case 'work': return { role: 'facilitator', text: 'Build the work product; send it to Erin for editor review when ready' };
      case 'aireview':
        /* Dec 2, 2026: the editor review is back with Erin (t.ed) */
        if (t.ed && t.ed.status === 'with-erin') return { role: 'imawg', text: 'Do the editor and readiness review, then send it back (Ready for IM, or Updates Needed)' };
        if (t.ed && t.ed.status === 'updates') return { role: 'facilitator', text: 'Make the updates Erin asked for, then send it back to Erin or on to IM Review' };
        if (t.ed && t.ed.status === 'ready') return { role: 'facilitator', text: 'Erin finished the editor review: send it to IM Review' };
        if (sub === 'updates') return { role: 'facilitator', text: 'Make the updates AI Review found, then resubmit' };
        if (sub === 'reviewed') return { role: 'facilitator', text: 'Read the AI Review and send to IM, or make updates' };
        return { role: 'facilitator', text: 'Run the AI Review on the submission' };
      case 'im': case 'awg': {
        var nm = t.stage === 'im' ? 'IM' : 'AWG';
        if (sub === 'updates') return { role: 'facilitator', text: 'Make the ' + nm + ' updates, then resubmit' };
        if (sub === 'prep') return { role: 'facilitator', text: 'Submit to ' + nm + ' through MISMO Connect' };
        var pq = portalItemFor(ctx, t, t.stage);
        if (pq) return { role: 'imawg', text: pq.status === 'carried' ? 'Carried to the next AWG call' : (t.stage === 'awg' ? 'On the AWG agenda' : 'With the IM reviewers' + (pq.rows && pq.done ? ': ' + pq.done + ' of ' + pq.rows + ' rows decided' : '')) };
        return { role: 'imawg', text: sub === 'in-review' ? nm + ' is reviewing' : t.stage === 'im' ? 'Send it to IM: run Reference Model QC if it has Reference Model changes' : 'Waiting for ' + nm + ' Review' };
      }
      case 'designation': return { role: 'vps', text: 'Designate the license' };
      case 'gc-comment': return { role: 'gov', text: g + ' approval to go to comment' };
      case 'comment': return sub === 'setup' ? (!(t.cpFile && t.cpFile.url) ? ((t.cpDraft && t.cpDraft.files && (t.cpDraft.files.list || []).length) ? { role: 'staff', text: 'Check and post the files the facilitator picked' } : { role: 'facilitator', text: 'Put the Comment Period (IPR) language in the files, add them to Files, then Pick the Files for Comment (MISMO staff check and post them)' }) : { role: 'website', text: 'Add the Resource Library link: the comment period starts that day' }) : (function () { var e = f(t.dates && t.dates.commentEnd), c = t.cpCard || {}, L = t.links || {}, td = new Date().toISOString().slice(0, 10);
        if (t.dates && t.dates.commentStart && t.dates.commentStart > td) return { role: '', text: 'Opens for comment ' + f(t.dates.commentStart) };
        var D = t.cpDraft || {}, sug = D.files && (D.files.list || []).length, drafted = D.card && String(D.card.text || '').trim();
        if (!(t.cpFile && t.cpFile.url) && !c.nonMember) return sug ? { role: 'staff', text: 'Open for comment until ' + e + ' with nothing for non-members to download: check and post the files the facilitator picked' } : { role: 'facilitator', text: 'Open for comment until ' + e + ' with nothing for non-members to download: Pick the Files for Comment for MISMO staff to post' };
        if (!L.resourceLibrary) return { role: 'website', text: 'Open for comment until ' + e + ': add the Resource Library link so members can open it' };
        if (!c.text) return drafted ? { role: 'staff', text: 'Open for comment until ' + e + ': post the Comment Period Card the facilitator drafted' } : { role: 'facilitator', text: 'Open for comment until ' + e + ': draft the Comment Period Card (what the website says about it) for MISMO staff to post' };
        return { role: '', text: 'Open for comment until ' + e }; })();
      case 'post': if (sub === 'pubgov') return { role: 'gov', text: g + ' approval to publish as ' + (/standard/i.test(t.classification || '') ? 'Candidate Recommendation' : 'Final') + ' (approved for comment before approval to publish was part of it)' };
        return { role: 'facilitator', text: t.finalFiles ? 'Report what came back from comment' : 'Put the license language in the files and Choose the Final Files, then report what came back from comment' };
      case 'gc-publish': return { role: 'gov', text: g + ' approval to publish as ' + (/standard/i.test(t.classification || '') ? 'Candidate Recommendation' : 'Final') };
      case 'release': return { role: 'website', text: 'Publish the pages and announcement' };
    }
    var sd = (ctx.P.stages || []).find(function (s) { return s.key === t.stage; }) || (t.stage === 'published' ? { key: 'published', name: 'Published', owner: '' } : { key: t.stage, name: t.stage, owner: 'staff' });
    return { role: sd.owner || 'staff', text: sd.desc || ('Finish ' + sd.name) };
  }
  D.whoseMove = function (ctx, t) {
    var w = baseMove(ctx, t);
    /* Architecture Help (archwr.js): building work waits on its open architecture tasks */
    if (t.stage === 'work' && t.state === 'active' && w.role === 'facilitator') { var L = archOpenFor(ctx, t); if (L.length) w = { role: w.role, text: 'Waiting on Architecture Help (' + L.map(function (a) { return a.id; }).join(', ') + '), then submit for AI Review' }; }
    /* the Reference Model QC (imdesk.js): the facilitator runs it and sends it to IM */
    if (t.state === 'active' && !t.request && !t.split && !t.rides && t.stage === 'im' && ['', 'new', 'resubmitted'].indexOf(t.sub || '') >= 0 && !portalItemFor(ctx, t, 'im')) {
      var Q = ctx.imq || {}, sent = Object.keys(Q).some(function (k) { var q = Q[k]; return q && q.ticket === t.id && q.status === 'awaiting'; });
      w = sent ? { role: 'imawg', text: 'Sent to IM; it reaches IM Review when Erin or MISMO staff next open the MMS' } : { role: 'facilitator', text: 'Send it to IM: run Reference Model QC if it has Reference Model changes' };
    }
    return w;
  };
  function isMine(ctx, t, who) {
    if (!who || !who.name) return false;
    var w = D.whoseMove(ctx, t); if (!w.role) return false;
    var em = String(who.email || '').toLowerCase();
    var mine = peopleFor(ctx, w.role, t).some(function (p) { return same(p.name, who.name) || (em && p.email && String(p.email).toLowerCase() === em); });
    if (!mine) return false;
    /* the IM and AWG facilitator: IM/AWG work is in IM Review, not her queue, unless she facilitates it (cpcard.js) */
    if (w.role === 'imawg' && !same(t.facilitator, who.name)) return false;
    return true;
  }
  function dueNow(t, today) { var d = t.dates || {}, soon = add(today, 7);
    if (t.state === 'hold') return !!(t.holdUntil && t.holdUntil <= soon);
    if (t.stage === 'work') return !!(d.targetIM && d.targetIM <= soon);
    return true; }
  /* moveFor(t, person): the next step when it is waiting on that person, else null (the MMS's waitingOn) */
  D.moveFor = function (input) {
    var n = et(input.now || new Date()), ctx = { people: input.people || {}, P: proc(input.process), arch: input.arch || {}, imq: input.imq || {}, imPortalQ: input.imPortalQ || {}, awgPortalQ: input.awgPortalQ || {} };
    return function (t, person) { return isMine(ctx, t, person) && dueNow(t, n.ymd) ? (D.whoseMove(ctx, t).text || 'Your move') : null; };
  };

  /* ---------- Meeting Trackers: which meetings still need attendance ---------- */
  function meetsOn(rule, ymd) {
    if (!rule) return false; var d = U(ymd);
    if (rule.dow !== d.getUTCDay()) return false;
    if (rule.weeks === '*') return true;
    return (rule.weeks || []).indexOf(Math.floor((d.getUTCDate() - 1) / 7) + 1) >= 0;
  }
  function endMin(g) { var m = String(g.en || '').match(/^(\d{1,2}):(\d{2})$/); if (m) return (+m[1]) * 60 + (+m[2]); return 17 * 60; }
  D.attendanceOwed = function (mt, facName, now, days) {
    if (!mt || !mt.groups) return null;
    var n = et(now || new Date()), out = [];
    Object.keys(mt.groups).forEach(function (gk) {
      var g = mt.groups[gk];
      if (!g || g.removed || g.hold || g.archived || !g.rule || !same(g.fac, facName)) return;
      var have = mt.logged[gk] || {}, since = mt.since || '';
      var dates = [];
      for (var i = 0; i < (days || 60); i++) {
        var d = add(n.ymd, -i);
        if (since && d < since) break;
        if (!meetsOn(g.rule, d)) continue;
        if (i === 0 && n.min < endMin(g)) continue;
        if (!have[d]) dates.push(d);
      }
      if (dates.length) out.push({ gk: gk, name: g.name || gk, dates: dates });
    });
    return out.sort(function (a, b) { return a.name.localeCompare(b.name); });
  };

  /* ---------- Contractor HQ (formerly Service Orders): weeks of hours not submitted (Fridays end a week) ---------- */
  function weMDY(ymd) { var d = U(ymd); return String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCFullYear()).slice(2); }
  function mdyToYmd(s) { var m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/); if (!m) return String(s || '').slice(0, 10); var y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + String(m[1]).padStart(2, '0') + '-' + String(m[2]).padStart(2, '0'); }
  D.hoursOwed = function (file, now) {
    if (!file || !file.weeks) return null;
    var n = et(now || new Date());
    var sent = {}, back = {}, shut = {}, first = null;
    file.weeks.forEach(function (w) {
      var y = mdyToYmd(w.weekEnding); if (!first || y < first) first = y;
      if (w.state === 'returned') back[y] = 1; else sent[y] = 1;
      if (w.state === 'invoiced' || w.state === 'paid') shut[y.slice(0, 7)] = 1;
    });
    if (!first) return [];
    var lastFri = n.ymd; while (U(lastFri).getUTCDay() !== 5) lastFri = add(lastFri, -1);
    if (lastFri === n.ymd) lastFri = add(lastFri, -7);           /* this week is not owed until it ends */
    var out = [];
    for (var d = lastFri; d >= first && diff(d, n.ymd) <= 63; d = add(d, -7)) {
      if (sent[d] || shut[d.slice(0, 7)]) continue;
      out.push({ ending: d, label: weMDY(d), back: !!back[d] });
    }
    return out;
  };

  /* ---------- one person's digest ---------- */
  D.forPerson = function (input, person, extra) {
    var cfg = D.settings(input.settings), on = cfg.sections, P = proc(input.process), gov = P.gov || 'GC';
    var now = input.now || new Date(), n = et(now), today = n.ymd, dow = n.dow;
    var friday = dow === 5 && on.wkOn, monday = dow === 1;
    var T = Object.keys(input.tickets || {}).map(function (k) { return input.tickets[k]; }).filter(function (t) { return t && !t.practice; });
    var mine = T.filter(function (t) { return (t.state === 'active' || t.state === 'hold') && !t.split && same(t.facilitator, person.name); });
    var act = mine.filter(function (t) { return t.state === 'active'; });
    var S = [], count = { todo: 0, late: 0 };
    var link = function (t) { return APP + '#wr=' + encodeURIComponent(t.id); };
    var row = function (t, sub, badge, tone) { return { lead: t.wr, main: t.name, sub: sub, badge: badge, tone: tone, href: link(t) }; };

    if (on.yourMove) {
      /* the MMS passes moveFor (its own My Queue rule); without it (the GitHub sender) the same rule, ported here */
      var mf = input.moveFor || D.moveFor(input);
      var ymPool = T.filter(function (t) { return (t.state === 'active' || t.state === 'hold') && !t.split; });
      var ym = ymPool.map(function (t) { return [t, mf(t, person)]; }).filter(function (x) { return x[1]; })
        .sort(function (a, b) { return (pastTarget(b[0], today) - pastTarget(a[0], today)) || ((stageAge(b[0], today) || 0) - (stageAge(a[0], today) || 0)); });
      count.todo = ym.length;
      if (ym.length) S.push({ key: 'yourMove', title: 'Your Move', note: ym.length + ' waiting on you', tone: 'warn',
        rows: ym.map(function (x) { var a = stageAge(x[0], today); return row(x[0], stageName(P, x[0].stage) + ': ' + x[1], a != null ? ageTxt(a) + ' at this stage' : '', pastTarget(x[0], today) ? 'bad' : (a != null && a > cfg.staleDays ? 'warn' : '')); }) });
    }
    /* the Website Admin: Resource Library entries to make for files posted for comment (instead of an email each, Nov 20) */
    var webP = ((input.people && input.people.roles && input.people.roles.website) || []).some(function (p) { return p && same(p.name, person.name); });
    if (webP) {
      /* CN-109 (Nov 29, 2026): postings ready to review and press, ones made by hand, and what the systems account posted this week */
      var ymL = (ym || []).map(function (x) { return x[0]; }); var rdy = T.filter(function (t) { var m = rlMoveD(t); return m && m.role === 'website' && ymL.indexOf(t) < 0; });   /* not again if Your Move lists it */
      count.todo += rdy.length;
      if (rdy.length) S.unshift({ key: 'rlEntry', title: 'Resource Library: Ready for You', tone: 'warn', note: 'Open each one, check the posting and press Publish. The systems account makes the entry and the link comes back on its own.',
        rows: rdy.map(function (t) { return row(t, rlMoveD(t).text, t.stage === 'release' ? 'Publish and Release' : 'Comment Period', 'warn'); }) });
      var wk = new Date(Date.parse(today + 'T12:00:00Z') - 7 * 864e5).toISOString().slice(0, 10);
      var posted = []; T.forEach(function (t) { var R = t.rl || {}; ['comment', 'final'].forEach(function (k) { var r = R[k]; if (r && r.status === 'posted' && String(r.postedAt || '').slice(0, 10) >= wk) posted.push([t, k, r]); }); });
      if (posted.length) S.push({ key: 'rlPosted', title: 'Posted to the Resource Library This Week', tone: 'good', note: 'Made by the systems account after you pressed Publish.',
        rows: posted.map(function (x) { return row(x[0], x[1] === 'final' ? 'Final files posted (same link)' : 'Posted for comment', f(String(x[2].postedAt || '').slice(0, 10)), 'good'); }) });
    }
    var late = act.filter(function (t) { return pastTarget(t, today); });
    count.late = late.length;
    if (on.overdue && late.length) S.push({ key: 'overdue', title: 'Past Target', tone: 'bad', note: 'Past the Target to Submit to IM date. Submit it, or open it and choose Change Target Date.',
      rows: late.map(function (t) { return row(t, stageName(P, t.stage), 'Was due ' + f(t.dates.targetIM), 'bad'); }) });
    if (on.targetUpdate) {
      /* work already listed under Past Target is not listed again here */
      var tu = act.filter(function (t) { var d = (t.dates || {}).targetIM; return ['approved', 'work', 'aireview'].indexOf(t.stage) >= 0 && !t.split && !t.rides && !(on.overdue && late.indexOf(t) >= 0) && (!d || diff(today, d) <= cfg.targetSoonDays); })
        .sort(function (a, b) { return String((a.dates || {}).targetIM || '0').localeCompare(String((b.dates || {}).targetIM || '0')); });
      if (tu.length) S.push({ key: 'targetUpdate', title: 'Check Your Target to Submit to IM', tone: 'warn',
        note: 'If a date below is no longer right, open the work request and choose Change Target Date.',
        rows: tu.map(function (t) { var d = (t.dates || {}).targetIM; var k = d ? diff(today, d) : null;
          return row(t, !d ? 'No target date set yet' : (k < 0 ? 'Target passed ' + ageTxt(-k) + ' ago. Set a new date.' : (k === 0 ? 'Target is today' : 'Target in ' + ageTxt(k))), d ? f(d) : 'No date', !d || k < 0 ? 'bad' : 'warn'); }) });
    }
    if (on.stalled) {
      var st = act.filter(function (t) { var a = stageAge(t, today); return t.stage !== 'work' && t.stage !== 'comment' && a != null && a > cfg.staleDays; });
      if (st.length) S.push({ key: 'stalled', title: 'Sitting Too Long', tone: 'warn', rows: st.map(function (t) { return row(t, stageName(P, t.stage), ageTxt(stageAge(t, today)), 'warn'); }) });
    }
    /* comment periods */
    var cpPool = (on.cpAll ? T : mine).filter(function (t) { return t.stage === 'comment' && t.state === 'active' && t.sub !== 'setup' && t.dates && t.dates.commentEnd; });
    var cpName = function (t) { var x = t.productPageName || ''; return (!x || /^https?:|www\./i.test(x)) ? t.name : x; };
    var cpRow = function (t, badge, tone) { var r = row(t, (same(t.facilitator, person.name) ? '' : (t.facilitator || '') + ' · ') + 'Open ' + f(t.dates.commentStart) + ' to ' + f(t.dates.commentEnd), badge, tone); r.main = cpName(t); return r; };
    var cps = [];
    if (on.cpToday) cpPool.filter(function (t) { return t.dates.commentEnd === today; }).forEach(function (t) { cps.push(cpRow(t, 'Ends today', 'bad')); });
    if (on.cpTomorrow) cpPool.filter(function (t) { return t.dates.commentEnd === add(today, 1); }).forEach(function (t) { cps.push(cpRow(t, 'Ends tomorrow', 'warn')); });
    if (on.cpWeek) cpPool.filter(function (t) { var k = diff(today, t.dates.commentEnd); return k >= 2 && k <= 7; }).forEach(function (t) { cps.push(cpRow(t, 'Ends ' + fl(t.dates.commentEnd).split(',')[0], 'info')); });
    if (on.cpOpening) (on.cpAll ? T : mine).filter(function (t) { var s = (t.dates || {}).commentStart; var k = s ? diff(today, s) : null; return t.state === 'active' && k != null && k >= 0 && k <= 7; })
      .forEach(function (t) { cps.push(cpRow(t, 'Opens ' + f(t.dates.commentStart), 'good')); });
    if (cps.length) S.push({ key: 'cp', title: 'Comment Periods', tone: 'info', rows: cps });
    /* comments in from the form */
    if (on.comments && input.comments) {
      var since = add(today, monday ? -3 : -1);
      var mineIds = {}; mine.concat(T.filter(function (t) { return same(t.facilitator, person.name); })).forEach(function (t) { mineIds[t.id] = t; mineIds[t.wr] = t; });
      var cm = input.comments.filter(function (c) { if (String(c.source || '').toLowerCase() === 'test') return false; var t = mineIds[c.ticket] || mineIds[c.wr]; return t && String(c.submittedAt || '').slice(0, 10) >= since; });
      if (cm.length) S.push({ key: 'comments', title: 'New Comments', tone: 'info', note: cm.length + ' new since ' + (monday ? 'Friday' : 'yesterday'),
        rows: cm.map(function (c) { var t = mineIds[c.ticket] || mineIds[c.wr]; return { lead: t.wr, main: (c.name || 'Someone') + (c.company ? ', ' + c.company : ''), sub: String(c.comment || '').slice(0, 160) + (String(c.comment || '').length > 160 ? '…' : ''), badge: f(String(c.submittedAt).slice(0, 10)), href: link(t) }; }) });
    }
    /* attendance */
    if (on.attendance) {
      var owed = D.attendanceOwed(input.mt, person.name, now, cfg.attendanceDays);
      if (owed && owed.length) S.push({ key: 'attendance', title: 'Attendance Still to Log', tone: 'warn', note: 'In Meeting Trackers', button: { href: MT_URL, label: 'Open Meeting Trackers' },
        rows: owed.map(function (g) { return { lead: g.dates.length + ' meeting' + (g.dates.length === 1 ? '' : 's'), main: g.name, sub: g.dates.slice(0, 6).map(f).join(', ') + (g.dates.length > 6 ? ' and ' + (g.dates.length - 6) + ' more' : ''), badge: '', href: MT_URL }; }) });
    }
    if (on.asks) {
      var ak = mine.filter(function (t) { return t.request && same(t.request.by, person.name); });
      if (ak.length) S.push({ key: 'asks', title: 'Your Requests Waiting on MISMO Staff', tone: 'info', rows: ak.map(function (t) { return row(t, 'Asked to ' + t.request.kind + (t.request.why ? ': ' + t.request.why : ''), f(String(t.request.at || '').slice(0, 10))); }) });
    }
    if (on.arch && input.arch) {
      var ar = Object.keys(input.arch).map(function (k) { return input.arch[k]; }).filter(function (a) { return same(a.requestedBy, person.name) && ['Done', 'Declined'].indexOf(a.status) < 0; });
      if (ar.length) S.push({ key: 'arch', title: 'Architecture Help', tone: 'info', rows: ar.map(function (a) { return { lead: a.id, main: a.title, sub: (a.wr ? a.wr + ' · ' : '') + (a.needBy ? 'Target ' + f(a.needBy) : ''), badge: a.status, href: APP + '#arch' }; }) });
    }
    if (on.media && input.media) {
      var md = Object.keys(input.media).map(function (k) { return input.media[k]; }).filter(function (m) { var t = (input.tickets || {})[m.ticket]; return m.status !== 'Done' && m.status !== 'Canceled' && t && same(t.facilitator, person.name); });
      if (md.length) S.push({ key: 'media', title: 'MISMO Media Requests', tone: 'info', rows: md.map(function (m) { return { lead: m.wr, main: m.kind, sub: m.name, badge: m.status, href: APP + '#media' }; }) });
    }
    var hist = function (from) { var out = []; mine.concat(T.filter(function (t) { return t.state === 'published' && same(t.facilitator, person.name); })).forEach(function (t) { (t.history || []).forEach(function (h) { var d = String(h.at || '').slice(0, 10); if (d >= from && d <= today && !same(h.by, person.name) && !/^Brought over/.test(h.text || '')) out.push([t, h]); }); }); return out.sort(function (a, b) { return String(b[1].at).localeCompare(String(a[1].at)); }); };
    if (on.movedToday && !friday) {
      var mv = hist(today);
      if (mv.length) S.push({ key: 'moved', title: 'What Moved Today', tone: 'good', rows: mv.slice(0, 12).map(function (x) { return row(x[0], x[1].text + (x[1].by ? ' (' + x[1].by + ')' : ''), ''); }) });
    }
    /* Friday wrap-up */
    if (friday) {
      var wkStart = add(today, -4);
      if (on.wkMoved) { var wm = hist(wkStart); if (wm.length) S.push({ key: 'wkMoved', title: 'What Moved This Week', tone: 'good', note: wm.length + ' change' + (wm.length === 1 ? '' : 's') + ' to your work', rows: wm.slice(0, 15).map(function (x) { return row(x[0], x[1].text, f(String(x[1].at).slice(0, 10))); }) }); }
      if (on.wkPublished) { var pb = T.filter(function (t) { var d = (t.dates || {}).published; return t.state === 'published' && d && d >= wkStart && d <= today; }); if (pb.length) S.push({ key: 'wkPublished', title: 'Published This Week', tone: 'good', note: 'Across MISMO', rows: pb.map(function (t) { return row(t, t.workgroup || '', f(t.dates.published), 'good'); }) }); }
      if (on.wkComment) { var wc = []; mine.concat(T.filter(function (t) { return same(t.facilitator, person.name); })).forEach(function (t) { var d = t.dates || {}; if (d.commentStart >= wkStart && d.commentStart <= today) wc.push(cpRow(t, 'Opened ' + f(d.commentStart), 'good')); if (d.commentEnd >= wkStart && d.commentEnd < today) wc.push(cpRow(t, 'Closed ' + f(d.commentEnd), '')); }); if (wc.length) S.push({ key: 'wkComment', title: 'Comment Periods This Week', tone: 'info', rows: wc }); }
      if (on.wkNext) { var nx = []; act.forEach(function (t) { var d = t.dates || {}; [['targetIM', 'Target to Submit to IM'], ['commentStart', 'Comment opens'], ['commentEnd', 'Comment ends']].forEach(function (k) { var v = d[k[0]]; var x = v ? diff(today, v) : null; if (x != null && x >= 1 && x <= 7) nx.push([v, row(t, k[1], fl(v).slice(0,3) + ', ' + f(v), 'info')]); }); }); nx.sort(function (a, b) { return a[0].localeCompare(b[0]); }); if (nx.length) S.push({ key: 'wkNext', title: 'Coming Up Next Week', tone: 'info', rows: nx.map(function (x) { return x[1]; }) }); }
      if (on.wkOverdue && late.length && !on.overdue) S.push({ key: 'wkOverdue', title: 'Still Past Target', tone: 'bad', rows: late.map(function (t) { return row(t, stageName(P, t.stage), 'Was due ' + f(t.dates.targetIM), 'bad'); }) });
    }
    /* Monday hours */
    if (monday && on.hours && input.hours) {
      var hw = D.hoursOwed(input.hours[person.name], now);
      if (hw && hw.length) S.push({ key: 'hours', title: 'Hours Still to Log', tone: 'bad', note: 'In Contractor HQ', button: { href: HOURS_URL, label: 'Log My Hours' },
        rows: hw.map(function (w) { return { lead: 'Week ending', main: fl(w.ending), sub: w.back ? 'Sent back to you to correct' : 'Not submitted yet', badge: w.back ? 'Sent back' : 'Not submitted', tone: w.back ? 'warn' : 'bad', href: HOURS_URL }; }) });
    }
    /* staff who get the digest instead of emails also get a summary of each facilitator's digest (Nov 20) */
    var team = (extra || []).filter(function (x) { return x && x.rows && x.rows.length; });
    team.forEach(function (x) { S.push(x); });
    var first = String(person.name || '').split(' ')[0];
    var kind = friday ? 'weekly' : (monday ? 'monday' : 'daily');
    var subject = friday ? 'Your MMS Week in Review, ' + f(add(today, -4)) + ' to ' + f(today)
      : 'Your MMS Day' + (count.todo ? ': ' + count.todo + ' to do' : '') + (count.late ? ', ' + count.late + ' past target' : '') + ' (' + f(today) + ')';
    var intro = friday ? 'Here’s how the week went for your work, and what’s coming next week.'
      : (S.length ? (count.todo ? 'You have <b>' + count.todo + '</b> work request' + (count.todo === 1 ? '' : 's') + ' waiting on you' + (count.late ? ', and <b>' + count.late + '</b> ' + (count.late === 1 ? 'is' : 'are') + ' past target' : '') + '.' : 'Nothing is waiting on you right now. Here’s what’s happening with your work.') : 'Nothing needs you today. Nice work.');
    var html = D.html({ first: first, title: friday ? 'Your Week in Review' : (monday ? 'Your Monday Start' : 'Your Day in the MMS'), dateLine: fl(today), intro: intro, sections: S });
    /* a daily (or Monday) digest goes out only when there is something for them to do; the Friday wrap-up always goes */
    var ACT = { yourMove: 1, overdue: 1, targetUpdate: 1, attendance: 1, comments: 1, hours: 1 };
    var acts = S.filter(function (x) { return ACT[x.key]; }).length;
    var empty = friday ? !S.length : (cfg.actionOnly === false ? !S.length : (!acts && !team.length));
    return { name: person.name, email: person.email || '', kind: kind, subject: subject, html: html, text: D.text(first, intro, S), sections: S.length, actions: acts, counts: count, empty: empty, secs: S };
  };

  D.build = function (input) {
    var cfg = D.settings(input.settings), P = input.people || {}, R = P.roles || {};
    /* facilitators, plus anyone Settings › Daily Digest gives the digest instead of individual emails (Nov 20) */
    var pool = (P.facilitators || []).concat(R.staff || []); Object.keys(R).forEach(function (k) { if (k !== 'staff') pool = pool.concat(R[k] || []); });
    var listed = function (L, p) { return (L || []).some(function (n) { return same(n, p.name); }); };
    var seen = {}, people = pool.filter(function (p) {
      if (!p || !p.name) return false; var k = String(p.name).toLowerCase(); if (seen[k]) return false;
      var fac = (P.facilitators || []).indexOf(p) >= 0; if (!fac && !listed(cfg.digestOnly, p)) return false; seen[k] = 1; return true; });
    /* access only: no MMS emails at all, not even a copy */
    var noEm = pool.filter(function (p) { return p && listed(cfg.noMail, p); }).map(function (p) { return String(p.email || '').toLowerCase(); });
    var go = people.filter(function (p) { return !cfg.skip[p.name] && !listed(cfg.noMail, p); });
    var isFac = function (p) { return (P.facilitators || []).some(function (x) { return x && same(x.name, p.name); }); };
    var cc = (cfg.cc || []).filter(function (e) { return e && noEm.indexOf(String(e).toLowerCase()) < 0; });
    var facOut = (P.facilitators || []).filter(function (p) { return p && p.name; }).map(function (p) { return D.forPerson(input, p); });
    var team = D.teamSummary(input, facOut);
    return go.map(function (p) {
      var m = isFac(p) ? facOut.filter(function (x) { return same(x.name, p.name); })[0] || D.forPerson(input, p) : D.forPerson(input, p, team);
      m = Object.assign({}, m); m.to = p.email ? [p.email] : []; m.cc = cc.slice(); return m;
    });
  };
  /* one section per digest: each facilitator's to-do count, what's past target or sitting too long, and their top items */
  D.teamSummary = function (input, facOut) {
    var n = et(input.now || new Date()), friday = n.dow === 5 && D.settings(input.settings).sections.wkOn;
    var pick = function (secs, k) { var x = (secs || []).filter(function (s) { return s.key === k; })[0]; return x ? x.rows || [] : []; };
    var rows = [];
    (facOut || []).forEach(function (m) {
      var ym = pick(m.secs, 'yourMove'), late = pick(m.secs, 'overdue'), stale = pick(m.secs, 'stalled'), moved = pick(m.secs, friday ? 'wkMoved' : 'moved');
      var bits = [ym.length + ' to do'];
      if (late.length) bits.push(late.length + ' past target');
      if (stale.length) bits.push(stale.length + ' sitting too long');
      if (moved.length) bits.push(moved.length + (friday ? ' moved this week' : ' moved today'));
      rows.push({ kind: 'person', lead: '', main: m.name, sub: bits.join(' · '), badge: late.length ? 'Past Target' : '', tone: late.length ? 'bad' : '', href: APP + '#board' });
      ym.slice(0, 3).forEach(function (r) { rows.push({ indent: true, lead: r.lead, main: r.main, sub: r.sub, badge: r.badge, tone: r.tone, href: r.href }); });
      if (ym.length > 3) rows.push({ kind: 'more', indent: true, lead: '', main: '+ ' + (ym.length - 3) + ' more for ' + String(m.name).split(' ')[0], href: APP + '#board' });
    });
    return rows.length ? [{ key: 'team', title: friday ? 'The Facilitators’ Week' : 'The Facilitators’ Digests', tone: 'info', noCount: true, max: 80, note: 'What each facilitator’s digest says today, in one place.', rows: rows }] : [];
  };
  D.isSendDay = function (settings, now) { var cfg = D.settings(settings), n = et(now || new Date()); return (cfg.days || []).indexOf(n.dow) >= 0; };

  /* ---------- the email itself: email-safe tables, MISMO navy and sky ---------- */
  var TONE = { bad: ['#b3372c', '#fbe9e7'], warn: ['#8a5d0f', '#fbf1dc'], info: ['#1f5f93', '#e4f2fb'], good: ['#0f7b5c', '#e3f4ed'], '': ['#456179', '#eef3f7'] };
  /* a squared, solid button that looks the same in Outlook: the colour and padding sit on the cell, the link fills it */
  function btn(href, label, big) {
    var bg = big ? '#0d314c' : '#ffffff', fg = big ? '#ffffff' : '#0d314c', bd = big ? '#0d314c' : '#9fc9e6';
    return '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="' + bg + '" style="background:' + bg + ';border:1px solid ' + bd + ';border-radius:4px;mso-padding-alt:' + (big ? '10px 20px' : '6px 12px') + '">' +
      '<a href="' + esc(href) + '" target="_blank" style="display:inline-block;padding:' + (big ? '10px 20px' : '6px 12px') + ';font-family:\'IBM Plex Sans\',Arial,sans-serif;font-size:' + (big ? '14px' : '13px') + ';line-height:18px;font-weight:600;color:' + fg + ';text-decoration:none;border-radius:4px">' + esc(label) + '&nbsp;&nbsp;&rsaquo;</a></td></tr></table>';
  }
  /* The email: what needs them first, then what is good to know. Short rows, a few per section,
     and a link to the rest in the MMS, so it reads in under a minute. */
  var ACT_KEYS = { rlEntry: 1, yourMove: 1, overdue: 1, targetUpdate: 1, attendance: 1, comments: 1, hours: 1, wkOverdue: 1 };
  D.html = function (o) {
    var F = "font-family:'IBM Plex Sans',Arial,Helvetica,sans-serif;";
    var all = o.sections || [], act = all.filter(function (s) { return ACT_KEYS[s.key]; }), info = all.filter(function (s) { return !ACT_KEYS[s.key]; });
    /* one tidy row: the item on the left (number, name, then the detail on its own line), the tag in its own
       column on the right, so nothing runs together even where an email program drops floats */
    var tag = function (r) { var rc = TONE[r.tone || ''] || TONE['']; return '<span style="' + F + 'display:inline-block;font-size:11px;line-height:16px;font-weight:700;color:' + rc[0] + ';background:' + rc[1] + ';border-radius:3px;padding:2px 7px;white-space:nowrap">' + esc(r.badge) + '</span>'; };
    var line = function (r, first) {
      var top = first ? '' : 'border-top:1px solid #e9f0f6;';
      if (r.kind === 'more') return '<tr><td colspan="2" style="' + F + 'padding:4px 0 8px 14px;font-size:12.5px"><a href="' + esc(r.href || APP) + '" target="_blank" style="color:#2477b8;font-weight:600;text-decoration:none">' + esc(r.main) + ' ›</a></td></tr>';
      if (r.kind === 'person') return '<tr><td colspan="2" bgcolor="#f3f7fb" style="' + F + 'background:#f3f7fb;' + (first ? '' : 'border-top:8px solid #ffffff;') + 'padding:7px 10px;font-size:13.5px;line-height:1.5;color:#0d314c">' +
        '<a href="' + esc(r.href || APP) + '" target="_blank" style="font-weight:700;color:#0d314c;text-decoration:none">' + esc(r.main) + '</a>' +
        (r.sub ? '<span style="font-size:12.5px;color:#5a7489">&nbsp;&nbsp;' + esc(r.sub) + '</span>' : '') + (r.badge ? '&nbsp;&nbsp; ' + tag(r) : '') + '</td></tr>';
      return '<tr><td valign="top" style="' + F + top + 'padding:8px 0 8px ' + (r.indent ? '14px' : '0') + ';font-size:13px;line-height:1.45;color:#0d314c">' +
        (r.lead ? '<span style="font-size:11.5px;font-weight:700;color:#5a7489;white-space:nowrap">' + esc(r.lead) + '</span>&nbsp;&nbsp;' : '') +
        '<a href="' + esc(r.href || APP) + '" target="_blank" style="font-weight:600;color:#0d314c;text-decoration:none">' + esc(r.main) + '</a>' +
        (r.sub ? '<div style="font-size:12.5px;line-height:1.45;color:#5a7489;padding-top:2px">' + esc(r.sub) + '</div>' : '') + '</td>' +
        '<td valign="top" align="right" style="' + top + 'padding:8px 0 8px 12px;white-space:nowrap">' + (r.badge ? tag(r) : '') + '</td></tr>';
    };
    var block = function (s, max) {
      var c = TONE[s.tone || ''] || TONE[''], rows = s.rows || [], shown = rows.slice(0, s.max || max), more = rows.length - shown.length;
      return '<tr><td style="padding:0 28px 14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #d5e2ed;border-left:4px solid ' + c[0] + ';border-radius:6px;border-collapse:separate">' +
        '<tr><td style="' + F + 'padding:11px 16px ' + (s.note ? '2px' : '6px') + '"><span style="font-size:14.5px;font-weight:700;color:#0d314c">' + esc(s.title) + '</span>' +
        (rows.length && !s.noCount ? '&nbsp;&nbsp;<span style="' + F + 'display:inline-block;font-size:11.5px;line-height:16px;font-weight:700;color:' + c[0] + ';background:' + c[1] + ';border-radius:3px;padding:1px 7px">' + rows.length + '</span>' : '') + '</td></tr>' +
        (s.note ? '<tr><td style="' + F + 'padding:0 16px 6px;font-size:12px;line-height:1.4;color:#7794aa">' + esc(s.note) + '</td></tr>' : '') +
        '<tr><td style="padding:0 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">' +
        shown.map(function (r, i) { return line(r, i === 0 || (r.kind !== 'person' && shown[i - 1] && shown[i - 1].kind === 'person')); }).join('') + '</table></td></tr>' +
        (more > 0 ? '<tr><td style="' + F + 'padding:2px 16px 4px;font-size:12.5px"><a href="' + esc(s.button && s.button.href || APP + '#mine') + '" target="_blank" style="color:#2477b8;font-weight:600;text-decoration:none">+ ' + more + ' more in the MMS ›</a></td></tr>' : '') +
        (s.button ? '<tr><td style="padding:8px 16px 4px">' + btn(s.button.href, s.button.label) + '</td></tr>' : '') +
        '<tr><td style="height:8px;line-height:8px;font-size:0">&nbsp;</td></tr></table></td></tr>';
    };
    var head = function (t, sub) { return '<tr><td style="' + F + 'padding:10px 28px 6px"><span style="font-size:11.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#0d314c">' + t + '</span>' + (sub ? '<span style="font-size:12px;color:#7794aa">&nbsp;&nbsp;' + sub + '</span>' : '') + '</td></tr>'; };
    var sec = (act.length ? head('Needs You', 'do these first') + act.map(function (s) { return block(s, 5); }).join('') : '') +
              (info.length ? head('Good to Know', 'no action needed') + info.map(function (s) { return block(s, 3); }).join('') : '');
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>' + esc(o.title) + '</title></head>' +
      '<body style="margin:0;padding:0;background:#f1f6fa">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f1f6fa" style="background:#f1f6fa"><tr><td align="center" style="padding:20px 10px">' +
      '<table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:640px;background:#ffffff;border-radius:10px;border-collapse:separate;overflow:hidden;box-shadow:0 2px 10px rgba(13,49,76,.08)">' +
      '<tr><td bgcolor="#0d314c" style="background:#0d314c;padding:14px 28px;border-bottom:4px solid #74bfeb">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td><img src="' + LOGO + '" alt="MISMO" width="110" style="display:block;border:0;background:#ffffff;border-radius:6px;padding:5px 9px"></td>' +
      '<td align="right" style="' + F + 'font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#74bfeb">' + esc(o.dateLine) + '</td></tr></table></td></tr>' +
      '<tr><td style="' + F + 'padding:18px 28px 4px"><div style="font-size:21px;font-weight:700;color:#0d314c;margin:0 0 6px">' + esc(o.title) + '</div>' +
      '<div style="font-size:14.5px;color:#456179;line-height:1.5">Hi ' + esc(o.first || 'there') + '. ' + o.intro + '</div></td></tr>' +
      '<tr><td style="padding:14px 28px 6px">' + btn(o.button ? o.button.href : APP + '#mine', o.button ? o.button.label : 'Open My Queue', true) + '</td></tr>' +
      '<tr><td style="height:8px;line-height:8px;font-size:0">&nbsp;</td></tr>' + sec +
      '<tr><td style="' + F + 'padding:8px 28px 18px;font-size:11.5px;color:#7794aa;line-height:1.5;border-top:1px solid #e5eef5">' + (o.footer || 'From the MMS. A daily email comes only on days something needs you; the weekly wrap-up comes on Fridays.') + ' Questions: <a href="mailto:workrequests@mismo.org" style="color:#2477b8">workrequests@mismo.org</a>.</td></tr>' +
      '</table></td></tr></table></body></html>';
  };
  D.text = function (first, intro, S) {
    var t = 'Hi ' + first + ',\n\n' + intro.replace(/<[^>]+>/g, '') + '\n\nOpen My Queue: ' + APP + '#mine\n';
    S.forEach(function (s) { t += '\n' + s.title.toUpperCase() + '\n'; (s.rows || []).forEach(function (r) { t += (r.indent ? '    - ' : '- ') + (r.lead ? r.lead + ' ' : '') + r.main + (r.sub ? ': ' + r.sub : '') + (r.badge ? ' (' + r.badge + ')' : '') + '\n'; }); });
    return t;
  };
  D.et = et;
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.MMSDigest = D;
})(typeof window !== 'undefined' ? window : globalThis);
