import codecs
import re

# Read CSS
with codecs.open('style.css', 'r', 'utf-8') as f:
    css = f.read()

# Read JS
with codecs.open('script.js', 'r', 'utf-8') as f:
    js = f.read()

# 1. Clean up CSS
# Remove .global-toggle CSS
css = re.sub(r'/\* Global desktop toggle button \*/[\s\S]*?@media \(max-width: 768px\) {\s*\.global-toggle {\s*display: none !important;\s*}\s*}', '', css)

# We want to keep the .navbar.expanded and body margin-left: 0 from the previous step.
# Now append the new styles:
new_css = """
/* ============================================
   LEFT SIDEBAR - NO BUTTON IMPLEMENTATION
   ============================================ */

/* Invisible hover trigger zone - NO BUTTON! */
.hover-trigger {
    position: fixed;
    left: 0;
    top: 0;
    width: 40px;
    height: 100vh;
    z-index: 999;
    cursor: pointer;
}

/* Visual edge indicator */
.edge-glow {
    position: fixed;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 6px;
    height: 120px;
    background: linear-gradient(to right, rgba(251, 191, 36, 0.7), transparent);
    border-radius: 0 4px 4px 0;
    pointer-events: none;
    z-index: 998;
    transition: all 0.3s ease;
    opacity: 0.6;
}

.hover-trigger:hover ~ .edge-glow {
    width: 10px;
    opacity: 1;
    box-shadow: 0 0 20px rgba(251, 191, 36, 0.5);
}

/* Mobile swipe hint */
.swipe-hint {
    position: fixed;
    left: 15px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 32px;
    opacity: 0.4;
    pointer-events: none;
    z-index: 997;
    animation: bounceHint 2s ease-in-out infinite;
    transition: opacity 0.3s ease;
}

@keyframes bounceHint {
    0%, 100% { transform: translateY(-50%) translateX(0); opacity: 0.4; }
    50% { transform: translateY(-50%) translateX(12px); opacity: 0.7; }
}

/* Overlay for click-outside-to-close */
.overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.6);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.3s ease;
    z-index: 995;
}

.overlay.active {
    opacity: 1;
    pointer-events: all;
}

@media (min-width: 769px) {
    .swipe-hint {
        display: none;
    }
}
"""

# Only append if not already there
if 'LEFT SIDEBAR - NO BUTTON IMPLEMENTATION' not in css:
    css += new_css

# 2. Clean up JS
# Remove old Global Toggle
js = re.sub(r'// ===== Desktop Global Toggle =====[\s\S]*?\}\);[\s\n]*\}\)\(\);', '', js)
# Remove old Swipe logic
js = re.sub(r'// ===== Swipe to Open/Close Sidebar =====[\s\S]*?\}\);[\s\n]*\}\)\(\);', '', js)

# Fallback basic sub if first regex fails
if '// ===== Swipe to Open/Close Sidebar =====' in js:
  js = js[:js.find('// ===== Desktop Global Toggle =====')]

new_js = """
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
"""

if 'SIDEBAR TOGGLE - NO BUTTONS IMPLEMENTATION' not in js:
    js += new_js

with codecs.open('style.css', 'w', 'utf-8') as f:
    f.write(css)

with codecs.open('script.js', 'w', 'utf-8') as f:
    f.write(js)

print("Applied no-button sidebar patch!")
