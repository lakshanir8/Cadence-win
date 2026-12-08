// Real-store test, runs inside the page when the exe is started with --e2e FILE and cadence.exe sits next to it.
// It drives the live screen and then reloads; what survives the reload came from the SQLite store, not the page.
(() => {
  const SS = sessionStorage, K = 'cadenceE2E';
  const st = JSON.parse(SS.getItem(K) || '{"phase":"act","r":{},"errs":[]}');
  const save = () => SS.setItem(K, JSON.stringify(st));
  window.addEventListener('error', (e) => { st.errs.push(String(e.message)); save(); });
  window.addEventListener('unhandledrejection', (e) => { st.errs.push('rejection ' + e.reason); save(); });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const txt = () => document.body.innerText;
  const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await sleep(150); } return false; };
  const setVal = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const rowBtn = (needle, sel) => { const els = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.includes(needle)); for (const e of els) { let n = e; for (let i = 0; i < 6 && n; i++, n = n.parentElement) { const b = n.querySelector(sel); if (b) return b; } } return null; };
  const enter = (el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  const done = () => {
    const fails = Object.entries(st.r).filter(([, v]) => v !== true).map(([k, v]) => k + '=' + JSON.stringify(v));
    const ok = fails.length === 0 && st.errs.length === 0;
    window.ipc.postMessage('done|' + (ok ? 'PASS' : 'FAIL') + '|' + JSON.stringify({ checks: st.r, jsErrors: st.errs }));
  };
  window.addEventListener('load', async () => {
    try {
      if (st.phase === 'act') {
        // A damaged store brings up the failure surface (SPEC 4.6) instead of the working panel; check it and stop.
        // The demo panel renders .p-head even on a damaged store, so ask the core itself which case this run is.
        const either = await until(() => !!document.querySelector('.failcard') || document.documentElement.dataset.store === 'real', 20000);
        let markState = '';
        try { const mm = await (await fetch('/__cli', { method: 'POST', body: JSON.stringify(['mark', '--json']) })).json(); markState = (JSON.parse(mm.out || '{}') || {}).state || ''; } catch (e) { markState = ''; }
        if (markState === 'store_problem' && !new URLSearchParams(location.search).get('app')) {
          location.search = '?app=panel'; return; // the failure surface lives in the panel (the tray popup screen)
        }
        if (markState === 'store_problem') {
          st.r.failure_card_shown = await until(() => !!document.querySelector('.failcard') && txt().includes('The store cannot be read.'), 10000);
          st.r.failure_actions_listed = [...document.querySelectorAll('.failcard button')].length >= 7;
          const docb = [...document.querySelectorAll('.failcard button')].find((b) => b.textContent.includes('cadence doctor'));
          st.r.failure_doctor_button_clicked = !!docb; if (docb) docb.click();
          st.r.failure_explain_shown = await until(() => txt().includes('cadence doctor is copied.'), 5000);
          const okb = [...document.querySelectorAll('.failcard button')].find((b) => b.textContent.trim() === 'OK');
          if (okb) { okb.click(); await sleep(400); }
          st.r.failure_explain_dismissed = !txt().includes('cadence doctor is copied.');
          const sfb = [...document.querySelectorAll('.failcard button')].find((b) => b.textContent.includes('Show the store folder'));
          st.r.failure_show_folder_clicked = !!sfb; if (sfb) { sfb.click(); await sleep(500); }
          SS.removeItem(K); done(); return;
        }
        st.r.store_is_real = either;
        if (markState === 'store_problem') st.r.store_is_real = 'store_problem but no failure card';
        await sleep(1500);
        const input = document.querySelector('.cb-field.live');
        setVal(input, 'Reviewed 3 PRs for ACME-4821 ~45m #payments');
        st.r.chips_from_real_parser = await until(() => document.documentElement.dataset.chips === 'real' && document.querySelectorAll('.cb-chip').length >= 3);
        setVal(input, 'Reviewed E2E probe entry'); await sleep(200); enter(input);
        st.r.entry_shown = await until(() => txt().includes('E2E probe entry'));
        const add = [...document.querySelectorAll('input')].find((i) => i.placeholder === 'Add to the plan');
        if (add) { setVal(add, 'E2E probe task'); await sleep(100); enter(add); }
        st.r.task_shown = await until(() => txt().includes('E2E probe task'));
        const open = document.querySelector('.td-tickbtn.open');
        if (open) { open.click(); }
        st.r.task_tick_shown = await until(() => !!document.querySelector('.td-tickbtn.done'), 8000);
        await sleep(2500);
        st.phase = 'reload'; save(); location.reload(); return;
      }
      if (st.phase === 'reload') {
        await until(() => document.documentElement.dataset.store === 'real');
        st.r.entry_survives_reload = await until(() => txt().includes('E2E probe entry'));
        st.r.task_survives_reload = await until(() => txt().includes('E2E probe task'));
        st.r.task_done_survives_reload = await until(() => !!document.querySelector('.td-tickbtn.done'), 8000);
        st.phase = 'insights'; save(); location.search = '?screen=insightsx'; return;
      }
      if (st.phase === 'insights') {
        await until(() => document.documentElement.dataset.store === 'real');
        st.r.insights_from_real_summary = await until(() => document.documentElement.dataset.insights === 'real' && /of your plan got done|nothing planned yet/i.test(txt()), 15000);
        if (!st.r.insights_from_real_summary) st.r.insights_state = 'dataset=' + document.documentElement.dataset.insights + ' text=' + txt().slice(0, 160).replace(/\s+/g, ' ');
        st.phase = 'inbox'; save(); location.search = '?screen=live'; return;
      }
      if (st.phase === 'inbox') {
        await until(() => document.documentElement.dataset.store === 'real');
        st.r.inbox_proposal_shown = await until(() => txt().includes('E2E inbox probe'), 15000);
        st.r.inbox_dismiss_probe_shown = await until(() => txt().includes('E2E dismiss probe'), 8000);
        const card = rowBtn('E2E dismiss probe', 'button.li-q'); const dis = card && [...card.parentElement.querySelectorAll('button.li-q')].find((b) => b.textContent.trim() === 'Dismiss');
        st.r.inbox_dismiss_clicked = !!dis; if (dis) dis.click();
        await sleep(2500);
        st.r.inbox_dismiss_gone = !txt().includes('E2E dismiss probe');
        try { const rr = await (await fetch('/__cli', { method: 'POST', body: JSON.stringify(['inbox', 'list', '--json']) })).json(); st.r.inbox_dismiss_cli_not_listed = !(rr.out || '').includes('E2E dismiss probe'); if (rr.code !== 0) st.r.inbox_dismiss_cli_err = rr.err.slice(0, 120); } catch (e) { st.r.inbox_dismiss_cli_not_listed = 'fetch failed ' + e; }
        const acc = rowBtn('E2E inbox probe', 'button.li-p');
        if (acc) acc.click();
        st.r.inbox_accept_clicked = !!acc;
        await sleep(3000);
        const logRow = await (async () => { await until(() => [...document.querySelectorAll('.li-row .tt')].some((e) => e.textContent.trim() === 'E2E inbox probe'), 10000); return [...document.querySelectorAll('.li-row')].find((r) => r.querySelector('.tt') && r.querySelector('.tt').textContent.trim() === 'E2E inbox probe'); })();
        st.r.accepted_row_in_log = !!logRow;
        if (logRow) {
          logRow.click(); await sleep(500);
          const eb = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Edit title');
          st.r.edit_title_button_found = !!eb;
          if (eb) { eb.click(); await sleep(400); const inp = document.querySelector('input.li-edit'); st.r.edit_input_found = !!inp; if (inp) { setVal(inp, 'E2E inbox probe edited'); await sleep(200); enter(inp); } }
          await sleep(2500);
        }
        if (!st.r.inbox_proposal_shown || !acc) st.r.inbox_state = 'text=' + txt().slice(0, 160).replace(/\s+/g, ' ');
        st.phase = 'settings'; save(); location.search = '?screen=settings'; return;
      }
      if (st.phase === 'settings') {
        await until(() => document.documentElement.dataset.store === 'real');
        await until(() => !!document.querySelector('[role=radio]'), 15000);
        const full = [...document.querySelectorAll('[role=radio]')].find((b) => b.textContent.trim() === 'Full');
        st.r.settings_full_found = !!full; if (full) full.click();
        await sleep(3000);
        st.phase = 'recap'; save(); location.search = '?screen=recap'; return;
      }
      if (st.phase === 'recap') {
        await until(() => document.documentElement.dataset.store === 'real');
        st.r.recap_from_real_summary = await until(() => document.documentElement.dataset.recap === 'real', 15000);
        let want = null; try { const rr = await (await fetch('/__cli', { method: 'POST', body: JSON.stringify(['summary', '--range', 'week', '--json']) })).json(); const j = JSON.parse(rr.out); const d = j.plan_done; if (d && typeof d.value === 'number' && d.of) want = Math.round((d.value / d.of) * 100); } catch (e) { st.r.recap_cli_err = String(e); }
        await sleep(800);
        st.r.recap_week_figure_matches_cli = want == null ? /nothing|no data|-/i.test(txt()) : txt().includes(String(want));
        if (!st.r.recap_week_figure_matches_cli) st.r.recap_state = 'want=' + want + ' text=' + txt().slice(0, 200).replace(/\s+/g, ' ');
        // Earlier list, delivered and beyond frames, and the 1:1 default, each checked against the CLI or the clock.
        const D = document.documentElement.dataset;
        const ymdLocal = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        const back = new Date(); back.setDate(back.getDate() - 14);
        st.r.recap_oneonone_default_two_weeks_back = D.recapOneOnOne === ymdLocal(back);
        st.r.recap_earlier_has_four_rows = D.recapEarlier === '4' && document.querySelectorAll('.rch-earlier .rch-row').length === 4;
        st.r.recap_week_has_delivered_and_beyond_frames = /What you delivered\|Beyond the plan/.test(D.recapWeekFrames || '');
        try {
          const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
          const rr = await (await fetch('/__cli', { method: 'POST', body: JSON.stringify(['query', '--from', ymdLocal(mon), '--to', ymdLocal(new Date()), '--status', 'accepted', '--kind', 'pr.merged', '--kind', 'shipped', '--json']) })).json();
          const n = (JSON.parse(rr.out).entries || []).length;
          st.r.recap_delivered_count_matches_cli = D.recapWeekDelivered === String(n);
          if (!st.r.recap_delivered_count_matches_cli) st.r.recap_delivered_state = 'cli=' + n + ' ui=' + D.recapWeekDelivered;
        } catch (e) { st.r.recap_delivered_count_matches_cli = 'cli failed ' + e; }
        st.phase = 'firstrun'; save(); location.search = '?screen=firstrun'; return;
      }
      if (st.phase === 'firstrun') {
        await until(() => document.documentElement.dataset.store === 'real');
        await until(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Finish'), 15000);
        const fin = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Finish');
        st.r.finish_button_found = !!fin; if (fin) fin.click();
        st.r.first_run_startup_task_ok = await until(() => document.documentElement.dataset.setup === 'startup-task-ok', 40000);
        if (!st.r.first_run_startup_task_ok) st.r.first_run_state = String(document.documentElement.dataset.setup);
        st.phase = 'sheetplan'; save(); location.search = '?screen=sheet&kind=plan'; return;
      }
      if (st.phase === 'sheetplan') {
        await until(() => document.documentElement.dataset.store === 'real');
        await until(() => !!document.querySelector('[data-sheet=plan] input'), 15000);
        const inp = () => document.querySelector('[data-sheet=plan] input');
        for (const t of ['Sheet probe A', 'Sheet probe B']) { setVal(inp(), t); await sleep(150); enter(inp()); await sleep(1800); }
        st.r.sheet_plan_adds_shown = await until(() => txt().includes('Sheet probe A') && txt().includes('Sheet probe B'), 15000);
        st.phase = 'sheetwrap'; save(); location.search = '?screen=sheet&kind=wrap'; return;
      }
      if (st.phase === 'sheetwrap') {
        await until(() => document.documentElement.dataset.store === 'real');
        await until(() => !!document.querySelector('[data-sheet=wrap]'), 15000);
        await until(() => ['task', 'ready'].includes(document.querySelector('[data-sheet=wrap]')?.dataset.step), 15000);
        await sleep(500);
        let guard = 0, sawB = false, sawA = false; const seenTitles = [];
        while (document.querySelector('[data-sheet=wrap]')?.dataset.step === 'task' && guard++ < 12) {
          const title = document.querySelector('[data-sheet=wrap] .sh-title')?.textContent || ''; seenTitles.push(title.slice(0, 40));
          if (title.includes('Sheet probe B')) { sawB = true; document.querySelector('[data-act=move]').click(); await sleep(400); const rb = document.querySelector('[data-reason=Blocked]'); if (rb) rb.click(); }
          else { if (title.includes('Sheet probe A')) sawA = true; document.querySelector('[data-act=done]').click(); }
          await sleep(2200);
        }
        st.r.sheet_wrap_saw_both = sawA && sawB;
        if (!(sawA && sawB)) st.r.sheet_wrap_titles = seenTitles.join(' | ').slice(0, 300);
        st.r.sheet_wrap_reached_ready = document.querySelector('[data-sheet=wrap]')?.dataset.step === 'ready';
        try {
          const rr = await (await fetch('/__cli', { method: 'POST', body: JSON.stringify(['plan', 'list', '--json']) })).json();
          const j = JSON.parse(rr.out || 'null'); const hits = [];
          const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (JSON.stringify(o).length < 600 && Object.values(o).some((v) => typeof v === 'string' && v.includes('Sheet probe'))) hits.push(JSON.stringify(o)); else Object.values(o).forEach(walk); } };
          walk(j);
          const a = hits.find((h) => h.includes('Sheet probe A')), b = hits.find((h) => h.includes('Sheet probe B'));
          st.r.sheet_done_in_store = !!a && /done/i.test(a);
          st.r.sheet_move_in_store = !!b && /slipped|moved|Blocked/i.test(b);
          if (!st.r.sheet_done_in_store || !st.r.sheet_move_in_store) st.r.sheet_store_state = hits.join(' | ').slice(0, 300);
        } catch (e) { st.r.sheet_store_state = 'plan list failed ' + e; }
        st.phase = 'tokensheet'; save(); location.search = '?screen=tokensheet'; return;
      }
      if (st.phase === 'tokensheet') {
        const ok = await until(() => document.querySelectorAll('.mk-ts-sw').length > 0, 15000);
        st.r.tokensheet_rendered = ok;
        st.r.tokensheet_has_sections = document.querySelectorAll('.mk-ts-sec').length >= 3;
        st.phase = 'seal'; save(); location.search = '?screen=live'; return;
      }
      if (st.phase === 'seal') {
        await until(() => document.documentElement.dataset.store === 'real');
        const wrapBtn = await (async () => { await until(() => [...document.querySelectorAll('button')].some((b) => /^wrap up$/i.test(b.textContent.trim())), 15000); return [...document.querySelectorAll('button')].find((b) => /^wrap up$/i.test(b.textContent.trim())); })();
        st.r.wrap_button_found = !!wrapBtn;
        if (wrapBtn) { wrapBtn.click(); await sleep(500); const seal = [...document.querySelectorAll('button')].find((b) => /seal the day/i.test(b.textContent)); st.r.seal_button_found = !!seal; if (seal) seal.click(); }
        st.r.seal_shown = await until(() => /sealed/i.test(txt()), 10000);
        if (!st.r.seal_shown) st.r.seal_state = 'text=' + txt().slice(0, 160).replace(/\s+/g, ' ');
        await sleep(1500);
        SS.removeItem(K); done();
      }
    } catch (e) { st.errs.push('test exception ' + e); save(); SS.removeItem(K); done(); }
  });
})();
