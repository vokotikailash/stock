// ===== Particle Background =====
const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');
let particles = [];
let animFrame;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function createParticles() {
  particles = [];
  const count = Math.floor((canvas.width * canvas.height) / 18000);
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      radius: Math.random() * 1.5 + 0.5,
      opacity: Math.random() * 0.4 + 0.1,
    });
  }
}

function drawParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;

    if (p.x < 0) p.x = canvas.width;
    if (p.x > canvas.width) p.x = 0;
    if (p.y < 0) p.y = canvas.height;
    if (p.y > canvas.height) p.y = 0;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(99, 102, 241, ${p.opacity})`;
    ctx.fill();
  }

  // Draw connections
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x;
      const dy = particles[i].y - particles[j].y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 120) {
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = `rgba(99, 102, 241, ${0.06 * (1 - dist / 120)})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  }

  animFrame = requestAnimationFrame(drawParticles);
}

resizeCanvas();
createParticles();
drawParticles();

window.addEventListener('resize', () => {
  resizeCanvas();
  createParticles();
});

// ===== Navbar Scroll Effect =====
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 40) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// ===== Mobile Toggle =====
const mobileToggle = document.getElementById('mobileToggle');
const navLinks = document.querySelector('.nav-links');

mobileToggle.addEventListener('click', () => {
  navLinks.classList.toggle('active');
  const spans = mobileToggle.querySelectorAll('span');
  if (navLinks.classList.contains('active')) {
    spans[0].style.transform = 'rotate(45deg) translateY(7px)';
    spans[1].style.opacity = '0';
    spans[2].style.transform = 'rotate(-45deg) translateY(-7px)';
  } else {
    spans[0].style.transform = '';
    spans[1].style.opacity = '1';
    spans[2].style.transform = '';
  }
});

// ===== Scroll Reveal (Intersection Observer) =====
const revealElements = document.querySelectorAll(
  '.feature-card, .stat-item, .stat-block, .about-content, .about-visual, .obj-card, .prob-card, .comparison-wrapper, ' +
  '.reveal-el, .model-card, .model-comparison, .features-table-wrap, .derived-section, ' +
  '.category-header, .tech-card, .arch-flow'
);

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
);

revealElements.forEach((el) => revealObserver.observe(el));

// ===== Animated Counter =====
function animateCounter(el) {
  const target = parseInt(el.getAttribute('data-target'), 10);
  const duration = 2000;
  const start = performance.now();

  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // Ease out cubic
    const ease = 1 - Math.pow(1 - progress, 3);
    const current = Math.floor(ease * target);

    if (target >= 1000000) {
      el.textContent = (current / 1000000).toFixed(1) + 'M';
    } else if (target >= 1000) {
      el.textContent = (current / 1000).toFixed(current >= target ? 0 : 1) + 'K';
    } else {
      el.textContent = current;
    }

    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      // Set final value
      if (target >= 1000000) {
        el.textContent = (target / 1000000).toFixed(1) + 'M';
      } else if (target >= 1000) {
        el.textContent = (target / 1000).toFixed(0) + 'K';
      } else {
        el.textContent = target;
      }
    }
  }

  requestAnimationFrame(update);
}

const counterElements = document.querySelectorAll('.stat-value[data-target]');
const counterObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.5 }
);

counterElements.forEach((el) => counterObserver.observe(el));

// ===== Smooth scroll for anchor links =====
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const href = anchor.getAttribute('href');
    if (href === '#') return;
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      // Close mobile menu if open
      if (navLinks.classList.contains('active')) {
        mobileToggle.click();
      }
    }
  });
});




// ===== Swipe to Open/Close Sidebar =====
(function() {
  let touchStartX = 0;
  let touchEndX = 0;
  
  const navbarBlock = document.getElementById('navbar');
  const globalToggle = document.querySelector('.global-toggle');
  const navLinks = document.querySelector('.nav-links');
  
  // Set the "yellow zone" trigger width (within 50px of the left edge)
  const edgeThreshold = 50; 
  
  document.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  document.addEventListener('touchend', e => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, { passive: true });

  function handleSwipe() {
    const swipeDistance = touchEndX - touchStartX;
    const minSwipeDistance = 50; // Minimum distance to be considered a swipe
    
    // Swipe Right -> Open Sidebar
    if (swipeDistance > minSwipeDistance) {
      // Only open if the swipe started near the left edge (the "yellow zone")
      if (touchStartX <= edgeThreshold) {
        navbarBlock.classList.add('expanded');
        if (globalToggle) globalToggle.classList.add('active');
        if (navLinks) navLinks.classList.add('active'); // For mobile compat
      }
    }
    
    // Swipe Left -> Close Sidebar
    if (swipeDistance < -minSwipeDistance) {
      // Only close if it's currently open
      if (navbarBlock.classList.contains('expanded') || (navLinks && navLinks.classList.contains('active'))) {
        navbarBlock.classList.remove('expanded');
        if (globalToggle) globalToggle.classList.remove('active');
        if (navLinks) navLinks.classList.remove('active');
      }
    }
  }
})();
// ============================================
// SIDEBAR TOGGLE - NO BUTTONS IMPLEMENTATION
// ============================================
(function() {
    // Dynamically inject the UI trigger elements
    const uiElements = `
        <div class="hover-trigger" id="hoverTrigger"></div>
        <div class="edge-glow"></div>
        <div class="swipe-hint" id="swipeHint">👉</div>
        <div class="overlay" id="overlay"></div>
    `;
    document.body.insertAdjacentHTML('afterbegin', uiElements);

    const sidebar = document.getElementById('navbar');
    const overlay = document.getElementById('overlay');
    const hoverTrigger = document.getElementById('hoverTrigger');
    const swipeHint = document.getElementById('swipeHint');
    const navItems = document.querySelectorAll('.nav-links a');

    let isOpen = false;
    let hoverTimeout = null;
    let touchStartX = 0;

    // Toggle sidebar function
    function toggleSidebar(open) {
        isOpen = open;
        sidebar.classList.toggle('expanded', open);
        overlay.classList.toggle('active', open);
        if (swipeHint) swipeHint.style.opacity = open ? '0' : '0.4';
    }

    // 1. HOVER TO OPEN (Desktop)
    hoverTrigger.addEventListener('mouseenter', () => {
        if (!isOpen) {
            hoverTimeout = setTimeout(() => {
                toggleSidebar(true);
            }, 250);
        }
    });

    hoverTrigger.addEventListener('mouseleave', () => {
        clearTimeout(hoverTimeout);
    });

    hoverTrigger.addEventListener('click', () => {
        toggleSidebar(!isOpen);
    });

    // 2. CLICK OUTSIDE TO CLOSE
    overlay.addEventListener('click', () => toggleSidebar(false));

    // 3. KEYBOARD SHORTCUTS
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') toggleSidebar(false);
        if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey) {
            toggleSidebar(!isOpen);
        }
    });

    // 4. SWIPE GESTURES
    document.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
        const deltaX = e.touches[0].clientX - touchStartX;
        if (touchStartX < 50 && deltaX > 80 && !isOpen) toggleSidebar(true);
        if (isOpen && deltaX < -80) toggleSidebar(false);
    }, { passive: true });

    // 5. AUTO-CLOSE ON NAVIGATION
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            setTimeout(() => toggleSidebar(false), 300);
        });
    });

    // 6. PROXIMITY DETECTION
    let proximityTimeout = null;
    document.addEventListener('mousemove', (e) => {
        clearTimeout(proximityTimeout);
        if (!isOpen && e.clientX < 10) {
            proximityTimeout = setTimeout(() => toggleSidebar(true), 600);
        }
    });

    hoverTrigger.addEventListener('contextmenu', (e) => e.preventDefault());
})();
