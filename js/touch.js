// ----------------------------------------------------------------------------
//  Ekran dotykowy: drążek ruchu, strefa celowania, przyciski akcji.
//  Włącza się tylko na urządzeniach z dotykiem, ale można go wymusić
//  parametrem ?touch=1 (przydatne przy testach w przeglądarce na desktopie).
// ----------------------------------------------------------------------------

export function isTouchDevice() {
  const forced = new URLSearchParams(location.search).get('touch');
  if (forced === '1') return true;
  if (forced === '0') return false;
  return (
    ('ontouchstart' in window && navigator.maxTouchPoints > 0) ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  );
}

export function enableTouchUI() {
  document.body.classList.add('touch');
  const el = document.getElementById('touch-ui');
  if (el) el.hidden = false;
}

/** Wymusza orientację poziomą — próbuje locka, a gdy brak wsparcia, pokazuje podpowiedź. */
export async function requestLandscape() {
  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape');
    }
  } catch {
    // Brak wsparcia (np. iOS) — pokazujemy nakładkę z prośbą o obrót telefonu.
  }
}

export function toggleFullscreen() {
  const doc = document;
  const el = doc.documentElement;
  if (!doc.fullscreenElement && el.requestFullscreen) {
    el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  } else if (doc.exitFullscreen) {
    doc.exitFullscreen().catch(() => {});
  }
}
