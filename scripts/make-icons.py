"""생일 케이크 그림으로 앱 아이콘을 만든다. 실행: python scripts/make-icons.py"""
from PIL import Image, ImageDraw

S = 4096  # 크게 그린 뒤 줄여서 가장자리를 매끄럽게 한다
CORAL, CREAM, SHADE = '#FF6B57', '#FFFFFF', '#FFE1D6'
BERRY, BERRY2, YELLOW, INK = '#FFC93C', '#F2AE1B', '#FFD84D', '#2B1B3D'


def cake(mono=False):
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    u = S / 100
    c = lambda x: '#FFFFFF' if mono else x
    box = lambda x0, y0, x1, y1: [x0 * u, y0 * u, x1 * u, y1 * u]
    # 접시
    d.rounded_rectangle(box(12, 80, 88, 86), 3 * u, fill=c(INK))
    # 케이크 몸통
    d.rounded_rectangle(box(20, 46, 80, 78), 7 * u, fill=c(BERRY))
    if not mono:
        d.rounded_rectangle(box(66, 46, 80, 78), 7 * u, fill=BERRY2)
        d.rectangle(box(66, 46, 73, 78), fill=BERRY2)
    # 흘러내리는 크림
    if not mono:
        d.rounded_rectangle(box(17, 39, 83, 53), 7 * u, fill=CREAM)
        for x, y in ((17, 62), (31, 58), (45, 65), (59, 59), (71, 63)):
            d.rounded_rectangle(box(x, 45, x + 12, y), 6 * u, fill=CREAM)
    else:
        d.rounded_rectangle(box(17, 39, 83, 53), 7 * u, fill='#FFFFFF')
    # 초
    d.rounded_rectangle(box(45.5, 22, 54.5, 41), 2 * u, fill=c('#6FD3C1'))
    if not mono:
        for y in (26, 33):
            d.polygon([(45.5 * u, (y + 3) * u), (54.5 * u, y * u), (54.5 * u, (y + 3) * u), (45.5 * u, (y + 6) * u)], fill=CREAM)
    # 불꽃
    d.ellipse(box(44.5, 9, 55.5, 20), fill=c(YELLOW))
    d.polygon([(45.3 * u, 12.2 * u), (50 * u, 2 * u), (54.7 * u, 12.2 * u)], fill=c(YELLOW))
    # 웃는 얼굴
    if not mono:
        for x in (40, 56):
            d.ellipse(box(x, 66, x + 4, 70), fill=INK)
        d.arc(box(45.5, 65, 54.5, 74), 10, 170, fill=INK, width=int(1.6 * u))
    return im


def save(path, size, scale, bg=None, mono=False):
    im = Image.new('RGBA', (S, S), bg or (0, 0, 0, 0))
    n = int(S * scale)
    art = cake(mono).resize((n, n), Image.LANCZOS)
    im.alpha_composite(art, ((S - n) // 2, (S - n) // 2))
    im = im.resize((size, size), Image.LANCZOS)
    (im.convert('RGB') if bg else im).save(path, optimize=True)


save('assets/icon.png', 1024, 0.72, CORAL)
save('assets/cake.png', 600, 0.66)
save('assets/android-icon-foreground.png', 1024, 0.5)
save('assets/android-icon-monochrome.png', 1024, 0.5, mono=True)
save('assets/favicon.png', 48, 0.86, CORAL)
save('public/apple-touch-icon.png', 180, 0.72, CORAL)
save('public/icon-192.png', 192, 0.72, CORAL)
save('public/icon-512.png', 512, 0.72, CORAL)
