const fields = ['enabled', 'darkStart', 'lightStart'];
const defaults = { enabled: false, darkStart: '19:00', lightStart: '08:00' };
let snackbarTimer;

function showSnackbar(message, isError = false) {
  const snackbar = document.getElementById('snackbar');
  clearTimeout(snackbarTimer);
  snackbar.textContent = message;
  snackbar.classList.toggle('error', isError);
  snackbar.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => snackbar.classList.add('visible'));
  snackbarTimer = setTimeout(() => {
    snackbar.classList.remove('visible');
    snackbar.setAttribute('aria-hidden', 'true');
  }, 2600);
}

chrome.storage.local.get(defaults, (settings) => {
  for (const field of fields) document.getElementById(field)[field === 'enabled' ? 'checked' : 'value'] = settings[field];
});

document.getElementById('save').addEventListener('click', async () => {
  const settings = Object.fromEntries(fields.map((field) => [field, document.getElementById(field)[field === 'enabled' ? 'checked' : 'value']]));
  if (!settings.darkStart || !settings.lightStart || settings.darkStart === settings.lightStart) {
    showSnackbar('Choose two different times for your schedule.', true);
    return;
  }
  await chrome.storage.local.set(settings);
  showSnackbar('Schedule saved successfully.');
});
