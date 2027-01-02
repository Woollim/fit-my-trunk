# 3D 차체와 실제 사진 견주기

`tools/similarity.js`는 차체를 사진과 같은 각도로 그려 부분마다 겹친 넓이를 잰다. 개발할 때만 쓰고 사이트에는 들어가지 않는다.

```bash
node tools/similarity.js 표시.json
```

## 점수

- 부분마다 `겹친 넓이 / 합친 넓이`(IoU)다. 부분은 차 전체 윤곽(`outline`), 창(`glass`), 앞 램프(`lamp`), 뒤 램프(`tail`), 바퀴(`wheel`)다.
- 사진 한 장의 점수는 보이는 부분의 평균, 차의 점수는 사진들의 평균이다. 작은 램프가 큰 윤곽과 같은 무게라 조금만 어긋나도 점수가 크게 내려간다.
- 카메라는 윤곽과 바퀴만으로 맞춘다. 창과 램프는 쓰지 않는다.
- TODO.md의 88.8%를 잰 도구는 저장소에 없어 같은 식인지 알 수 없다. 두 점수를 그대로 견주지 않는다.

## 표시 파일

사진은 저장소에 넣지 않는다. 주소와 그 위에 찍은 점만 적는다.

```json
{ "car": "kia-sorento-mq4", "photos": [{
  "view": "side", "url": "https://...", "size": [가로 화소, 세로 화소],
  "points": { "front-left-hub": [x, y], "rear-left-ground": [x, y] },
  "parts": { "body": [[[x, y], ...]], "glass": [], "lamp": [], "tail": [], "wheel": [] }
}] }
```

- `points`는 `front|rear`-`left|right`-`hub|ground`다. 카메라의 첫 자리를 찾는 데 쓴다. 더 필요하면 `extra`에 `[[X, Y, Z], [x, y]]`로 적는다.
- `body`는 바퀴와 거울을 포함한 차 전체다. 뒤의 부분이 그 위에 칠해진다.
