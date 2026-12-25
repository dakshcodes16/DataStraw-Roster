// Shared storage with Supabase (REST). The publishable key is public; row level security protects the data.
const SB = 'https://tzlinntazsxbhniamtqv.supabase.co';
const SB_KEY = 'sb_publishable_k6RR00CTj8OxGiLOjJ7kSQ_EtNETQv1';
let session = null, version = null, timer, queue = Promise.resolve();
const box = document.createElement('section');
box.innerHTML = `<h2>Sign in</h2><div class="bar"><input id="em" type="email" placeholder="Email">
  <input id="pw" type="password" placeholder="Password"><button class="go" id="login">Sign in</button>
  <button id="offline">Try without signing in</button></div><p id="msg"></p>`;
const main = document.querySelector('main');
const badge = document.createElement('p');
main.before(box);
main.prepend(badge);
main.hidden = true;

async function auth(type, body) {
  const r = await fetch(`${SB}/auth/v1/token?grant_type=${type}`, {
    method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.msg || j.error_description || 'Sign in failed');
  session = j;
}
async function api(path, options = {}, retry = true) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...options, headers: { apikey: SB_KEY,
    Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json', Prefer: 'return=representation' } });
  if (r.status === 401 && retry) {
    await auth('refresh_token', { refresh_token: session.refresh_token });
    return api(path, options, false);
  }
  if (!r.ok) throw new Error((await r.json()).message || r.statusText);
  return r.json();
}
async function load() {
  let [row] = await api('roster_state?id=eq.1&select=*');
  if (!row) [row] = await api('roster_state', { method: 'POST', body: JSON.stringify({ id: 1, data: db }) });
  db = row.data;
  version = row.updated_at;
  draw();
}
async function push() {
  const rows = await api(`roster_state?id=eq.1&updated_at=eq.${encodeURIComponent(version)}`, {
    method: 'PATCH', body: JSON.stringify({ data: db, updated_at: new Date().toISOString() }) });
  if (rows.length) {
    version = rows[0].updated_at;
    badge.textContent = 'Saved to the shared database';
  } else {
    await load();
    badge.textContent = 'Someone else saved first. Their version is loaded, so please repeat your last change.';
  }
}
globalThis.cloudSave = () => {
  if (!version) return;
  badge.textContent = 'Saving…';
  clearTimeout(timer);
  timer = setTimeout(() => {
    queue = queue.then(push).catch((e) => (badge.textContent = 'Not saved: ' + e.message));
  }, 500);
};
const open = () => { box.hidden = true; main.hidden = false; };
box.querySelector('#offline').addEventListener('click', (ev) => {
  ev.stopPropagation();
  badge.textContent = 'Not signed in: changes stay in this browser only.';
  open();
});
box.querySelector('#login').addEventListener('click', async (ev) => {
  ev.stopPropagation();
  const msg = box.querySelector('#msg');
  msg.textContent = 'Signing in…';
  try {
    await auth('password', { email: box.querySelector('#em').value, password: box.querySelector('#pw').value });
    await load();
    badge.textContent = 'Connected to the shared database';
    open();
  } catch (e) {
    msg.textContent = e.message;
  }
});

// Centred sign-in card
box.style.cssText = 'box-sizing:border-box;width:calc(100% - 32px);max-width:360px;margin:20vh auto;padding:28px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.2)';
box.querySelector('h2').style.cssText = 'font-size:22px;margin-bottom:18px';
box.querySelector('.bar').style.cssText = 'flex-direction:column;align-items:stretch;gap:12px';
