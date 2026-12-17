// The static example shows a completed double click, even when scripts are unavailable.
(() => {
  const demo = document.querySelector('.design-demo');
  if (!demo) return;

  // A fixed control can otherwise cover Save counts or the reset button on short screens.
  const backToTop = document.getElementById('backToTop');
  if (backToTop && typeof IntersectionObserver !== 'undefined') {
    const observer = new IntersectionObserver(entries => {
      backToTop.hidden = entries[entries.length - 1].isIntersecting;
    });
    observer.observe(demo);
  }

  const languageLink = document.querySelector('.nav-lang');
  if (languageLink) {
    const syncAnchor = () => {
      languageLink.hash = location.hash === '#demo' ? '#demo' : '';
    };
    syncAnchor();
    window.addEventListener('hashchange', syncAnchor);
  }

  const actions = demo.querySelector('.demo-actions');
  const buttons = actions.querySelectorAll('[data-clicks]');
  const reset = actions.querySelector('.demo-reset');
  const labels = demo.querySelector('.demo-readout').dataset;
  const report = demo.querySelector('[role="status"]');
  const doubleResult = report.textContent;
  const forms = Array.from(demo.querySelectorAll('.demo-variant'), panel => ({
    panel,
    guarded: panel.dataset.guard === 'on',
    status: panel.querySelector('.demo-state'),
    requests: panel.querySelector('[data-requests]'),
    writes: panel.querySelector('[data-writes]'),
  }));
  const timers = new Set();

  function after(delay, callback) {
    const id = setTimeout(() => {
      timers.delete(id);
      callback();
    }, delay);
    timers.add(id);
  }

  function enableActions(enabled) {
    // Keep focus on the initiating button while both forms wait.
    buttons.forEach(button => button.setAttribute('aria-disabled', String(!enabled)));
  }

  function clearRun() {
    timers.forEach(id => clearTimeout(id));
    timers.clear();
    forms.forEach(form => {
      form.sent = form.saved = 0;
      form.requests.textContent = form.writes.textContent = '0';
      form.status.textContent = labels.ready;
      form.panel.dataset.state = 'ready';
    });
    enableActions(true);
    report.textContent = report.dataset.idle;
  }

  function submit(form, count) {
    if (form.guarded && form.sent > form.saved) return;
    form.requests.textContent = String(++form.sent);
    form.status.textContent = labels.pending;
    form.panel.dataset.state = 'pending';

    // Each accepted click produces one local simulated write after 900 ms.
    after(900, () => {
      form.writes.textContent = String(++form.saved);
      if (form.saved === form.sent) {
        form.status.textContent = labels.saved;
        form.panel.dataset.state = form.saved > 1 ? 'duplicate' : 'saved';
      }
      if (!timers.size) {
        report.textContent = count === 2 ? doubleResult : report.dataset.single;
        enableActions(true);
      }
    });
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    if (timers.size) return;
    clearRun();
    const count = Number(button.dataset.clicks);
    const clickSave = () => forms.forEach(form => submit(form, count));
    report.textContent = report.dataset.running;
    clickSave();
    if (count === 2) after(140, clickSave);
    enableActions(false);
  }));

  reset.addEventListener('click', clearRun);
  clearRun();
  actions.hidden = false;
})();
