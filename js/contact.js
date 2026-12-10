let copy = {
  en: {
    sending: 'Sending…',
    sent: 'Thank you. Your enquiry has been sent.',
    error: 'Something went wrong. You can also email contact@coradigroup.com directly.',
  },
  fr: {
    sending: 'Envoi en cours…',
    sent: 'Merci. Votre demande a bien été envoyée.',
    error: 'Une erreur s’est produite. Vous pouvez aussi écrire directement à contact@coradigroup.com.',
  },
};

export function initContactForm() {
  let form = document.querySelector('.enquiry form');
  if (!form) return;

  let text = copy[document.documentElement.lang] || copy.en;
  let button = form.querySelector('[type="submit"]');
  let status = form.querySelector('.form-status');

  let show = (state, message) => {
    form.classList.remove('is-sent', 'is-error');
    if (state) form.classList.add(state);
    status.textContent = message;
    status.hidden = !message;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;

    button.disabled = true;
    show(null, text.sending);

    try {
      let res = await fetch(form.action, {
        method: 'POST',
        headers: { accept: 'application/json' },
        body: new FormData(form),
      });
      let data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || res.status);

      form.reset();
      show('is-sent', text.sent);
    } catch (err) {
      show('is-error', text.error);
    } finally {
      button.disabled = false;
    }
  });
}
