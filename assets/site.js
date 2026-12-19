// Reveal sections below the fold as they scroll in. Nothing is hidden without JS or under reduced motion.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.sec > *, .works > li, .photos > figure, .close-in').forEach(function (n) {
    if (n.getBoundingClientRect().top < innerHeight) return; // already visible: never hide it
    var p = n.parentElement;
    if (p.classList.contains('photos')) n.style.setProperty('--d', (Array.prototype.indexOf.call(p.children, n) % 3) * 80 + 'ms');
    n.classList.add('rv');
    io.observe(n);
  });
})();
