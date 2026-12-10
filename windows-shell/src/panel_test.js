(function () {
  var r = {};
  var q = function (s) { return document.querySelector(s); };
  try {
    r.panelWidth = q('.panel').getBoundingClientRect().width;
    var n0 = document.querySelectorAll('.p-row.done').length;
    q('.p-row.open').click();
    r.tickChangedDone = [n0, document.querySelectorAll('.p-row.done').length];
    var inp = q('.p-field input');
    var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(inp, 'selftest entry'); inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    r.line = q('.p-line').textContent;
    setTimeout(function () {
      var b = Array.prototype.slice.call(document.querySelectorAll('button')).filter(function (x) { return x.textContent.trim() === 'Insights'; })[0];
      if (b) b.click();
      window.ipc.postMessage('panel-test|' + JSON.stringify(r));
    }, 200);
  } catch (e) { r.error = String(e); window.ipc.postMessage('panel-test|' + JSON.stringify(r)); }
})();
