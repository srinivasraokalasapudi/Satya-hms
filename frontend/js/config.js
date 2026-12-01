// Backend URL for deployed sites.
// - Local (localhost): leave as is, the app finds the backend by itself.
// - Frontend on Vercel + backend on Render: put your Render URL below, e.g.
//     const BACKEND_URL = 'https://satya-hms.onrender.com';
// - Everything on Render (frontend served by the backend): leave it empty ('').
const BACKEND_URL = 'https://satya-hms.onrender.com';

if (location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
  window.API_BASE = BACKEND_URL.replace(/\/+$/, '');   // '' = same origin
}
