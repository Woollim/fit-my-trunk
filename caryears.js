// 등록된 차의 연식과, 트렁크 치수 자료가 아직 없는 세대의 목록. 차마다 연식을 확인한 문서를 적고, 확인하지 못한 것은 넣지 않는다.
// 국산차는 국내 출시와 단종(없으면 다음 세대 출시), 수입차는 국내 판매 기간(KOREA)이다.
// KOREA에 없는 수입차는 기록에 적힌 생산 기간이 그대로 나온다. 티구안 3세대(vw-tiguan-g3)는 국내 출시를 확인하지 못했다.
// 치수는 여기에 적지 않는다. 새로 더한 세대는 dims가 비어 있어 carmodel.js가 차급 평균으로 채우고 화면에 "추정치"로 표시한다.
// 치수 자료를 찾으면 같은 id로 data/vehicles에 넣는다. 그러면 그 기록을 쓴다.
(function (g) {
const WIKI = { ko: 'https://ko.wikipedia.org/wiki/', en: 'https://en.wikipedia.org/wiki/' };
// 등록된 차: id | 연식 | 문서. 수입차는 아래 KOREA에 적는다
const KNOWN = `
hyundai-sonata-dn8|2019~|ko:현대_쏘나타
hyundai-casper-g1|2021~|ko:현대_캐스퍼
hyundai-casper-ev|2024~|en:List_of_Hyundai_vehicles
hyundai-i30-gd|2011~2016|ko:현대_i30
hyundai-ioniq5|2021~|ko:현대자동차
hyundai-ioniq6|2022~|en:Hyundai_Ioniq_6
hyundai-ioniq9|2025~|en:Hyundai_Ioniq_9
hyundai-kona-os|2017~2023|ko:현대_코나
hyundai-kona-sx2|2023~|ko:현대_코나
hyundai-palisade-lx2|2018~2024|ko:현대_팰리세이드
hyundai-staria|2021~|ko:현대_스타리아
hyundai-venue|2019~|ko:현대_베뉴
kia-ev3|2024~|en:Kia_EV3
kia-ev5|2025~|en:Kia_EV5
kia-ev6|2021~|ko:기아_EV6
kia-ev9|2023~|en:List_of_Kia_vehicles
kia-k8|2021~|ko:기아_K8
kia-mohave|2008~2024|ko:기아_모하비
kia-morning-ja|2017~|ko:기아_모닝
kia-ray|2011~|ko:기아_레이
kia-seltos-g1|2019~2026|en:List_of_Kia_vehicles
kia-stinger|2017~2023|ko:기아_스팅어
genesis-g70|2017~|en:Genesis_G70
genesis-g80-rg3|2020~|ko:제네시스_G80
genesis-gv60|2021~|en:Genesis_GV60
genesis-gv70|2020~|ko:제네시스_GV70
genesis-gv80|2020~|ko:제네시스_GV80
chevrolet-malibu|2016~2023|ko:쉐보레_말리부
chevrolet-spark|2015~2023|ko:쉐보레_스파크
chevrolet-trailblazer|2020~|en:Chevrolet_Trailblazer_(crossover)
chevrolet-trax|2023~|ko:쉐보레_트랙스
renault-qm6|2016~2025|https://www.news-wa.com/amp/automobiles/new-car/2025/12/02/20251202500021
renault-sm6|2016~2025|en:Renault_Talisman
renault-xm3|2020~|ko:르노코리아_XM3
renault-koleos|2024~|ko:르노코리아_QM6
kgm-torres|2022~|ko:KG모빌리티
vw-tiguan-g3|2024~|en:Volkswagen_Tiguan
`;
// 수입차의 국내 판매 기간: id | 국내 연식 | 생산을 시작한 해 | 국내 출시를 확인한 글 | 끝난 해를 따로 확인한 글
// 끝난 해의 글이 없으면 다음 세대가 국내에 나온 해다. 기록이나 아래 MORE에 적힌 생산 기간보다 이 표를 먼저 쓴다.
// 생산을 시작한 해는 다른 AI가 생산 연도로 답한 차가 목록에 있는지 볼 때만 쓴다(carpicker.js의 twin).
const KOREA = `
bmw-3series-e90|2005~2012|2004|https://namu.wiki/w/BMW%203%EC%8B%9C%EB%A6%AC%EC%A6%88/5%EC%84%B8%EB%8C%80
bmw-3series-f30|2012~2019|2012|https://www.newswire.co.kr/newsRead.php?no=605255
bmw-3series-g20|2019~|2018|http://www.autoherald.co.kr/news/articleView.html?idxno=34613
bmw-5series-e60|2003~2010|2003|https://www.hankookilbo.com/news/article/200310070070385423
bmw-5series-f10|2010~2017|2010|https://zdnet.co.kr/view/?no=20100401132842
bmw-5series-g30|2017~2023|2017|https://zdnet.co.kr/view/?no=20170221104746
bmw-5series-g60|2023~|2023|https://biz.newdaily.co.kr/site/data/html/2023/10/05/2023100500082.html
bmw-x1-u11|2023~|2022|https://zdnet.co.kr/view/?no=20230327103018
bmw-x3-f25|2011~2017|2010|https://www.autoview.co.kr/ko-kr/articles/40486
bmw-x3-g01|2017~2024|2017|https://biz.newdaily.co.kr/site/data/html/2017/11/13/2017111310031.html
bmw-x3-g45|2024~|2024|https://zdnet.co.kr/view/?no=20241128103347
bmw-x5-e70|2007~2013|2006|https://newsroom.bmwgroup.com/apac/ko-ko/bmw-koria-seupoceu-reogsyeori-saryungudong-nyu-x5-culsi/
bmw-x5-f15|2013~2019|2013|https://www.ajunews.com/view/20131105111429997
bmw-x5-g05|2019~2026|2018|http://www.autoherald.co.kr/news/articleView.html?idxno=33959
bmw-x5-g65|2026~|2026|https://www.etoday.co.kr/news/view/2655860
bmw-x7-g07|2019~|2018|https://edaily.co.kr/News/Read?mediaCodeNo=257&newsId=02381286622425616
mercedes-c-class-w204|2007~2014|2007|https://www.etoday.co.kr/news/view/146943
mercedes-c-class-w205|2014~2022|2014|https://www.khan.co.kr/article/201407020057401/amp
mercedes-c-class-w206|2022~|2021|https://biz.newdaily.co.kr/site/data/html/2022/03/31/2022033100128.amp.html
mercedes-e-class-w212|2009~2016|2009|https://www.etoday.co.kr/news/view/253073
mercedes-e-class-w213|2016~2024|2016|https://economist.co.kr/article/view/ecn202212020021
mercedes-e-class-w214|2024~|2023|https://zdnet.co.kr/view/?no=20240119140740
mercedes-glb|2020~|2019|https://zdnet.co.kr/view/?no=20200827111118
mercedes-glc-x253|2016~2023|2015|https://www.autoview.co.kr/ko-kr/articles/69724
mercedes-glc-x254|2023~|2022|https://biz.newdaily.co.kr/site/data/html/2023/07/28/2023072800039.amp.html
mercedes-gle-v167|2019~|2018|https://biz.newdaily.co.kr/site/data/html/2019/09/03/2019090300147.html
mini-cooper-f56|2014~2024|2013|https://www.khan.co.kr/article/201404101229391/amp|https://www.etoday.co.kr/news/view/2375357
mini-countryman-g1|2011~2017|2010|http://www.mediapen.com/news/view/256848
mini-countryman-f60|2017~2024|2017|https://www.etnews.com/20170427000126
mini-countryman-g3|2024~|2023|https://zdnet.co.kr/view/?no=20240613124733
audi-a6-c8|2019~2026|2018|https://biz.newdaily.co.kr/site/data/html/2019/10/23/2019102300124.html
audi-a6-c9|2026~|2025|https://www.mt.co.kr/industry/2026/04/20/2026042017004721657
audi-q5-fy|2020~2025|2016|https://www.dailian.co.kr/news/view/888148/
audi-q5-g3|2025~|2024|https://biz.newdaily.co.kr/site/data/html/2025/07/01/2025070100289.html
lexus-es-xv60|2012~2018|2012|https://www.etnews.com/201209130113
lexus-es300h-xz10|2018~2026|2018|https://zdnet.co.kr/view/?no=20181002144902
lexus-es-g8|2026~|2026|https://zdnet.co.kr/view/?no=20261013092435
lexus-nx-g1|2014~2022|2014|https://www.etnews.com/20141007000468
lexus-nx-az20|2022~|2021|https://www.autoview.co.kr/ko-kr/articles/76995
polestar-2|2022~2026|2020|https://www.dailian.co.kr/news/view/1074576/|https://namu.wiki/w/%ED%8F%B4%EC%8A%A4%ED%83%80%202
polestar-4|2024~|2023|https://www.newsis.com/view/NISX20240813_0002848119
tesla-model-3-2017|2019~2024|2017|https://electrive.com/2019/08/13/tesla-starts-model-3-sales-in-south-korea
tesla-model-3-2024|2024~|2024|https://www.reportera.co.kr/?p=15426
tesla-model-y|2021~|2020|https://www.electrive.com/2021/02/16/tesla-model-y-launches-in-south-korea
byd-atto-3|2025~|2022|https://biz.newdaily.co.kr/site/data/html/2025/01/16/2025011600204.html
byd-dolphin|2026~|2021|https://www.etoday.co.kr/news/view/2553416
byd-seal|2025~|2022|https://m.bobaedream.co.kr/board/bbs_view/cnews/595/2/203
byd-sealion-7|2025~|2024|https://ceoscoredaily.com/page/view/2025090816340654578
toyota-camry-xv70|2017~2024|2017|https://newstomato.com/ReadNews.aspx?no=782937|https://ceoscoredaily.com/page/view/2024112614361521151
toyota-prius-xw60|2023~|2023|https://zdnet.co.kr/view/?no=20231213085341
toyota-rav4-xa40|2013~2019|2012|https://www.osen.co.kr/article/G1109596937
toyota-rav4|2019~2026|2018|https://newstomato.com/ReadNews.aspx?no=896613
toyota-rav4-xa60|2026~|2025|https://zdnet.co.kr/view/?no=20260616103916
volvo-xc40|2018~|2017|https://www.dailian.co.kr/news/view/721871/
volvo-xc60-g1|2009~2017|2008|https://www.khan.co.kr/article/200907011747412
volvo-xc60|2017~|2017|https://news.mtn.co.kr/news-detail/2017092615233159413
volvo-xc90-g1|2003~2016|2002|https://www.hankookilbo.com/news/article/200306250055265252
volvo-xc90-g2|2016~|2014|https://www.osen.co.kr/article/G1110426185
vw-golf-g6|2009~2013|2008|https://www.ajunews.com/view/20090921000104
vw-golf-g7|2013~2016|2012|https://www.autoview.co.kr/ko-kr/articles/48937|https://www.nocutnews.co.kr/news/4631811
vw-golf-g8|2022~|2019|https://www.dailian.co.kr/news/view/1070538/
vw-id-4|2022~|2020|https://www.bloter.net/news/articleView.html?idxno=646884
vw-tiguan-g1|2008~2016|2007|https://www.volkswagen.co.kr/ko/promotion_news/news/news-2022/2022-12-07.html|https://www.nocutnews.co.kr/news/4631811
chevrolet-traverse|2019~2025|2017|https://news.mtn.co.kr/news-detail/2019111514081297901|https://www.sisaweek.com/news/articleView.html?idxno=223472
`;
// 국내 출시는 확인했지만 판매가 끝난 해는 찾지 못해, 끝은 생산이 끝난 해를 그대로 둔 수입차
const KOREA_START = `
audi-a6-c7|2011~2018|2011|https://newstomato.com/ReadNews.aspx?no=181995
audi-q5-8r|2009~2016|2008|https://www.newswire.co.kr/newsRead.php?no=396749
tesla-model-s-2012|2017~2021|2012|https://nocutnews.co.kr/news/4752804
tesla-model-x-2015|2018~2021|2015|https://news.mtn.co.kr/news-detail/2018081716162172280
vw-tiguan-g2|2018~2024|2016|https://newspim.com/news/view/20180418000150
`;
// 더한 세대(수입차의 연식은 생산 기간이고 화면에는 KOREA의 값이 나온다): id | 제조사 | 모델 | 세대 | 연식 | 차급 | 2열 접힘 | 문서 | 다른 이름들(쉼표)
const MORE = `
hyundai-avante-hd|현대|아반떼|HD|2006~2010|sedan|trim|en:Hyundai_Elantra|avante
hyundai-avante-md|현대|아반떼|MD|2010~2015|sedan|trim|en:Hyundai_Elantra|avante
hyundai-avante-cn8|현대|아반떼|CN8|2026~|sedan|trim|en:Hyundai_Elantra|avante
hyundai-sonata-nf|현대|쏘나타|NF|2004~2009|sedan|trim|ko:현대_쏘나타|sonata
hyundai-sonata-yf|현대|쏘나타|YF|2009~2014|sedan|trim|ko:현대_쏘나타|sonata
hyundai-sonata-lf|현대|쏘나타|LF·뉴 라이즈|2014~2019|sedan|trim|ko:현대_쏘나타|sonata,LF 쏘나타,쏘나타 LF,쏘나타 뉴라이즈
hyundai-grandeur-tg|현대|그랜저|TG|2005~2011|sedan|trim|ko:현대_그랜저|grandeur
hyundai-grandeur-hg|현대|그랜저|HG|2011~2016|sedan|trim|ko:현대_그랜저|grandeur
hyundai-santafe-cm|현대|싼타페|CM|2005~2012|suv|full|ko:현대_싼타페|santa fe
hyundai-tucson-jm|현대|투싼|1세대|2004~2009|suv|full|ko:현대_투싼|tucson
hyundai-tucson-nx5|현대|투싼|5세대 (NX5)|2026~|suv|full|https://www.top-rider.com/article/view/trd202610130001|tucson
hyundai-tucson-ix|현대|투싼|투싼 ix|2009~2015|suv|full|ko:현대_투싼|tucson,투싼 ix,투싼ix
hyundai-palisade-lx3|현대|팰리세이드|2세대 (LX3)|2024~|suv|full|ko:현대_팰리세이드|palisade
hyundai-i30-fd|현대|i30|1세대|2007~2011|hatch|full|ko:현대_i30|
hyundai-i30-pd|현대|i30|3세대|2016~2020|hatch|full|ko:현대_i30|
hyundai-accent-rb|현대|엑센트|RB|2010~2019|sedan|trim|ko:현대_엑센트|accent
hyundai-i40-wagon|현대|i40|왜건|2011~2019|wagon|full|en:Hyundai_i40|
hyundai-i40-saloon|현대|i40|살룬|2012~2019|sedan|trim|en:Hyundai_i40|
hyundai-ioniq-ae|현대|아이오닉|하이브리드·일렉트릭|2016~2020|hatch|full|ko:현대자동차|ioniq
hyundai-nexo-fe|현대|넥쏘|1세대|2018~2025|suv|full|en:Hyundai_Nexo|nexo
hyundai-nexo-nh2|현대|넥쏘|2세대 (NH2)|2025~|suv|full|en:List_of_Hyundai_vehicles|nexo
hyundai-genesis-bh|현대|제네시스|BH|2008~2013|sedan|trim|ko:현대_제네시스|
hyundai-genesis-dh|현대|제네시스|DH|2013~2016|sedan|trim|ko:현대_제네시스|
genesis-g80-dh|제네시스|G80|1세대|2016~2020|sedan|trim|ko:제네시스_G80|
genesis-eq900|제네시스|EQ900||2015~2018|sedan|trim|ko:제네시스_G90|
genesis-g90-g1|제네시스|G90|1세대|2018~2021|sedan|trim|ko:제네시스_G90|
genesis-g90-rs4|제네시스|G90|RS4|2022~|sedan|trim|ko:제네시스_G90|
kia-k3-yd|기아|K3|YD|2012~2018|sedan|trim|ko:기아_K3|
kia-k3-g2|기아|K3|2세대|2018~2024|sedan|trim|ko:기아_K3|
kia-k5-g1|기아|K5|1세대|2010~2015|sedan|trim|ko:기아_K5|optima
kia-k7-g1|기아|K7|1세대|2009~2016|sedan|trim|ko:기아_K7|
kia-k7-g2|기아|K7|2세대|2016~2021|sedan|trim|ko:기아_K7|
kia-k9-g1|기아|K9|1세대|2012~2018|sedan|trim|ko:기아_K9|
kia-k9-g2|기아|K9|2세대|2018~|sedan|trim|ko:기아_K9|
kia-sorento-bl|기아|쏘렌토|BL|2002~2009|suv|full|ko:기아_쏘렌토|sorento
kia-sorento-xm|기아|쏘렌토|쏘렌토 R|2009~2014|suv|full|ko:기아_쏘렌토|sorento,쏘렌토R,쏘렌토 R
kia-carnival-vq|기아|카니발|그랜드 카니발|2005~2014|van|full|ko:기아_카니발|carnival,그랜드 카니발
kia-carnival-yp|기아|카니발|올 뉴 카니발|2014~2020|van|full|ko:기아_카니발|carnival,카니발 YP
kia-sportage-km|기아|스포티지|2세대|2004~2010|suv|full|ko:기아_스포티지|sportage
kia-sportage-sl|기아|스포티지|스포티지 R|2010~2015|suv|full|ko:기아_스포티지|sportage,스포티지R,스포티지 R
kia-morning-sa|기아|모닝|1세대|2004~2011|hatch|full|ko:기아_모닝|morning
kia-morning-ta|기아|모닝|2세대|2011~2017|hatch|full|ko:기아_모닝|morning
kia-seltos-sp3|기아|셀토스|2세대 (SP3)|2026~|suv|full|en:List_of_Kia_vehicles|seltos
kia-niro-de|기아|니로|1세대|2016~2021|suv|full|ko:기아_니로|niro
kia-soul-am|기아|쏘울|1세대|2008~2013|hatch|full|ko:기아_쏘울|soul,소울
kia-soul-ps|기아|쏘울|2세대|2013~2019|hatch|full|ko:기아_쏘울|soul,소울
kia-soul-booster|기아|쏘울|부스터 EV|2019~2021|hatch|full|ko:기아_쏘울|soul,소울
kia-stonic|기아|스토닉||2017~2020|suv|full|ko:기아_스토닉|stonic
kia-pride-jb|기아|프라이드|JB|2005~2011|hatch|full|ko:기아_프라이드|pride
kia-pride-ub|기아|프라이드|UB|2011~2017|hatch|full|ko:기아_프라이드|pride
kia-carens-g2|기아|카렌스|2세대|2006~2013|suv|full|ko:기아_카렌스|carens
kia-carens-g3|기아|카렌스|3세대|2013~2018|suv|full|ko:기아_카렌스|carens
kia-ev4|기아|EV4|세단|2025~|sedan|trim|en:List_of_Kia_vehicles|
chevrolet-spark-g1|쉐보레|스파크|마티즈 크리에이티브·스파크|2009~2015|hatch|full|ko:쉐보레_스파크|spark,마티즈 크리에이티브
chevrolet-malibu-v300|쉐보레|말리부|V300|2011~2016|sedan|trim|ko:쉐보레_말리부|malibu
chevrolet-trax-g1|쉐보레|트랙스|1세대|2013~2022|suv|full|ko:쉐보레_트랙스|trax
chevrolet-cruze-g1|쉐보레|크루즈|라세티 프리미어·크루즈|2008~2017|sedan|trim|ko:쉐보레_크루즈|cruze,라세티 프리미어
chevrolet-cruze-g2|쉐보레|크루즈|올 뉴 크루즈|2017~2018|sedan|trim|ko:쉐보레_크루즈|cruze
chevrolet-orlando|쉐보레|올란도||2011~2018|suv|full|ko:쉐보레_올란도|orlando
renault-sm5-g2|르노코리아|SM5|2세대|2005~2010|sedan|trim|ko:르노삼성_SM5|
renault-sm5-g3|르노코리아|SM5|3세대|2010~2020|sedan|trim|ko:르노삼성_SM5|
renault-filante|르노코리아|필랑트||2026~|suv|full|https://www.asiae.co.kr/en/article/2026011316362130267|filante
kgm-korando-c200|KGM|코란도|코란도 C|2010~2019|suv|full|en:SsangYong_Korando|korando,쌍용,코란도C,코란도 C
kgm-rexton-g1|KGM|렉스턴|렉스턴·렉스턴 W|2001~2017|suv|full|ko:쌍용_렉스턴|rexton,쌍용,렉스턴 W
kgm-korando-turismo|KGM|코란도 투리스모||2013~2019|van|full|ko:KG모빌리티|쌍용
bmw-3series-e90|BMW|3시리즈|E90|2004~2012|sedan|trim|en:BMW_3_Series|
bmw-3series-f30|BMW|3시리즈|F30|2012~2019|sedan|trim|en:BMW_3_Series|
bmw-5series-e60|BMW|5시리즈|E60|2003~2010|sedan|trim|en:BMW_5_Series|
bmw-5series-f10|BMW|5시리즈|F10|2010~2017|sedan|trim|en:BMW_5_Series|
bmw-x3-f25|BMW|X3|F25|2010~2017|suv|full|https://de.wikipedia.org/wiki/BMW_F25|
bmw-x3-g45|BMW|X3|G45|2024~|suv|full|en:BMW_X3|
bmw-x5-e70|BMW|X5|E70|2006~2013|suv|full|en:BMW_X5|
bmw-x5-f15|BMW|X5|F15|2013~2018|suv|full|en:BMW_X5|
mercedes-c-class-w204|벤츠|C클래스|W204|2007~2014|sedan|trim|en:Mercedes-Benz_C-Class|
mercedes-c-class-w205|벤츠|C클래스|W205|2014~2021|sedan|trim|en:Mercedes-Benz_C-Class|
mercedes-e-class-w212|벤츠|E클래스|W212|2009~2016|sedan|trim|en:Mercedes-Benz_E-Class|
mercedes-e-class-w214|벤츠|E클래스|6세대|2023~|sedan|trim|en:Mercedes-Benz_E-Class|
mercedes-glc-x253|벤츠|GLC|X253|2015~2022|suv|full|en:Mercedes-Benz_GLC|
mini-countryman-g1|미니|컨트리맨|1세대|2010~2016|suv|full|en:Mini_Countryman|countryman
mini-countryman-g3|미니|컨트리맨|3세대|2023~|suv|full|en:Mini_Countryman|countryman
audi-a6-c7|아우디|A6|C7|2011~2018|sedan|trim|en:Audi_A6|
audi-a6-c9|아우디|A6|C9|2025~|sedan|trim|en:Audi_A6|
audi-q5-8r|아우디|Q5|8R|2008~2016|suv|full|en:Audi_Q5|
audi-q5-g3|아우디|Q5|3세대|2024~|suv|full|en:Audi_Q5|
bmw-x5-g65|BMW|X5|G65|2026~|suv|full|en:BMW_X5|
lexus-es-xv60|렉서스|ES|XV60|2012~2018|sedan|trim|en:Lexus_ES|ES300h
lexus-es-g8|렉서스|ES|8세대|2026~|sedan|trim|en:Lexus_ES|
lexus-nx-g1|렉서스|NX|1세대|2014~2021|suv|full|en:Lexus_NX|
tesla-model-3-2017|테슬라|모델 3|초기형|2017~2023|sedan|full|en:Tesla_Model_3|model 3,모델3
toyota-rav4-xa40|토요타|RAV4|XA40|2012~2018|suv|full|en:Toyota_RAV4|라브4
toyota-rav4-xa60|토요타|RAV4|XA60|2025~|suv|full|en:Toyota_RAV4|라브4
volvo-xc60-g1|볼보|XC60|1세대|2008~2017|suv|full|en:Volvo_XC60|
volvo-xc90-g1|볼보|XC90|1세대|2002~2014|suv|full|en:Volvo_XC90|
vw-golf-g6|폭스바겐|골프|6세대|2008~2012|hatch|full|en:Volkswagen_Golf|golf
vw-golf-g7|폭스바겐|골프|7세대|2012~2019|hatch|full|en:Volkswagen_Golf|golf
vw-tiguan-g1|폭스바겐|티구안|1세대|2007~2016|suv|full|en:Volkswagen_Tiguan|tiguan
`;
const rows = t => t.trim().split('\n').map(l => l.trim().split('|').map(s => s.trim()));
const page = s => /^https:/.test(s) ? s : WIKI[s.slice(0, 2)] + s.slice(3);
const korea = new Map([KOREA, KOREA_START].flatMap(rows).map(([id, when, made, url]) => [id, { when, made: +made, url }]));
const years = new Map([...rows(KNOWN).map(([id, when, src]) => [id, { when, url: page(src) }]), ...korea]);
const NOTE = '이 세대의 트렁크 치수 자료를 아직 찾지 못해 같은 차급의 평균으로 계산해요.';
const more = rows(MORE).map(([id, maker, model, name, when, bodyType, foldType, src, also]) => ({
  rec: { id, maker, model, generation: `${name} (${when})`.trim(), bodyType, foldType, aliases: also ? also.split(',').map(s => s.trim()) : [], note: NOTE, origin: 'average', dims: {} }, url: page(src),
}));
const WHEN = /\(?\b\d{4}\s*~\s*(?:\d{4})?\)?/;
function date(c) {
  const y = years.get(c.id), name = c.generation || '';
  return y && (korea.has(c.id) || !WHEN.test(name)) ? { ...c, generation: `${name.replace(WHEN, '').trim()} (${y.when})`.trim() } : c;
}
// 목록에 연식을 붙이고 없는 세대를 더한다. 국산차는 기록에 연식이 있으면 그대로 두고, 수입차는 국내 연식으로 바꾼다. 같은 id가 등록돼 있으면 그 기록을 쓴다
const apply = cars => [...cars.map(date), ...more.filter(m => !cars.some(c => c.id === m.rec.id)).map(m => date({ ...m.rec }))];
g.CarYears = { years, more, apply };
})(typeof window === 'undefined' ? globalThis : window);
