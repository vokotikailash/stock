import os
import re

html_files = [f for f in os.listdir('.') if f.endswith('.html')]

for f in html_files:
    with open(f, 'r', encoding='utf-8') as file:
        content = file.read()
    
    def remove_svg_from_footer(match):
        footer_html = match.group(0)
        # remove the svg tags specific to the navbar that were injected: <svg class="nav-icon" ...</svg>[space]
        clean_footer = re.sub(r'<svg class="nav-icon"[\s\S]*?</svg>\s*', '', footer_html)
        return clean_footer

    new_content = re.sub(r'<footer class="footer">[\s\S]*?</footer>', remove_svg_from_footer, content)
    
    if new_content != content:
        with open(f, 'w', encoding='utf-8') as file:
            file.write(new_content)
        print(f"Fixed footer in {f}")
    else:
        print(f"No changes needed for {f}")
