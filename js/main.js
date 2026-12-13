// Simple particle system for gimmick
document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('particles');
  if (!container) return;

  for (let i = 0; i < 50; i++) {
    const p = document.createElement('div');
    p.style.position = 'absolute';
    p.style.width = Math.random() * 4 + 1 + 'px';
    p.style.height = p.style.width;
    p.style.background = Math.random() > 0.5 ? '#7c6cff' : '#ff7ce6';
    p.style.borderRadius = '50%';
    p.style.left = Math.random() * 100 + '%';
    p.style.top = Math.random() * 100 + '%';
    p.style.opacity = Math.random() * 0.5 + 0.2;
    p.style.animation = `float ${Math.random() * 10 + 5}s ease-in-out infinite`;
    p.style.animationDelay = Math.random() * 5 + 's';
    container.appendChild(p);
  }

  // Card hover gimmick - subtle glow
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('mouseenter', () => {
      card.style.boxShadow = '0 0 30px rgba(124,108,255,0.4)';
    });
    card.addEventListener('mouseleave', () => {
      card.style.boxShadow = '';
    });
  });
});

// Typing effect for titles if present
function typeWriter(el, text, speed = 50) {
  let i = 0;
  el.textContent = '';
  function type() {
    if (i < text.length) {
      el.textContent += text.charAt(i);
      i++;
      setTimeout(type, speed);
    }
  }
  type();
}