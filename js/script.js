// ============ Live network background ============
// A quiet, always-on canvas behind every page: drifting nodes link up like
// an active call network, with the occasional "connecting" pulse ring —
// a small signature touch tying the visuals back to what TopDial does.
(function initBgNetwork(){
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduceMotion) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'bg-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);

  const ctx = canvas.getContext('2d');
  const GREEN = '111,225,59';
  const SILVER = '201,210,203';
  const LINK_DIST = 150;

  let w = 0, h = 0, dpr = 1;
  let particles = [];
  let pulses = [];
  let pulseTimer = null;
  let rafId = null;

  function buildParticles(){
    const density = 11000; // higher = fewer, calmer particles
    const count = Math.min(85, Math.max(26, Math.round((w * h) / density)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      r: 1 + Math.random() * 1.6
    }));
  }

  function resize(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildParticles();
  }

  function scheduleNextPulse(){
    pulseTimer = setTimeout(() => {
      pulses.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0,
        max: 90 + Math.random() * 100,
        alpha: 0.45
      });
      scheduleNextPulse();
    }, 2600 + Math.random() * 3400);
  }

  function step(){
    ctx.clearRect(0, 0, w, h);

    for(let i = 0; i < particles.length; i++){
      const p = particles[i];
      p.x += p.vx; p.y += p.vy;
      if(p.x < 0 || p.x > w) p.vx *= -1;
      if(p.y < 0 || p.y > h) p.vy *= -1;

      for(let j = i + 1; j < particles.length; j++){
        const q = particles[j];
        const dx = p.x - q.x, dy = p.y - q.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if(dist < LINK_DIST){
          const alpha = (1 - dist / LINK_DIST) * 0.16;
          ctx.strokeStyle = `rgba(${GREEN},${alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
    }

    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${SILVER},0.32)`;
      ctx.fill();
    });

    pulses = pulses.filter(pl => pl.alpha > 0.01);
    pulses.forEach(pl => {
      pl.r += 0.55;
      pl.alpha = 0.45 * (1 - pl.r / pl.max);
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${GREEN},${Math.max(pl.alpha, 0)})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });

    rafId = requestAnimationFrame(step);
  }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if(document.hidden){
      cancelAnimationFrame(rafId);
      clearTimeout(pulseTimer);
    } else {
      scheduleNextPulse();
      step();
    }
  });

  resize();
  scheduleNextPulse();
  step();
})();

// ============ Scroll progress bar + navbar state + back-to-top ============
// One shared scroll listener drives all three so we're not stacking handlers.
(function initScrollProgress(){
  const bar = document.createElement('div');
  bar.id = 'scroll-progress';

  const topBtn = document.createElement('button');
  topBtn.id = 'back-to-top';
  topBtn.setAttribute('aria-label', 'Back to top');
  topBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>';
  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  document.addEventListener('DOMContentLoaded', () => {
    document.body.appendChild(bar);
    document.body.appendChild(topBtn);
  });

  const navbar = () => document.querySelector('.navbar');
  let nav = null;

  const update = () => {
    if(!nav) nav = navbar();
    const h = document.documentElement;
    const scrolled = h.scrollTop || document.body.scrollTop;
    const max = (h.scrollHeight || document.body.scrollHeight) - h.clientHeight;
    const pct = max > 0 ? (scrolled / max) * 100 : 0;
    bar.style.width = pct + '%';

    if(nav) nav.classList.toggle('scrolled', scrolled > 8);
    topBtn.classList.toggle('show', scrolled > 420);
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
})();

// ============ Smooth fade-out on internal navigation ============
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if(!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:') || a.target === '_blank') return;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      document.body.classList.add('page-leaving');
      setTimeout(() => { window.location.href = href; }, 260);
    });
  });
});

// ============ Spotlight cursor glow on cards & dashboard ============
document.addEventListener('DOMContentLoaded', () => {
  const spotEls = document.querySelectorAll('.card, .sample-card, .dash-mock, .audience-card');
  spotEls.forEach(el => {
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * 100;
      const my = ((e.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty('--mx', mx + '%');
      el.style.setProperty('--my', my + '%');
    });
  });
});

// ============ Button ripple effect ============
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', function(e){
      const rect = this.getBoundingClientRect();
      const ripple = document.createElement('span');
      const size = Math.max(rect.width, rect.height);
      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
      this.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  });
});

// ============ Mobile nav toggle ============
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if(toggle && links){
    toggle.addEventListener('click', () => {
      links.classList.toggle('open');
      toggle.textContent = links.classList.contains('open') ? '✕' : '☰';
    });
  }

  // ============ Waveform bars (random heights, width-aware so it never overflows on phones) ============
  document.querySelectorAll('.waveform').forEach(wf => {
    const barWidth = 6, gap = 5;
    const available = wf.clientWidth || wf.getBoundingClientRect().width || 300;
    const bars = Math.max(10, Math.min(28, Math.floor((available + gap) / (barWidth + gap))));
    for(let i=0;i<bars;i++){
      const span = document.createElement('span');
      const h = 20 + Math.random()*100;
      span.style.height = h + 'px';
      span.style.animationDelay = (Math.random()*1.2).toFixed(2) + 's';
      span.style.animationDuration = (0.9 + Math.random()*0.8).toFixed(2) + 's';
      wf.appendChild(span);
    }
  });

  // ============ Scroll reveal ============
  const revealEls = document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if(e.isIntersecting){
          e.target.classList.add('visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('visible'));
  }

  // ============ Animated counters (hero stats) ============
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseInt(el.getAttribute('data-count'), 10);
    const suffix = el.getAttribute('data-suffix') || '';
    let started = false;
    const run = () => {
      if(started) return;
      started = true;
      let current = 0;
      const step = Math.max(1, Math.round(target/60));
      const iv = setInterval(() => {
        current += step;
        if(current >= target){ current = target; clearInterval(iv); }
        el.textContent = current + suffix;
      }, 20);
    };
    if('IntersectionObserver' in window){
      const io2 = new IntersectionObserver((entries) => {
        entries.forEach(e => { if(e.isIntersecting) run(); });
      }, { threshold: 0.4 });
      io2.observe(el);
    } else {
      run();
    }
  });

  // ============ FAQ accordion ============
  document.querySelectorAll('.faq-item').forEach(item => {
    const q = item.querySelector('.faq-q');
    const a = item.querySelector('.faq-a');
    if(!q || !a) return;
    q.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(other => {
        if(other !== item){
          other.classList.remove('open');
          other.querySelector('.faq-a').style.maxHeight = null;
        }
      });
      if(isOpen){
        item.classList.remove('open');
        a.style.maxHeight = null;
      } else {
        item.classList.add('open');
        a.style.maxHeight = a.scrollHeight + 'px';
      }
    });
  });

  // ============ Contact form (front-end only demo + light validation) ============
  const form = document.querySelector('#contact-form');
  if(form){
    const nameInput = form.querySelector('#name');
    const emailInput = form.querySelector('#email');
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const markField = (input, ok) => {
      if(!input) return;
      input.style.borderColor = ok ? '' : '#e57373';
      input.style.boxShadow = ok ? '' : '0 0 0 3px rgba(229,115,115,.14)';
    };

    [nameInput, emailInput].forEach(input => {
      if(!input) return;
      input.addEventListener('input', () => markField(input, true));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameOk = !!nameInput?.value.trim();
      const emailOk = emailRe.test(emailInput?.value.trim() || '');
      markField(nameInput, nameOk);
      markField(emailInput, emailOk);

      if(!nameOk || !emailOk){
        (nameOk ? emailInput : nameInput)?.focus();
        return;
      }

      form.style.display = 'none';
      const success = document.querySelector('.form-success');
      if(success) success.classList.add('show');
    });
  }

  // ============ Affiliate referral link generator ============
  const affForm = document.querySelector('#affiliate-form');
  if(affForm){
    affForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.querySelector('#affiliate-email');
      const email = emailInput.value.trim();
      if(!email) return;
      const ref = btoa(email.toLowerCase()).replace(/=+$/, '').slice(0, 10);
      const link = `${window.location.origin}${window.location.pathname.replace('affiliate.html','')}?ref=${ref}`;
      const linkInput = document.querySelector('#affiliate-link');
      const result = document.querySelector('#affiliate-result');
      if(linkInput) linkInput.value = link;
      if(result) result.style.display = 'block';
    });
  }
  const affCopy = document.querySelector('#affiliate-copy');
  if(affCopy){
    affCopy.addEventListener('click', () => {
      const linkInput = document.querySelector('#affiliate-link');
      if(!linkInput) return;
      linkInput.select();
      linkInput.setSelectionRange(0, 99999);
      navigator.clipboard?.writeText(linkInput.value).then(() => {
        const original = affCopy.textContent;
        affCopy.textContent = 'Copied!';
        setTimeout(() => { affCopy.textContent = original; }, 1600);
      });
    });
  }

  // ============ Call samples: play/stop + filters ============
  const playButtons = document.querySelectorAll('.btn-play');
  if(playButtons.length){
    let current = { btn: null, audio: null };

    playButtons.forEach(btn => {
      const label = btn.querySelector('.play-label');
      const icon = btn.querySelector('.play-icon');
      let audio = null;

      btn.addEventListener('click', () => {
        const isThisPlaying = btn.classList.contains('playing');

        // stop whichever sample is currently playing
        if(current.btn && current.btn !== btn){
          current.audio.pause();
          current.btn.classList.remove('playing');
          current.btn.querySelector('.play-label').textContent = 'Play Sample';
          current.btn.querySelector('.play-icon').textContent = '▷';
        }

        if(isThisPlaying){
          audio?.pause();
          btn.classList.remove('playing');
          label.textContent = 'Play Sample';
          icon.textContent = '▷';
          current = { btn: null, audio: null };
          return;
        }

        if(!audio){
          audio = new Audio(btn.getAttribute('data-audio'));
          audio.addEventListener('ended', () => {
            btn.classList.remove('playing');
            label.textContent = 'Play Sample';
            icon.textContent = '▷';
            current = { btn: null, audio: null };
          });
          audio.addEventListener('error', () => {
            label.textContent = 'Sample coming soon';
            btn.classList.remove('playing');
            icon.textContent = '▷';
          });
        }
        audio.play().catch(() => {
          label.textContent = 'Sample coming soon';
        });
        btn.classList.add('playing');
        label.textContent = 'Stop';
        icon.textContent = '■';
        current = { btn, audio };
      });
    });
  }

  const filterPills = document.querySelectorAll('.filter-pill');
  if(filterPills.length){
    filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        const filter = pill.getAttribute('data-filter');
        document.querySelectorAll('.sample-card').forEach(card => {
          const show = filter === 'all' || card.getAttribute('data-type') === filter;
          card.style.display = show ? '' : 'none';
        });
      });
    });
  }

  // ============ Active nav link by current page ============
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if(href === path || (path === '' && href === 'index.html')){
      a.classList.add('active');
    }
  });
});
