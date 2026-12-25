
// Shared storage with Supabase (REST)

const SB = 'https://tzlinntazsxbhniamtqv.supabase.co';
const SB_KEY = 'sb_publishable_k6RR00CTj8OxGiLOjJ7kSQ_EtNETQv1';

let session = null,
    version = null,
    timer,
    queue = Promise.resolve();

// =========================
// LOGIN PAGE
// =========================

const box = document.createElement('div');

box.className = 'login-screen';

box.innerHTML = `
<section class="login-card" aria-labelledby="login-title">

    <div class="login-heading">

        <div class="login-icon" aria-hidden="true">
            <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
            >
                <rect x="3" y="5" width="18" height="16" rx="3"/>
                <path d="M16 3v4M8 3v4M3 10h18M8 15h2m4 0h2m-8 3h2"/>
            </svg>
        </div>

        <p class="login-brand">
            Smart Roster Manager
        </p>

        <h2 id="login-title">
            Welcome back
        </h2>

        <p>Sign in to manage your team and schedules</p>

    </div>

    <form id="login-form">

        <label for="em">
            Email address

            <input
                id="em"
                type="email"
                placeholder="Enter your email"
                autocomplete="username"
                required
            >
        </label>

        <label for="pw">
            Password

            <input
                id="pw"
                type="password"
                placeholder="Enter your password"
                autocomplete="current-password"
                required
            >
        </label>

        <button class="go" id="login" type="submit">
            Sign in
        </button>

        <p id="msg" role="status" aria-live="polite"></p>

        <div class="login-divider">
            OR
        </div>

        <button id="offline" type="button">
            Try without signing in
        </button>

    </form>

    <p class="login-footer">
        Smart Roster Manager · Workforce Planning
    </p>

</section>
`;

const main = document.querySelector('main');
const badge = document.createElement('p');

main.before(box);
main.prepend(badge);

main.hidden = true;


// =========================
// SUPABASE AUTHENTICATION
// =========================

async function auth(type, body) {

    const r = await fetch(
        `${SB}/auth/v1/token?grant_type=${type}`,
        {
            method: 'POST',

            headers: {
                apikey: SB_KEY,
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(body)
        }
    );

    const j = await r.json();

    if (!r.ok) {
        throw new Error(
            j.msg ||
            j.error_description ||
            'Sign in failed'
        );
    }

    session = j;
}


// =========================
// SUPABASE REST API
// =========================

async function api(path, options = {}, retry = true) {

    const r = await fetch(
        `${SB}/rest/v1/${path}`,
        {
            ...options,

            headers: {
                apikey: SB_KEY,
                Authorization: 'Bearer ' + session.access_token,
                'Content-Type': 'application/json',
                Prefer: 'return=representation'
            }
        }
    );

    if (r.status === 401 && retry) {

        await auth('refresh_token', {
            refresh_token: session.refresh_token
        });

        return api(path, options, false);
    }

    if (!r.ok) {
        throw new Error(
            (await r.json()).message || r.statusText
        );
    }

    return r.json();
}


// =========================
// LOAD SHARED DATABASE
// =========================

async function load() {

    let [row] = await api(
        'roster_state?id=eq.1&select=*'
    );

    if (!row) {

        [row] = await api('roster_state', {
            method: 'POST',

            body: JSON.stringify({
                id: 1,
                data: db
            })
        });
    }

    db = row.data;
    version = row.updated_at;

    draw();
}


// =========================
// SAVE SHARED DATABASE
// =========================

async function push() {

    const rows = await api(
        `roster_state?id=eq.1&updated_at=eq.${encodeURIComponent(version)}`,
        {
            method: 'PATCH',

            body: JSON.stringify({
                data: db,
                updated_at: new Date().toISOString()
            })
        }
    );

    if (rows.length) {

        version = rows[0].updated_at;

        badge.textContent =
            'Saved to the shared database';

    } else {

        await load();

        badge.textContent =
            'Someone else saved first. Their version is loaded, so please repeat your last change.';
    }
}


// =========================
// AUTOMATIC CLOUD SAVE
// =========================

globalThis.cloudSave = () => {

    if (!version) return;

    badge.textContent = 'Saving…';

    clearTimeout(timer);

    timer = setTimeout(() => {

        queue = queue
            .then(push)
            .catch((e) => {
                badge.textContent =
                    'Not saved: ' + e.message;
            });

    }, 500);
};


// =========================
// OPEN DASHBOARD
// =========================

const open = () => {

    box.hidden = true;
    main.hidden = false;
};


// =========================
// GUEST LOGIN
// =========================

box.querySelector('#offline')
    .addEventListener('click', (ev) => {

        ev.stopPropagation();

        badge.textContent =
            'Not signed in: changes stay in this browser only.';

        open();
    });


// =========================
// EMAIL AND PASSWORD LOGIN
// =========================

box.querySelector('#login-form')
    .addEventListener('submit', async (ev) => {

        ev.preventDefault();
        ev.stopPropagation();

        const login = box.querySelector('#login');
        const offline = box.querySelector('#offline');
        const msg = box.querySelector('#msg');

        login.disabled = true;
        offline.disabled = true;

        login.textContent = 'Signing in...';
        msg.textContent = 'Signing in…';

        try {

            await auth('password', {

                email: box.querySelector('#em').value,

                password: box.querySelector('#pw').value

            });

            await load();

            badge.textContent =
                'Connected to the shared database';

            open();

        } catch (e) {

            msg.textContent = e.message;

        } finally {

            login.disabled = false;
            offline.disabled = false;

            login.textContent = 'Sign in';
        }
    });
