// ---------------------------------------------------------------------
// Theme (dark / light mode)
// ---------------------------------------------------------------------
(function initTheme() {
  const stored = localStorage.getItem('foryou-theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = stored || (prefersDark ? 'dark' : 'light');
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  }
})();

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('foryou-theme', isDark ? 'dark' : 'light');
  const switchEl = document.getElementById('darkModeSwitch');
  if (switchEl) switchEl.checked = isDark;
}

document.addEventListener('DOMContentLoaded', () => {
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }

  const darkModeSwitch = document.getElementById('darkModeSwitch');
  if (darkModeSwitch) {
    darkModeSwitch.checked = document.documentElement.classList.contains('dark');
    darkModeSwitch.addEventListener('change', toggleTheme);
  }

  initFloatingHearts();
});

// ---------------------------------------------------------------------
// Floating hearts background
// ---------------------------------------------------------------------
function initFloatingHearts() {
  const container = document.getElementById('floatingHearts');
  if (!container) return;

  const hearts = ['❤️', '💕', '💗', '💖', '💘'];
  const COUNT = window.innerWidth < 640 ? 10 : 18;

  for (let i = 0; i < COUNT; i++) {
    spawnHeart(container, hearts, true);
  }

  function spawnHeart(container, hearts, initial) {
    const el = document.createElement('span');
    el.className = 'floating-heart';
    el.textContent = hearts[Math.floor(Math.random() * hearts.length)];
    el.style.left = Math.random() * 100 + '%';
    el.style.setProperty('--drift', (Math.random() * 80 - 40) + 'px');
    el.style.fontSize = (1 + Math.random() * 1.4) + 'rem';
    const duration = 10 + Math.random() * 14;
    el.style.animationDuration = duration + 's';
    if (initial) {
      el.style.animationDelay = -(Math.random() * duration) + 's';
    }
    container.appendChild(el);

    el.addEventListener('animationiteration', () => {
      el.style.left = Math.random() * 100 + '%';
      el.style.setProperty('--drift', (Math.random() * 80 - 40) + 'px');
    });
  }
}
