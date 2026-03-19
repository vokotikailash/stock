import codecs

js_append = """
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
"""

with codecs.open('script.js', 'r', 'utf-8') as f:
    js_content = f.read()

if 'Swipe to Open/Close Sidebar' not in js_content:
    with codecs.open('script.js', 'a', 'utf-8') as f:
        f.write("\n" + js_append)
    print("Appended JS to script.js")
else:
    print("JS already appended")
