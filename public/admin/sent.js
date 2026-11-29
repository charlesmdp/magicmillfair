// The tab "Sent e-mails" of the back office (see index.html: <section data-tab="sent">): every message the fair
// sent this month and the twelve before it — and those it did not send: switched off, held back, refused —, the
// newest first, fifty to a page, by the clock of this computer. The owner's alone: it asks everything of
// /api/mails/sent (server/mails.js) with the key, and the server refuses anybody else. It changes nothing, and — like
// the rest of the page — never reads as HTML what somebody wrote: a subject, a name are set as text.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const STATES = [['sent', 'Handed to the mailer'], ['off', 'Not sent: switched off'], ['held', 'Not sent: held back'], ['failed', 'Refused by the mail service']];
  const state = { kind: '', state: '', q: '', page: 1 };
  let T = null, wired = false, asked = 0, typing = 0;

  const many = (n, one, more = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`;
  // (when it left, by this computer's clock: the day, the hour — the year only when it is not this one)
  const at = (ms) => new Date(ms).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(new Date(ms).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }), hour: '2-digit', minute: '2-digit' });
  const full = (ms) => new Date(ms).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'long' });
  const zone = () => { const m = -new Date().getTimezoneOffset(), a = Math.abs(m); return `UTC${m < 0 ? '−' : '+'}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`; };
  const month = (ms) => new Date(ms).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const query = () => new URLSearchParams({ page: String(state.page), ...(state.kind && { kind: state.kind }), ...(state.state && { state: state.state }), ...(state.q && { q: state.q }) }).toString();
  /** How many lines of the year are of this kind and in this state ('' for any), from the counts the server gives. */
  const count = (d, kind, st) => Object.entries(d.counts || {}).reduce((sum, [k, n]) => { const [kk, ss] = k.split('|'); return sum + ((!kind || kk === kind) && (!st || ss === st) ? n : 0); }, 0);

  async function load() {
    const n = ++asked, res = await T.api(`/api/mails/sent?${query()}`);
    if (n !== asked) return; // (an answer that comes after a later question)
    if (!res.ok) { T.empty($('sent'), res.body?.error || 'The list could not be read. Try again in a moment.'); return; }
    draw(res.body);
  }

  function draw(d) {
    state.page = d.page;
    // the kinds there were this year — how many of each, in the state chosen — and the one shown
    const kinds = $('sent-kinds');
    kinds.textContent = '';
    for (const s of [{ id: '', name: 'Every kind' }, ...d.sorts]) {
      const n = count(d, s.id, state.state);
      if (s.id && !n && s.id !== state.kind) continue;
      const b = T.el('button', s.id === state.kind ? 'on' : '');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(s.id === state.kind));
      b.append(T.el('b', '', n.toLocaleString('en-US')), T.el('span', '', s.name));
      b.onclick = () => { state.kind = s.id; state.page = 1; load(); };
      kinds.append(b);
    }
    // what became of them, for the kind chosen
    const pick = $('sent-state');
    pick.textContent = '';
    for (const [id, label] of [['', 'Whatever became of them'], ...STATES]) {
      const o = T.el('option', '', `${label} (${count(d, state.kind, id).toLocaleString('en-US')})`);
      o.value = id; o.selected = id === state.state;
      pick.append(o);
    }
    $('sent-note').textContent = `The list keeps this month and the twelve before it (since 1 ${month(d.since)}). It holds ${d.total ? many(d.total, 'message') : 'no message yet'}. The times are this computer's (${zone()}). “Handed to the mailer” means the mail service took it, not that it was read.`;

    const box = $('sent');
    if (!d.mails.length) T.empty(box, d.total ? 'No message matches.' : 'No message has left since this list is kept.');
    else {
      const table = T.el('table', 'stable'), head = T.el('tr'), body = T.el('tbody'), thead = T.el('thead');
      const COLS = ['When', 'Message', 'Subject', 'To', 'What became of it'];
      for (const c of COLS) head.append(T.el('th', '', c));
      thead.append(head); table.append(thead, body);
      for (const m of d.mails) {
        const row = T.el('tr', `is-${m.state}`), cell = (i, cls, text) => { const td = T.el('td', cls, text); td.dataset.label = COLS[i]; row.append(td); return td; };
        cell(0, 'when', at(m.at)).title = full(m.at);
        const what = cell(1, 'what', m.name);
        if (m.form) what.append(T.el('span', 'tag quiet', m.form));
        if (m.test) what.append(T.el('span', 'tag', 'a test'));
        cell(2, m.subject ? 'subject' : 'subject none', m.subject || 'not kept (it left before this list was)');
        const w = m.whom || {};
        cell(3, 'whom', w.you ? 'you' : w.account ? `${w.account}${w.paid ? ' — at the address given at the payment' : ''}` : w.guest ? 'a buyer without an account' : '—');
        const how = m.state === 'sent' ? 'Handed to the mailer' : m.state === 'off' ? 'Not sent: this kind was switched off' : m.state === 'held' ? `Not sent: that address had had ${d.mailbox || 3} welcomes, links or codes that day` : `Refused by the mail service: ${m.error || 'no reason given'}`;
        cell(4, `state ${m.state}`, how);
        body.append(row);
      }
      box.textContent = '';
      box.append(table);
    }
    // the pages
    const pages = $('sent-pages'), first = (d.page - 1) * d.size + 1, last = first + d.mails.length - 1;
    pages.textContent = '';
    if (d.pages > 1) {
      const newer = T.button('Newer', 'ghost small', () => { state.page = d.page - 1; return load(); }), older = T.button('Older', 'ghost small', () => { state.page = d.page + 1; return load(); });
      newer.disabled = d.page <= 1; older.disabled = d.page >= d.pages;
      pages.append(newer, older);
    }
    pages.append(T.el('span', 'hint', d.matched ? (d.pages > 1 ? `Messages ${first.toLocaleString('en-US')} to ${last.toLocaleString('en-US')} of ${d.matched.toLocaleString('en-US')} — page ${d.page} of ${d.pages}.` : `${many(d.matched, 'message')}.`) : ''));
  }

  function wire() {
    wired = true;
    $('sent-state').onchange = () => { state.state = $('sent-state').value; state.page = 1; load(); };
    $('sent-find').oninput = () => { clearTimeout(typing); typing = setTimeout(() => { state.q = $('sent-find').value.trim(); state.page = 1; load(); }, 220); };
    $('sent-fresh').onclick = () => load();
  }

  (window.officeTabs ||= []).push({ id: 'sent', name: 'Sent e-mails', show(tools) { T = tools; if (!wired) wire(); return load(); } });
})();
