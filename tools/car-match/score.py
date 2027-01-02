# python3 tools/car-match/score.py 그림폴더 [--map 출력폴더] [--md 문서] [차 id ...] : render.js 그림을 정답(answers/)과 견줘 차마다 점수를 낸다
# 점수 = 차가 있는 화소 가운데 부분(도장, 유리, 램프, 검은 부품, 바퀴)이 정답과 같은 비율. 사진 네 장 안팎의 평균이 차의 점수다
# 목표(95%)는 '봐준 점수'로 본다: 정답 경계에서 2화소 안쪽의 어긋남은 틀린 것으로 세지 않는다. 정답이 640×450이라 1~2화소(1~2cm)는 그림 해상도와 정답 자체의 오차다
# 정답 그림의 화소 값: 0 배경 1 도장 2 유리 3 램프 4 검은 부품 6 바퀴. 8을 더한 값은 가려지거나 알 수 없어 재지 않는 자리
import sys, os, json, glob, numpy as np
from PIL import Image
from scipy import ndimage as N
HERE = os.path.dirname(os.path.abspath(__file__)); NAME = {0: '배경', 1: '도장', 2: '유리', 3: '램프', 4: '검은 부품', 6: '바퀴'}
EDGE = 2  # 봐주는 경계 폭(화소)
COLOR = np.array([[255, 0, 0], [60, 255, 60], [0, 120, 255], [255, 230, 0], [255, 0, 255], [0] * 3, [255, 120, 0]], np.uint8)

def parts(L, R, ok, mirror):
    M = (L > 0).astype(int); car = L > 0; L = np.where(L == 10, 4, L); L[mirror & (L == 4)] = 1
    for c in (4, 6, 2, 3):
        q = L == c
        if c in (3, 4): q = N.binary_closing(q, iterations=3) & car & ~np.isin(L, [2, 6])
        if c == 6: q = N.binary_fill_holes(N.binary_closing(q, iterations=2)) & car
        l, n = N.label(q); mm = np.zeros(L.shape, bool)
        for j in range(1, n + 1):  # 이음선처럼 가늘고 작은 조각은 사진의 정답에도 없을 때 세지 않는다
            m = l == j; a = int((m & ok).sum())
            if a and not ((a < (150 if c != 6 else 400) or N.distance_transform_edt(m).max() < 4) and (R[m] == c).mean() < .3): mm |= m
        M[N.binary_fill_holes(mm) if c == 3 else mm] = c
    return M

def one(lab, k):
    a = np.array(Image.open(f'{HERE}/answers/{k}.png')); R, ok = (a & 7).astype(int), a < 8
    q = np.array(Image.open(f'{lab}/{k}.png').convert('RGB')).astype(int)[::2, ::2]; M = parts(np.round(q[..., 0] / 25).astype(int), R, ok, (q[..., 1] > 60) & (q[..., 1] < 150))
    z = ((M > 0) | (R > 0)) & ok; bad = (M != R) & z
    g = np.zeros(R.shape, bool); v, h = R[:-1] != R[1:], R[:, :-1] != R[:, 1:]; g[:-1] |= v; g[1:] |= v; g[:, :-1] |= h; g[:, 1:] |= h  # 정답에서 부분이 바뀌는 경계
    soft = 100 - (bad & (N.distance_transform_edt(~g) > EDGE)).sum() / z.sum() * 100
    return ((M == R)[z].mean() * 100, soft), {(x, y): ((R == x) & (M == y) & z).sum() / z.sum() * 100 for x in NAME for y in NAME if x != y}, R, M, bad

if __name__ == '__main__':
    A = sys.argv[1:]; opt = {}
    for o in ('--map', '--md'):
        if o in A: i = A.index(o); opt[o] = A[i + 1]; del A[i:i + 2]
    lab, only = A[0], A[1:]; S = {}
    for f in sorted(glob.glob(f'{HERE}/answers/*.png')):
        k = os.path.basename(f)[:-4]; i, v = k.rsplit('-', 1)
        if (only and i not in only) or not os.path.exists(f'{lab}/{k}.png'): continue
        s, e, R, M, bad = one(lab, k); S.setdefault(i, {})[v] = (s, e)
        if '--map' in opt:  # 다른 자리만 3D 쪽 부분의 색으로: 초록 도장, 파랑 유리, 노랑 램프, 보라 검은 부품, 주황 바퀴, 빨강 배경
            os.makedirs(opt['--map'], exist_ok=True); o = np.repeat((40 + R * 30)[..., None], 3, 2).astype(np.uint8); o[bad] = COLOR[M[bad]]; Image.fromarray(o).save(f"{opt['--map']}/{k}.png")
    T = []
    for i, d in S.items():
        e = {}
        for s, x in d.values():
            for p, y in x.items(): e[p] = e.get(p, 0) + y / len(d)
        top = sorted(e.items(), key=lambda t: -t[1])[:2]; T.append((sum(s[1] for s, _ in d.values()) / len(d), sum(s[0] for s, _ in d.values()) / len(d), i, d, ', '.join(f'{NAME[x]} 자리에 {NAME[y]} {p:.1f}%' for (x, y), p in top)))
    T.sort()
    for m, x, i, d, w in T: print(f'{m:5.1f} (엄격 {x:4.1f}) {i:26s}', ' '.join(f'{v}{s[1]:.1f}' for v, (s, _) in d.items()), '|', w)
    print(f'{len(T)}대 봐준 점수 평균 {sum(t[0] for t in T) / len(T):.2f}, 95 이상 {sum(t[0] >= 95 for t in T)}대, 엄격 점수 평균 {sum(t[1] for t in T) / len(T):.2f}')
    if '--md' in opt:
        nm = {}
        for i in S: o = json.load(open(f'{HERE}/../../data/vehicles/{i}.json')); nm[i] = f"{o['maker']} {o['model']} {o.get('generation', '')}".strip()
        rows = '\n'.join(f"| {nm[i]} | `{i}` | {m:.1f} | {x:.1f} | " + ' | '.join(f'{d[v][0][1]:.1f}' if v in d else '-' for v in 'abcd') + f' | {w} |' for m, x, i, d, w in T)
        s = open(opt['--md'], encoding='utf8').read(); a, b = '<!-- 표 시작 -->', '<!-- 표 끝 -->'
        s = s[:s.index(a) + len(a)] + f'\n\n{len(T)}대 봐준 점수 평균 {sum(t[0] for t in T) / len(T):.1f}%, 95% 이상 {sum(t[0] >= 95 for t in T)}대. 엄격 점수 평균 {sum(t[1] for t in T) / len(T):.1f}%. 점수가 낮은 차부터 적었고 a~d는 사진마다의 봐준 점수다.\n\n| 차 | id | 봐준 점수 | 엄격 점수 | a | b | c | d | 가장 크게 다른 곳 |\n|---|---|---|---|---|---|---|---|---|\n' + rows + '\n\n' + s[s.index(b):]
        open(opt['--md'], 'w', encoding='utf8').write(s)
