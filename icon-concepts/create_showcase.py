import os
from PIL import Image, ImageDraw, ImageFont

DIR = "/Users/macbookpro/Documents/项目/linkedin-connect-ext/icon-concepts"

icons = [
    ("Concept 1: Quantum Link", "双星智联 · 智能星芒", os.path.join(DIR, "concept1-quantum-link.png")),
    ("Concept 2: Executive Radar", "引力雷达 · 精准锁定", os.path.join(DIR, "concept2-executive-radar.png")),
    ("Concept 3: Sonic Key", "声波之钥 · 语音基因", os.path.join(DIR, "concept3-sonic-key.png")),
    ("Concept 4: Apex Handshake", "顶峰共鸣 · 领袖握手", os.path.join(DIR, "concept4-apex-handshake.png")),
    ("Concept 5: Origami Spark", "智信信使 · 极速破冰", os.path.join(DIR, "concept5-origami-spark.png"))
]

# Create a wide showcase board (width: 1400, height: 380)
W, H = 1400, 360
board = Image.new("RGBA", (W, H), (10, 15, 29, 255))
draw = ImageDraw.Draw(board)

card_w = 230
gap = 36
start_x = (W - (card_w * 5 + gap * 4)) // 2

for i, (en_title, cn_title, icon_path) in enumerate(icons):
    x = start_x + i * (card_w + gap)
    y = 35
    
    # Load and resize icon
    im = Image.open(icon_path).convert("RGBA")
    im_resized = im.resize((190, 190), Image.Resampling.LANCZOS)
    
    # Paste centered
    icon_x = x + (card_w - 190) // 2
    board.paste(im_resized, (icon_x, y), im_resized)
    
    # Draw simple indicator circle
    circle_y = y + 215
    draw.ellipse([x + card_w // 2 - 12, circle_y, x + card_w // 2 + 12, circle_y + 24], fill=(30, 41, 59, 255), outline=(56, 189, 248, 255), width=2)
    # Number text
    draw.text((x + card_w // 2 - 4, circle_y + 4), str(i+1), fill=(255, 255, 255, 255))

showcase_path = os.path.join(DIR, "showcase_all_5_concepts.png")
board.save(showcase_path, "PNG")
print(f"Showcase generated at: {showcase_path}")
