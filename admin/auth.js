export function initOwnerAuth(client, { onSignedIn, onSignedOut, beforeSignOut }) {
  const $ = selector => document.querySelector(selector);
  const panel = $('#auth-panel');
  const login = $('#login-form');
  const password = $('#owner-password');
  const togglePassword = $('#toggle-password');
  const retry = $('#auth-retry');
  const signOut = $('#sign-out');
  let active = false;

  const message = (text, error = false) => {
    $('#auth-message').textContent = text;
    $('#auth-message').dataset.error = String(error);
  };

  function showAuth(title, showLoginForm = false) {
    $('#app-status').hidden = true;
    panel.hidden = false;
    $('#auth-title').textContent = title;
    login.hidden = !showLoginForm;
    retry.hidden = showLoginForm;
  }

  function showPassword(visible) {
    password.type = visible ? 'text' : 'password';
    togglePassword.textContent = visible ? 'Hide password' : 'Show password';
  }

  function showLogin() {
    if (active) onSignedOut();
    active = false;
    password.value = '';
    showPassword(false);
    signOut.hidden = true;
    showAuth('Owner sign-in', true);
    message('');
  }

  async function restore() {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      showLogin();
      return;
    }
    signOut.hidden = false;
    const owner = await client.rpc('is_catalog_owner');
    if (owner.error) throw owner.error;
    if (!owner.data) {
      showAuth('Owner access required');
      retry.hidden = true;
      message('This account can’t manage the Drift & Flip catalog. Sign out to switch accounts.', true);
      return;
    }
    panel.hidden = true;
    $('#app-status').hidden = true;
    active = true;
    onSignedIn();
  }

  async function openSession() {
    message('');
    try {
      await restore();
    } catch {
      showAuth('Dashboard unavailable');
      message('Couldn’t check your access. Try again.', true);
    }
  }

  togglePassword.addEventListener('click', () => showPassword(password.type === 'password'));
  login.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = event.submitter;
    submit.disabled = true;
    togglePassword.disabled = true;
    showPassword(false);
    message('Signing in…');
    try {
      const { error } = await client.auth.signInWithPassword({
        email: login.elements.email.value.trim(),
        password: password.value,
      });
      if (error) {
        message('Couldn’t sign in. Check your email and password, then try again.', true);
        password.focus();
        return;
      }
      await openSession();
    } catch {
      message('Couldn’t reach Supabase. Try again.', true);
    } finally {
      password.value = '';
      togglePassword.disabled = false;
      submit.disabled = false;
    }
  });

  signOut.addEventListener('click', async () => {
    signOut.disabled = true;
    try {
      if (active && !await beforeSignOut()) return;
      signOut.disabled = true;
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      showLogin();
    } catch {
      signOut.disabled = false;
      const target = active ? $('#app-status') : $('#auth-message');
      target.hidden = false;
      target.textContent = 'Couldn’t sign out. Try again.';
    } finally {
      signOut.disabled = false;
    }
  });

  retry.addEventListener('click', openSession);
  client.auth.onAuthStateChange(event => {
    if (event === 'SIGNED_OUT') showLogin();
  });
  return openSession();
}
