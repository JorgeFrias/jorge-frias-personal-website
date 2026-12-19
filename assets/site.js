(function () {
  // Photo carousel: prev/next page the strip (buttons show only on mouse devices; touch swipes).
  document.querySelectorAll('.carousel').forEach(function (c) {
    var s = c.querySelector('.car-strip'), prev = c.querySelector('.car-prev'), next = c.querySelector('.car-next');
    if (!s || !prev || !next) return;
    var upd = function () { prev.disabled = s.scrollLeft < 2; next.disabled = s.scrollLeft + s.clientWidth > s.scrollWidth - 2; };
    prev.addEventListener('click', function () { s.scrollBy({ left: -s.clientWidth * 0.8 }); });
    next.addEventListener('click', function () { s.scrollBy({ left: s.clientWidth * 0.8 }); });
    s.addEventListener('scroll', upd, { passive: true });
    addEventListener('resize', upd);
    addEventListener('load', upd);
    upd();
  });

  // Reveal sections below the fold as they scroll in. Nothing is hidden without JS or under reduced motion.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.sec > *, .works > li, .close-in').forEach(function (n) {
    if (n.getBoundingClientRect().top < innerHeight) return; // already visible: never hide it
    n.classList.add('rv');
    io.observe(n);
  });
})();
