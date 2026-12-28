import os
import subprocess

DIR = "/Users/macbookpro/Documents/项目/linkedin-connect-ext/icon-concepts"

# Refined Concept 2: Executive Radar (更强烈的视觉冲击力、高辨识度同心声纳与金标)
svg2_refined = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg2" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
    <linearGradient id="sweepGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.6" />
      <stop offset="80%" stop-color="#0284C7" stop-opacity="0.05" />
      <stop offset="100%" stop-color="#0284C7" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFBEB" />
      <stop offset="30%" stop-color="#FDE047" />
      <stop offset="70%" stop-color="#F59E0B" />
      <stop offset="100%" stop-color="#B45309" />
    </linearGradient>
    <filter id="radarGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="16" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
    <filter id="goldGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="14" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Squircle Base -->
  <rect width="512" height="512" rx="116" fill="url(#bg2)" stroke="#1E293B" stroke-width="3" />

  <!-- Center Ambient Pulse -->
  <circle cx="256" cy="256" r="160" fill="#0284C7" opacity="0.12" filter="url(#radarGlow)" />

  <!-- Thick Concentric Radar Wave Rings -->
  <circle cx="256" cy="256" r="176" fill="none" stroke="#1E3A8A" stroke-width="4" stroke-dasharray="8 8" opacity="0.5" />
  <circle cx="256" cy="256" r="132" fill="none" stroke="#2563EB" stroke-width="6" opacity="0.65" />
  <circle cx="256" cy="256" r="84" fill="none" stroke="#38BDF8" stroke-width="7" opacity="0.8" />
  
  <!-- Radar Sweep Cone -->
  <path d="M 256,256 L 396,116 A 198,198 0 0,0 256,58 Z" fill="url(#sweepGrad)" opacity="0.9" />

  <!-- Center Core Pulsing Transmitter -->
  <circle cx="256" cy="256" r="32" fill="#0F172A" stroke="#38BDF8" stroke-width="6" />
  <circle cx="256" cy="256" r="12" fill="#FFFFFF" filter="url(#radarGlow)" />

  <!-- Signal Locking Line -->
  <line x1="256" y1="256" x2="355" y2="157" stroke="#FBBF24" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 6" />

  <!-- Target Acquisition Gold Diamond (The Executive Target) -->
  <g filter="url(#goldGlow)" transform="translate(355, 157)">
    <!-- Pulse Rings -->
    <circle cx="0" cy="0" r="28" fill="none" stroke="#F59E0B" stroke-width="3" opacity="0.5" />
    <!-- Solid Diamond -->
    <polygon points="0,-22 22,0 0,22 -22,0" fill="url(#goldGrad)" />
    <!-- Center white pinpoint -->
    <circle cx="0" cy="0" r="5" fill="#FFFFFF" />
  </g>
</svg>"""

# Refined Concept 4: Apex Monogram (高端深邃深蓝底，丝滑几何缎带顶峰握手，如国际顶尖咨询/投行级图标)
svg4_refined = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg4" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0A192F" />
      <stop offset="100%" stop-color="#020C1B" />
    </linearGradient>
    <linearGradient id="ribbonA" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#0284C7" />
    </linearGradient>
    <linearGradient id="ribbonB" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#818CF8" />
      <stop offset="100%" stop-color="#4F46E5" />
    </linearGradient>
    <linearGradient id="crownGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047" />
      <stop offset="100%" stop-color="#D97706" />
    </linearGradient>
    <filter id="shadow4" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#000000" flood-opacity="0.6" />
    </filter>
    <filter id="glowGoldApex" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="12" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Squircle Base -->
  <rect width="512" height="512" rx="116" fill="url(#bg4)" stroke="#1E293B" stroke-width="3" />

  <!-- Ambient Light -->
  <circle cx="256" cy="220" r="140" fill="#0284C7" opacity="0.16" />

  <!-- Monogram Ribbons Form 'A' / Handshake Arch -->
  <g filter="url(#shadow4)">
    <!-- Left Ascending Pillar (TeleAI) -->
    <path d="M 140,365 C 145,260 200,180 256,150 C 235,195 210,250 205,365 Z" 
          fill="url(#ribbonA)" />

    <!-- Right Ascending Pillar (Global Executive) -->
    <path d="M 372,365 C 367,260 312,180 256,150 C 277,195 302,250 307,365 Z" 
          fill="url(#ribbonB)" />

    <!-- Horizontal Bridge (Handshake / Connection bar) -->
    <rect x="180" y="270" width="152" height="36" rx="18" fill="#FFFFFF" opacity="0.95" />
    <rect x="220" y="270" width="72" height="36" rx="18" fill="#E2E8F0" />

    <!-- Apex Synergy Crown Diamond -->
    <g filter="url(#glowGoldApex)" transform="translate(256, 125)">
      <polygon points="0,-24 20,0 0,24 -20,0" fill="url(#crownGrad)" />
      <circle cx="0" cy="0" r="5" fill="#FFFFFF" />
    </g>
  </g>
</svg>"""

for filename, content in [("concept2-executive-radar.svg", svg2_refined), ("concept4-apex-handshake.svg", svg4_refined)]:
    filepath = os.path.join(DIR, filename)
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content.strip())
    target_png = os.path.join(DIR, filename.replace(".svg", ".png"))
    cmd = ["qlmanage", "-t", "-s", "512", "-o", DIR, filepath]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    png_expected = filepath + ".png"
    if os.path.exists(png_expected):
        os.rename(png_expected, target_png)
        print(f"Updated {target_png}")
