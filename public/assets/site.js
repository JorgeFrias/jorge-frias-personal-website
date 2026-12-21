(function () {
  // Arrow paging for scroll strips: a slow ease-in-out glide (native smooth scroll is quick and can't be tuned).
  // It lands on an item's snap point, with snapping off while it moves, so nothing jumps at the end.
  window.glide = function (s, dir) {
    var from = s.scrollLeft, want = from + dir * s.clientWidth * 0.8, max = s.scrollWidth - s.clientWidth, to = dir > 0 ? max : 0;
    // snap line: where the first item sits at scroll 0 (strips pad their start to match their scroll-padding)
    var left = s.firstElementChild.getBoundingClientRect().left + from;
    Array.prototype.forEach.call(s.children, function (c) {
      var x = Math.min(max, Math.max(0, from + c.getBoundingClientRect().left - left));
      if (dir * (x - from) > 1 && Math.abs(x - want) < Math.abs(to - want)) to = x;
    });
    var d = to - from, t0 = performance.now(), ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 750;
    if (!d) return;
    s.style.scrollSnapType = 'none'; s.style.scrollBehavior = 'auto';
    (function step(now) {
      var p = ms ? Math.min(1, (now - t0) / ms) : 1;
      s.scrollLeft = from + d * (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
      if (p < 1) requestAnimationFrame(step); else { s.style.scrollSnapType = ''; s.style.scrollBehavior = ''; }
    })(t0);
  };

  // Photo carousel: prev/next page the strip (buttons show only on mouse devices; touch swipes).
  document.querySelectorAll('.carousel').forEach(function (c) {
    var s = c.querySelector('.car-strip'), prev = c.querySelector('.car-prev'), next = c.querySelector('.car-next');
    if (!s || !prev || !next) return;
    var upd = function () { prev.disabled = s.scrollLeft < 2; next.disabled = s.scrollLeft + s.clientWidth > s.scrollWidth - 2; };
    prev.addEventListener('click', function () { glide(s, -1); });
    next.addEventListener('click', function () { glide(s, 1); });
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
  document.querySelectorAll('.sec > *, .close-in').forEach(function (n) {
    if (n.getBoundingClientRect().top < innerHeight) return; // already visible: never hide it
    n.classList.add('rv');
    io.observe(n);
  });
})();
