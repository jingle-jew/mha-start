/* Synchronous and deliberately small: the first paint already knows the theme. */
try {
  const pref = JSON.parse(localStorage.getItem('mha-start:appearance'));
  const root = document.documentElement;
  if (['lavande','foret','bleu','neutre','kaki','orange','rose','sable'].includes(pref?.theme)) root.dataset.theme = pref.theme;
  if (['auto','light','dark'].includes(pref?.mode)) root.dataset.mode = pref.mode;
  if (/^#[a-f0-9]{6}$/i.test(pref?.dominant)) root.style.setProperty('--wallpaper-placeholder', pref.dominant);
} catch { /* Keep the system default when storage is unavailable. */ }
