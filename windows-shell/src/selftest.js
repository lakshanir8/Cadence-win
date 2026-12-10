// Click-through test, runs inside the page (WebView2) when the exe is started with --smoke FILE.
// Results survive the tab navigations in sessionStorage. Final result goes to Rust over window.ipc.
(() => {
  const SS = sessionStorage, K = 'cadenceSelftest';
  const st = JSON.parse(SS.getItem(K) || '{"phase":"live","r":{},"errs":[],"tabs":[]}');
  const save = () => SS.setItem(K, JSON.stringify(st));
  window.addEventListener('error', (e) => { st.errs.push(String(e.message)); save(); });
  window.addEventListener('unhandledrejection', (e) => { st.errs.push('rejection ' + e.reason); save(); });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const txt = () => document.body.innerText;
  const btn = (t, sel = 'button') => [...document.querySelectorAll(sel)].find((b) => b.textContent.trim() === t);
  const TABS = ['panel', 'live', 'icons', 'poses', 'capture', 'firstrun', 'today', 'log', 'insights', 'recap', 'proof'];
  const done = () => {
    const fails = Object.entries(st.r).filter(([, v]) => v !== true).map(([k, v]) => k + '=' + JSON.stringify(v));
    const bad = st.tabs.filter((t) => t[1] !== true).map((t) => t[0]);
    const ok = fails.length === 0 && bad.length === 0 && st.errs.length === 0;
    window.ipc.postMessage('done|' + (ok ? 'PASS' : 'FAIL') + '|' + JSON.stringify({ checks: st.r, tabs: st.tabs, jsErrors: st.errs }));
  };
  window.addEventListener('load', async () => {
    await sleep(1200);
    try {
      if (st.phase === 'live' && !st.fresh) {
        // Start from the seeded demo state: earlier runs share this WebView2 profile.
        localStorage.clear(); st.fresh = true; save(); location.reload(); return;
      }
      if (st.phase === 'live') {
        const input = document.querySelector('.cb-field.live');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(input, 'Reviewed 3 PRs for ACME-4821 @14:30 ~45m #payments');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await sleep(200);
        st.r.chips_appear = document.querySelectorAll('.cb-chip').length >= 3;
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await sleep(300);
        st.r.entry_saved = txt().includes('Saved to the log') && txt().includes('Reviewed 3 PRs for ACME-4821');
        document.querySelector('.td-tickbtn.open').click(); await sleep(200);
        st.r.tick = txt().includes('3 of 5');
        btn('Undo').click(); await sleep(200);
        st.r.undo_untick = txt().includes('2 of 5');
        document.querySelector('.td-tickbtn.open').click(); await sleep(200);
        const up = txt().includes('3 of 5');
        const doneBtns = document.querySelectorAll('.td-tickbtn.done');
        if (doneBtns.length) { doneBtns[doneBtns.length - 1].click(); await sleep(200); }
        st.r.untick = up && txt().includes('2 of 5');
        const n0 = document.querySelectorAll('.li-card').length;
        document.querySelectorAll('.li-p')[0].click(); await sleep(200);
        st.r.inbox_accept = document.querySelectorAll('.li-card').length === n0 - 1;
        btn('Dismiss', '.li-q').click(); await sleep(200);
        st.r.inbox_dismiss = document.querySelectorAll('.li-card').length === n0 - 2;
        btn('Wrap up').click(); await sleep(200);
        btn('Seal the day').click(); await sleep(300);
        st.r.seal_day = txt().includes('Day sealed');
        const before = getComputedStyle(document.documentElement).getPropertyValue('--canvas') + getComputedStyle(document.body).backgroundColor;
        const toggle = btn('Dark') || btn('Light'); toggle.click(); await sleep(250);
        const after = getComputedStyle(document.documentElement).getPropertyValue('--canvas') + getComputedStyle(document.body).backgroundColor;
        st.r.dark_mode_switch = before !== after && document.documentElement.dataset.theme === 'dark';
        st.phase = 'tabs'; st.i = 0; save();
        location.href = '/index.html?screen=' + TABS[0];
        return;
      }
      if (st.phase === 'tabs') {
        const name = TABS[st.i];
        st.tabs.push([name, document.querySelectorAll('main *').length > 20 && txt().length > 100]);
        st.i++;
        save();
        if (st.i < TABS.length) { location.href = '/index.html?screen=' + TABS[st.i]; return; }
        SS.removeItem(K);
        done();
      }
    } catch (e) { st.errs.push('test exception ' + e); save(); SS.removeItem(K); done(); }
  });
})();
