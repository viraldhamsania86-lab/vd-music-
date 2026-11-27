document.addEventListener('DOMContentLoaded', () => {
  const splash = document.getElementById('splash-screen');
  if (splash) splash.remove();
  window.AuraVibe.init();
  window.AuraAuth.init();
  window.AuraState.load();
  window.AuraUI.renderSidebar();
  window.AuraUI.showHome();
  window.AuraPlayer.init();
  window.AuraSearch.init();
  const resumeBtn = document.getElementById('resume-btn');
  if (resumeBtn) resumeBtn.classList.toggle('active', window.AuraState.resumePlayback);
  const sbBtn = document.getElementById('sidebar-resume-btn');
  if (sbBtn) sbBtn.style.color = window.AuraState.resumePlayback ? 'var(--accent)' : '';
  const sbText = document.getElementById('sidebar-resume-text');
  if (sbText) sbText.innerText = window.AuraState.resumePlayback ? 'Resume Playback: ON' : 'Resume Playback: OFF';
});

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { e.preventDefault(); window.AuraPlayer.toggle(); }
  if (e.code === 'ArrowRight') { try { window.AuraState.player.seekTo((window.AuraState.player.getCurrentTime()||0)+5); } catch(e){} }
  if (e.code === 'ArrowLeft') { try { window.AuraState.player.seekTo(Math.max(0,(window.AuraState.player.getCurrentTime()||0)-5)); } catch(e){} }
  if (e.code === 'KeyN') window.AuraPlayer.next();
  if (e.code === 'KeyP') window.AuraPlayer.prev();
});

// Liquid Glass Optical Physics Tracking (Hardware-accelerated & RAF throttled)
let pointerTicking = false;
window.addEventListener('pointermove', (e) => {
  if (pointerTicking) return;
  pointerTicking = true;
  requestAnimationFrame(() => {
    pointerTicking = false;
    const card = e.target && e.target.closest ? e.target.closest('.music-card, .genre-card, .hero-banner, .tracks-table-card, .liquid-glass') : null;
    if (card) {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    }
  });
}, { passive: true });
