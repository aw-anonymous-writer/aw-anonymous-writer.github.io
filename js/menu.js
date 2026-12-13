document.addEventListener('DOMContentLoaded', () => {
  const ham = document.querySelector('.hamburger');
  const overlay = document.querySelector('.menu-overlay');
  if (!ham || !overlay) return;
  ham.addEventListener('click', () => {
    ham.classList.toggle('active');
    overlay.classList.toggle('active');
  });
  overlay.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      ham.classList.remove('active');
      overlay.classList.remove('active');
    });
  });
});