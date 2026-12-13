// Animation au scroll
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('section').forEach(section => {
    section.style.opacity = '0';
    section.style.transform = 'translateY(24px)';
    section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(section);
  });
}

// Boutons "Commander" (démo)
document.querySelectorAll('.btn-commander').forEach(btn => {
  btn.addEventListener('click', () => {
    alert('Démo : WhatsApp s\'ouvrirait avec « Bonjour, je veux commander ce produit »');
  });
});
