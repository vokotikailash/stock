import codecs
import time

css_append = """
/* ===== Desktop Sidebar Collapse Enhancements ===== */
@media (min-width: 769px) {
  body {
    margin-left: 0 !important;
  }
  .navbar {
    transform: translateX(-100%);
  }
  .navbar.expanded {
    transform: translateX(0);
    box-shadow: 4px 0 24px rgba(0, 0, 0, 0.4);
  }
  .top-ticker {
    left: 0 !important;
    width: 100% !important;
  }
}

/* Global desktop toggle button */
.global-toggle {
  display: flex;
  position: fixed;
  top: 15px;
  left: 20px;
  z-index: 1005;
  flex-direction: column;
  gap: 5px;
  background: rgba(10, 10, 15, 0.85);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  cursor: pointer;
  padding: 10px;
}
.global-toggle span {
  width: 24px;
  height: 2px;
  background: var(--text-primary);
  border-radius: 2px;
  transition: var(--transition-fast);
}
.global-toggle.active span:nth-child(1) {
  transform: translateY(7px) rotate(45deg);
}
.global-toggle.active span:nth-child(2) {
  opacity: 0;
}
.global-toggle.active span:nth-child(3) {
  transform: translateY(-7px) rotate(-45deg);
}

@media (max-width: 768px) {
  .global-toggle {
    display: none !important;
  }
}
"""

js_append = """
// ===== Desktop Global Toggle =====
(function() {
  const globalToggle = document.createElement('button');
  globalToggle.className = 'global-toggle';
  globalToggle.setAttribute('aria-label', 'Toggle Sidebar');
  globalToggle.innerHTML = '<span></span><span></span><span></span>';
  document.body.appendChild(globalToggle);

  const navbarBlock = document.getElementById('navbar');

  globalToggle.addEventListener('click', () => {
    navbarBlock.classList.toggle('expanded');
    globalToggle.classList.toggle('active');
  });

  // Close sidebar on outside click on desktop
  document.addEventListener('click', (e) => {
    if (window.innerWidth > 768) {
      if (!navbarBlock.contains(e.target) && !globalToggle.contains(e.target) && navbarBlock.classList.contains('expanded')) {
        navbarBlock.classList.remove('expanded');
        globalToggle.classList.remove('active');
      }
    }
  });
})();
"""

# Only append if not already there to make it idempotent
with codecs.open('style.css', 'r', 'utf-8') as f:
    css_content = f.read()

if '.global-toggle' not in css_content:
    with codecs.open('style.css', 'a', 'utf-8') as f:
        f.write(css_append)
    print("Appended CSS to style.css")
else:
    print("CSS already appended")

with codecs.open('script.js', 'r', 'utf-8') as f:
    js_content = f.read()

if 'Desktop Global Toggle' not in js_content:
    with codecs.open('script.js', 'a', 'utf-8') as f:
        f.write(js_append)
    print("Appended JS to script.js")
else:
    print("JS already appended")
