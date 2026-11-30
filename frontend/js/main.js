// App bootstrap: load reference data + current hospital data, then render.
window.onload = async function () {
  try {
    INITIAL_DOCTORS = await api.get('/api/doctors');
    INITIAL_SURGEONS = await api.get('/api/surgeons');
    applySnapshot(await api.get('/api/state'));
    try {
      const cfg = await api.get('/api/billing/config');
      if (cfg.upi) state.upi = cfg.upi;
    } catch (e) { /* keep defaults */ }
  } catch (err) {
    console.error('Could not reach backend:', err);
    document.getElementById('app').innerHTML =
      '<div class="m-4 sm:m-8 p-6 sm:p-8 bg-white rounded-2xl shadow-xl text-center text-red-600 font-semibold">Cannot reach the backend. Start it with <code>npm start</code> in /backend.</div>';
    return;
  }
  render();
};
