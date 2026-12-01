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

// "One row" of doctors / surgeons depends on the screen width: redraw when the column count changes.
let lastCols = [doctorCols(), surgeonCols()].join();
window.addEventListener('resize', () => {
  const cols = [doctorCols(), surgeonCols()].join();
  if (cols !== lastCols) { lastCols = cols; if (state.isLoggedIn && (state.activeTab === 2 || state.activeTab === 3) && !state.activeCheckInModal) render(); }
});
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.viewAll) closeViewAll(); });
