document.addEventListener('DOMContentLoaded', async () => {
  await loadStats();
  await loadRecentResources();
});

async function loadStats() {
  try {
    const data = await api.getResources({ limit: 100 });
    const resources = data.resources || [];
    const totalDownloads = resources.reduce((sum, r) => sum + r.downloads, 0);
    const subjects = new Set(resources.map(r => r.subject)).size;

    animateCount('statResources', data.total || resources.length);
    animateCount('statSubjects', subjects);
    animateCount('statDownloads', totalDownloads);
  } catch (e) {
    ['statResources', 'statSubjects', 'statDownloads'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = '0';
    });
  }
}

async function loadRecentResources() {
  const grid = document.getElementById('recentGrid');
  if (!grid) return;

  try {
    const data = await api.getResources({ limit: 6, sort: 'newest' });
    const resources = data.resources || [];

    if (!resources.length) {
      grid.innerHTML = '<p class="loading-spinner">No resources yet. Be the first to upload!</p>';
      return;
    }

    grid.innerHTML = resources.map(buildResourceCard).join('');
  } catch (e) {
    grid.innerHTML = '<p class="loading-spinner">Could not load resources. Is the server running?</p>';
  }
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step = Math.ceil(target / 40);
  const interval = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current.toLocaleString();
    if (current >= target) clearInterval(interval);
  }, 30);
}