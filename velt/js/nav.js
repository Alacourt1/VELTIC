import { $id, $qsa } from './utils/dom.js';

export function iniciarNavbar() {
  const toggle = $id('navToggle');
  const links = $id('navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('abierto');
      links.classList.toggle('abierto');
    });
    $qsa('a', links).forEach((a) => a.addEventListener('click', () => {
      toggle.classList.remove('abierto');
      links.classList.remove('abierto');
    }));
  }

  // Marca el link activo comparando el pathname actual
  const actual = location.pathname.split('/').pop() || 'index.html';
  $qsa('.nav-links a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    if (href === actual || (actual === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });
}
