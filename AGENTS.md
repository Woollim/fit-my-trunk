# 내차에실릴까 작업 안내

가구가 차 트렁크에 들어가는지 알려 주는 한국어 웹 서비스다. 파일별 역할은 README.md에 있다.

- 화면 문구, 문서, 커밋, PR은 한국어로 쓴다.
- 차를 추가하거나 고칠 때는 `.agents/skills/add-vehicle/SKILL.md`, 가구는 `.agents/skills/add-furniture/SKILL.md`를 따른다. 두 파일의 "공통" 부분은 똑같이 유지한다.
- 길이는 mm로 저장하고 화면에서만 cm로 바꾼다.
- 데이터는 한 건에 파일 하나다. `data/vehicles.json`, `data/furniture.json`, `worker/src/generated.js`는 `node build-data.js`가 만들므로 직접 고치지 않는다.
- `carmodel.js`, `fit.js`, `items.js`, `shape.js`는 브라우저, 검사, worker가 함께 쓴다. 화면 코드를 넣지 않는다.
- 데이터를 바꾸면 `node build-data.js`, worker나 공용 코드를 바꾸면 `cd worker && npm test`를 돌린다.
- `verify/`는 외부인이 낸 데이터 PR을 검증한다. PR 브랜치의 코드를 내려받거나 실행하지 않고, AI에는 도구나 저장소 권한을 주지 않는다. 바꾸면 `node --test test/verify.test.js`를 돌린다.
- PR은 차, 가구, 코드를 섞지 않는다. 차는 `.github/PULL_REQUEST_TEMPLATE/vehicle.md`, 가구는 `furniture.md`, 코드와 문서는 `.github/PULL_REQUEST_TEMPLATE.md`를 채운다.
