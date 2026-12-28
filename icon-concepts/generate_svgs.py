import os
import subprocess

DIR = "/Users/macbookpro/Documents/项目/linkedin-connect-ext/icon-concepts"

# 1. Concept 1: Quantum Link (双星智联 - 互联节点 + 智能星芒)
svg1 = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
    <linearGradient id="ringLeft" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0077B5" />
      <stop offset="100%" stop-color="#38BDF8" />
    </linearGradient>
    <linearGradient id="ringRight" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#818CF8" />
      <stop offset="100%" stop-color="#C084FC" />
    </linearGradient>
    <linearGradient id="starGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#BAE6FD" />
    </linearGradient>
    <filter id="glow1" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="16" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
    <filter id="starGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="12" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Squircle Base -->
  <rect width="512" height="512" rx="116" fill="url(#bg1)" stroke="#1E293B" stroke-width="3" />

  <!-- Background Ambient Glow -->
  <circle cx="256" cy="256" r="140" fill="#0284C7" opacity="0.18" filter="url(#glow1)" />
  <circle cx="256" cy="256" r="100" fill="#818CF8" opacity="0.15" filter="url(#glow1)" />

  <!-- Left Loop Node (User / TeleAI) -->
  <path d="M 210,195 C 160,195 120,225 120,270 C 120,315 160,345 210,345 C 248,345 275,325 295,295 C 275,305 245,315 210,315 C 180,315 155,295 155,270 C 155,245 180,225 210,225 C 240,225 265,240 280,260 C 265,230 240,195 210,195 Z" 
        fill="url(#ringLeft)" opacity="0.95" />

  <!-- Right Loop Node (High-level Executive) -->
  <path d="M 302,345 C 352,345 392,315 392,270 C 392,225 352,195 302,195 C 264,195 237,215 217,245 C 237,235 267,225 302,225 C 332,225 357,245 357,270 C 357,295 332,315 302,315 C 272,315 247,300 232,280 C 247,310 272,345 302,345 Z" 
        fill="url(#ringRight)" opacity="0.95" />

  <!-- Interlocking Bridge Spark -->
  <!-- 4-point AI Star at center convergence -->
  <g filter="url(#starGlow)" transform="translate(256, 270)">
    <path d="M 0,-42 C 2,-12 12,-2 42,0 C 12,2 2,12 0,42 C -2,12 -12,2 -42,0 C -12,-2 -2,-12 0,-42 Z" 
          fill="url(#starGrad)" />
    <circle cx="0" cy="0" r="6" fill="#FFFFFF" />
  </g>
  
  <!-- Subtle satellite spark -->
  <circle cx="340" cy="180" r="4" fill="#38BDF8" opacity="0.8" />
  <circle cx="170" cy="350" r="3" fill="#C084FC" opacity="0.8" />
</svg>"""

# 2. Concept 2: Executive Radar (引力雷达 - 猎手扫描与精准锁定)
svg2 = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg2" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B0F19" />
      <stop offset="100%" stop-color="#030712" />
    </linearGradient>
    <radialGradient id="radarSweep" cx="256" cy="256" r="180" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.4" />
      <stop offset="70%" stop-color="#0284C7" stop-opacity="0.1" />
      <stop offset="100%" stop-color="#0284C7" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="goldTarget" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE68A" />
      <stop offset="50%" stop-color="#F59E0B" />
      <stop offset="100%" stop-color="#D97706" />
    </linearGradient>
    <filter id="glowGold" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="10" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Squircle Base -->
  <rect width="512" height="512" rx="116" fill="url(#bg2)" stroke="#1E293B" stroke-width="3" />

  <!-- Concentric Radar Grid -->
  <circle cx="256" cy="256" r="170" fill="none" stroke="#1E3A8A" stroke-width="2" stroke-dasharray="6 6" opacity="0.6" />
  <circle cx="256" cy="256" r="120" fill="none" stroke="#2563EB" stroke-width="2.5" opacity="0.7" />
  <circle cx="256" cy="256" r="70" fill="none" stroke="#38BDF8" stroke-width="2" opacity="0.8" />
  <circle cx="256" cy="256" r="22" fill="#1E293B" stroke="#60A5FA" stroke-width="3" />

  <!-- Radar Crosshairs -->
  <line x1="256" y1="76" x2="256" y2="436" stroke="#1E293B" stroke-width="1.5" />
  <line x1="76" y1="256" x2="436" y2="256" stroke="#1E293B" stroke-width="1.5" />

  <!-- 45-degree Radar Beam Slice -->
  <path d="M 256,256 L 380,132 A 170,170 0 0,0 256,86 Z" fill="url(#radarSweep)" opacity="0.85" />

  <!-- Target Locked Node (Gold Diamond / Head of Business) -->
  <g filter="url(#glowGold)" transform="translate(345, 165)">
    <!-- Ping concentric ripple -->
    <circle cx="0" cy="0" r="24" fill="none" stroke="#F59E0B" stroke-width="2" opacity="0.6">
      <animate attributeName="r" values="10;32" dur="2s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0.8;0" dur="2s" repeatCount="indefinite"/>
    </circle>
    <!-- Solid Gold Diamond Pin -->
    <path d="M 0,-16 L 16,0 L 0,16 L -16,0 Z" fill="url(#goldTarget)" />
    <circle cx="0" cy="0" r="4" fill="#FFFFFF" />
  </g>

  <!-- Signal connection ray from center to target -->
  <line x1="256" y1="256" x2="345" y2="165" stroke="#FBBF24" stroke-width="2.5" stroke-dasharray="4 3" opacity="0.9" />
</svg>"""

# 3. Concept 3: Sonic Key (声波之钥 - Voice AI 基因 + 破冰钥匙)
svg3 = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg3" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1E1B4B" />
      <stop offset="100%" stop-color="#0F172A" />
    </linearGradient>
    <linearGradient id="barGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="barGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#818CF8" />
      <stop offset="100%" stop-color="#4F46E5" />
    </linearGradient>
    <linearGradient id="barGrad3" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F472B6" />
      <stop offset="100%" stop-color="#9333EA" />
    </linearGradient>
    <linearGradient id="keyRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#A855F7" />
    </linearGradient>
    <filter id="glow3" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="14" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Squircle Base -->
  <rect width="512" height="512" rx="116" fill="url(#bg3)" stroke="#312E81" stroke-width="3" />

  <!-- Ambient Voice Aura -->
  <circle cx="256" cy="256" r="130" fill="#6366F1" opacity="0.15" filter="url(#glow3)" />

  <!-- Upper Key Bow / Modern Connection Ring -->
  <g transform="translate(256, 175)">
    <circle cx="0" cy="0" r="56" fill="none" stroke="url(#keyRingGrad)" stroke-width="18" />
    <circle cx="0" cy="0" r="20" fill="#0F172A" stroke="#38BDF8" stroke-width="4" />
    <!-- AI Spark in Key center -->
    <circle cx="0" cy="0" r="8" fill="#FFFFFF" filter="url(#glow3)" />
  </g>

  <!-- Downward Key Shaft morphing into Equalizer Voice Waves -->
  <!-- Center Main Bar -->
  <rect x="247" y="225" width="18" height="175" rx="9" fill="url(#barGrad2)" />

  <!-- Flanking Harmonic Wave Bars (The Key Bits / Cut Teeth) -->
  <rect x="215" y="260" width="16" height="110" rx="8" fill="url(#barGrad1)" />
  <rect x="183" y="295" width="16" height="55" rx="8" fill="url(#barGrad1)" opacity="0.75" />
  
  <rect x="281" y="250" width="16" height="135" rx="8" fill="url(#barGrad3)" />
  <rect x="313" y="280" width="16" height="85" rx="8" fill="url(#barGrad3)" opacity="0.85" />
  <rect x="345" y="305" width="16" height="40" rx="8" fill="url(#barGrad3)" opacity="0.5" />
</svg>"""

# 4. Concept 4: Apex Handshake (顶峰共鸣 - 商业对等 & 领袖握手)
svg4 = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg4" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0284C7" />
      <stop offset="100%" stop-color="#0369A1" />
    </linearGradient>
    <linearGradient id="ribbonLeft" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#E0F2FE" />
    </linearGradient>
    <linearGradient id="ribbonRight" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#0284C7" />
    </linearGradient>
    <linearGradient id="goldJoint" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047" />
      <stop offset="100%" stop-color="#EAB308" />
    </linearGradient>
    <filter id="shadow4" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#000000" flood-opacity="0.35" />
    </filter>
  </defs>

  <!-- Squircle Base (LinkedIn Rich Cobalt) -->
  <rect width="512" height="512" rx="116" fill="url(#bg4)" stroke="#38BDF8" stroke-width="2" stroke-opacity="0.3" />

  <!-- Apex Architectural Monogram Structure -->
  <g filter="url(#shadow4)">
    <!-- Left Hand / Arch Rising Up -->
    <path d="M 140,360 C 140,290 190,210 256,155 C 240,210 205,270 205,330 L 140,360 Z" 
          fill="url(#ribbonLeft)" />

    <!-- Right Hand / Arch Interlocking at Peak -->
    <path d="M 372,360 C 372,290 322,210 256,155 C 272,210 307,270 307,330 L 372,360 Z" 
          fill="url(#ribbonRight)" opacity="0.95" />

    <!-- Overlapping Clasp / Handshake node in center -->
    <path d="M 215,265 C 235,245 277,245 297,265 C 305,273 300,285 285,285 L 227,285 C 212,285 207,273 215,265 Z" 
          fill="#FFFFFF" />

    <!-- Peak Diamond Crown (Apex Synergy) -->
    <polygon points="256,115 282,152 256,170 230,152" fill="url(#goldJoint)" />
    <circle cx="256" cy="145" r="4" fill="#FFFFFF" />
  </g>
</svg>"""

# 5. Concept 5: Origami Spark (智信信使 - 极速破冰与高维信函)
svg5 = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg5" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
    <linearGradient id="wingTop" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#E2E8F0" />
    </linearGradient>
    <linearGradient id="wingBottom" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#94A3B8" />
      <stop offset="100%" stop-color="#64748B" />
    </linearGradient>
    <linearGradient id="trailGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0284C7" stop-opacity="0" />
      <stop offset="60%" stop-color="#38BDF8" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#67E8F9" stop-opacity="0.9" />
    </linearGradient>
    <filter id="planeShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="-8" dy="16" stdDeviation="18" flood-color="#000000" flood-opacity="0.5" />
    </filter>
    <filter id="glow5" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="12" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Squircle Base -->
  <rect width="512" height="512" rx="116" fill="url(#bg5)" stroke="#334155" stroke-width="2" />

  <!-- Supersonic Light Trail of Intelligence -->
  <path d="M 120,380 C 170,360 210,320 270,250" stroke="url(#trailGrad)" stroke-width="12" stroke-linecap="round" fill="none" />
  <path d="M 90,410 C 150,390 190,360 250,300" stroke="#818CF8" stroke-width="4" stroke-dasharray="6 6" opacity="0.6" fill="none" />

  <!-- High-Tech Origami Paper Plane -->
  <g filter="url(#planeShadow)">
    <!-- Main Left/Top Wing (Illuminated Facet) -->
    <polygon points="380,130 150,260 270,285" fill="url(#wingTop)" />

    <!-- Center Fold Crease -->
    <polygon points="380,130 270,285 260,350" fill="url(#wingBottom)" />

    <!-- Right Wing Underside Facet (Tech Teal Accent) -->
    <polygon points="380,130 260,350 340,310" fill="#0284C7" opacity="0.9" />

    <!-- Plane Nose AI Spark -->
    <circle cx="380" cy="130" r="14" fill="#38BDF8" opacity="0.5" filter="url(#glow5)" />
    <circle cx="380" cy="130" r="5" fill="#FFFFFF" />
  </g>

  <!-- Floating Connection Sparks -->
  <circle cx="160" cy="160" r="3" fill="#38BDF8" opacity="0.7" />
  <circle cx="390" cy="240" r="4" fill="#818CF8" opacity="0.8" />
</svg>"""

concepts = [
    ("concept1-quantum-link.svg", svg1),
    ("concept2-executive-radar.svg", svg2),
    ("concept3-sonic-key.svg", svg3),
    ("concept4-apex-handshake.svg", svg4),
    ("concept5-origami-spark.svg", svg5)
]

for filename, content in concepts:
    filepath = os.path.join(DIR, filename)
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content.strip())
    print(f"Generated {filename}")

    # Render PNG using qlmanage
    png_expected = filepath + ".png"
    target_png = os.path.join(DIR, filename.replace(".svg", ".png"))
    cmd = ["qlmanage", "-t", "-s", "512", "-o", DIR, filepath]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if os.path.exists(png_expected):
        os.rename(png_expected, target_png)
        print(f"Rendered PNG: {target_png}")
