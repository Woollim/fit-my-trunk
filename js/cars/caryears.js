// 등록된 차의 연식과, 트렁크 치수 자료가 아직 없는 세대의 목록. 차마다 연식을 확인한 문서를 적고, 확인하지 못한 것은 넣지 않는다.
// 국산차는 국내 출시와 단종(없으면 다음 세대 출시), 수입차는 국내 판매 기간(KOREA)이다.
// KOREA에 없는 수입차는 기록에 적힌 생산 기간이 그대로 나온다. 티구안 3세대(vw-tiguan-g3)와 X4 G02(bmw-x4-g02)는 국내 출시를
// 확인하지 못했고, B클래스 W247(mercedes-b-class-w247)은 국내에 들어오지 않은 것으로 보인다.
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
audi-a4-b9|2016~2025|2015|https://newstomato.com/ReadNews.aspx?no=652779|https://zdnet.co.kr/view/?no=20250701111806
audi-a5-sportback-g2|2019~2025|2016|https://biz.newdaily.co.kr/site/data/html/2019/08/26/2019082600071.amp.html
audi-q3-g2|2020~2026|2018|https://www.dailian.co.kr/news/view/891506/
audi-q3-g3|2026~|2025|https://www.news1.kr/industry/auto-industry/6192274
audi-q4-e-tron|2022~|2021|https://biz.newdaily.co.kr/site/data/html/2022/09/06/2022090600108.html
audi-q6-e-tron|2025~|2023|https://www.etoday.co.kr/news/view/2453460
audi-q7-g2|2016~2026|2015|https://www.etoday.co.kr/news/view/1297589
audi-q8|2020~|2018|https://www.dailian.co.kr/news/view/879170/
bmw-1series-f20|2012~2020|2011|https://www.etnews.com/201210180354
bmw-1series-f40|2020~2025|2019|https://www.dailian.co.kr/news/view/859549/
bmw-1series-f70|2025~|2024|https://www.asiae.co.kr/en/article/2025070409355013604
bmw-2series-active-tourer-f45|2015~2022|2014|https://www.dt.co.kr/article/10924422
bmw-2series-active-tourer-u06|2022~|2021|https://economist.co.kr/article/view/ecn202208040058
bmw-2series-g42|2022~|2021|https://zdnet.co.kr/view/?no=20220412114123
bmw-4series-g22|2021~|2020|https://www.dailian.co.kr/news/view/960729/
bmw-7series-f01|2008~2015|2008|https://www.etoday.co.kr/news/view/200941
bmw-7series-g11|2015~2022|2015|https://zdnet.co.kr/view/?no=20151014155920
bmw-7series-g70|2022~|2022|https://biz.newdaily.co.kr/site/data/html/2022/12/16/2022121600043.html
bmw-i7-g70|2022~|2022|https://biz.newdaily.co.kr/site/data/html/2022/12/16/2022121600043.html
bmw-8series-g16|2019~|2019|https://www.inews24.com/view/1221421
bmw-i4-g26|2022~|2021|https://www.dailian.co.kr/news/view/1097291/
bmw-i5-g60|2023~|2023|https://biz.newdaily.co.kr/site/data/html/2023/10/05/2023100500082.html
bmw-ix-i20|2021~|2021|https://www.dailian.co.kr/news/view/1055365/
bmw-ix1-u11|2023~|2022|https://zdnet.co.kr/view/?no=20230327103018
bmw-ix2-u10|2025~|2023|https://zdnet.co.kr/view/?no=20250311144345
bmw-ix3-na5|2026~|2025|https://www.newsis.com/view/NISX20260618_0003673705
bmw-x1-f48|2016~2023|2015|https://biz.newdaily.co.kr/site/data/html/2016/02/26/2016022610047.html
bmw-x2-f39|2018~2024|2017|http://www.autoherald.co.kr/news/articleView.html?idxno=33204
bmw-x2-u10|2024~|2023|https://m.etnews.com/20240404000334
bmw-x6-f16|2014~2019|2014|https://www.autoview.co.kr/ko-kr/articles/53893
bmw-x6-g06|2019~|2019|https://biz.newdaily.co.kr/site/data/html/2019/12/17/2019121700071.amp.html
bmw-xm-g09|2023~|2022|https://biz.newdaily.co.kr/site/data/html/2023/03/28/2023032800160.html
ford-explorer-g6|2019~|2019|https://biz.newdaily.co.kr/site/data/html/2019/11/05/2019110500100.html
honda-cr-v-g4|2011~2017|2011|https://www.autoview.co.kr/ko-kr/articles/43402
honda-cr-v-g5|2017~2023|2016|https://www.iheadlinenews.co.kr/news/articleView.html?idxno=24112
honda-cr-v-g6|2023~|2022|https://www.asiae.co.kr/en/article/2023041109485141624
jaguar-e-pace|2018~|2017|https://biz.newdaily.co.kr/site/data/html/2018/04/16/2018041610056.html
jaguar-i-pace|2019~|2018|https://biz.newdaily.co.kr/site/data/html/2019/01/14/2019011400096.html
jaguar-xf-g2|2016~|2015|https://zdnet.co.kr/view/?no=20160223104614
jeep-compass-g2|2018~|2016|https://www.hankyung.com/amp/201807177948g
jeep-renegade|2015~|2014|https://zdnet.co.kr/view/?no=20150910091700
jeep-wrangler-jl|2018~|2017|https://newstomato.com/ReadNews.aspx?no=842448
landrover-defender-110|2020~|2019|https://www.autoview.co.kr/ko-kr/articles/71488
landrover-defender-90|2021~|2020|https://www.osen.co.kr/article/G1111599394
landrover-defender-130|2023~|2022|https://www.sidae.com/article/2023071417092027662
landrover-discovery-g5|2017~|2016|https://biz.newdaily.co.kr/site/data/html/2017/06/28/2017062810094.html
landrover-evoque-g1|2011~2019|2011|https://biz.newdaily.co.kr/site/data/html/2011/11/16/2011111610002.html
landrover-evoque-g2|2019~|2018|https://www.dailian.co.kr/news/view/807198/
landrover-range-rover-g5|2022~|2021|https://biz.newdaily.co.kr/site/data/html/2022/08/23/2022082300196.amp.html
landrover-range-rover-sport-g3|2022~|2022|https://view.asiae.co.kr/article/2022121309502241794
landrover-range-rover-velar|2017~|2017|https://biz.newdaily.co.kr/site/data/html/2017/08/23/2017082310006.html
lexus-is-xe30|2013~|2013|https://www.etoday.co.kr/news/view/742819
lexus-rx-al20|2016~2023|2015|https://www.khan.co.kr/article/201602211054171/amp
lexus-rx-g5|2023~|2022|https://www.etoday.co.kr/news/view/2259074
lexus-ux|2019~|2018|https://www.autoview.co.kr/ko-kr/articles/67271
mercedes-a-class-w176|2013~2019|2012|https://www.sidae.com/article/2013080710248050775
mercedes-a-class-w177|2019~|2018|https://biz.newdaily.co.kr/site/data/html/2019/09/08/2019090800014.html
mercedes-cla-c117|2014~2020|2013|https://newstomato.com/ReadNews.aspx?no=434516
mercedes-cla-c118|2020~2026|2019|https://www.dailian.co.kr/news/view/867908/|https://zdnet.co.kr/view/?no=20261019161437
mercedes-cle-c236|2024~|2023|https://biz.newdaily.co.kr/site/data/html/2024/02/19/2024021900083.html
mercedes-cls-c218|2011~2018|2010|https://newstomato.com/ReadNews.aspx?no=182975
mercedes-eqe-suv-x294|2023~|2022|https://biz.newdaily.co.kr/site/data/html/2023/07/11/2023071100098.html
mercedes-eqe-v295|2022~|2022|https://newstomato.com/ReadNews.aspx?no=1149576
mercedes-eqs-suv-x296|2023~|2022|https://biz.newdaily.co.kr/site/data/html/2023/01/31/2023013100043.amp.html
mercedes-eqs-v297|2021~|2021|https://www.segye.com/newsView/20211114507551
mercedes-g-class-w463-g2|2019~2024|2018|https://biz.newdaily.co.kr/site/data/html/2019/09/02/2019090200117.amp.html
mercedes-g-class-w465|2024~|2024|https://www.autoview.co.kr/ko-kr/articles/93003
mercedes-gla-x156|2014~2020|2013|https://www.etoday.co.kr/news/view/972987
mercedes-gla-h247|2020~|2019|https://zdnet.co.kr/view/?no=20200827111118
mercedes-gle-w166|2012~2019|2011|https://www.koreatimes.co.kr/economy/others/20120628/new-m-class-tops-premium-suv-market
mercedes-gls-x166|2016~2020|2012|https://www.autoview.co.kr/ko-kr/articles/59875
mercedes-gls-x167|2020~|2019|https://www.dailian.co.kr/news/view/892289/
mercedes-s-class-w222|2013~2021|2013|https://www.etnews.com/201311270898
mercedes-s-class-w223|2021~|2020|https://newstomato.com/ReadNews.aspx?no=1040788
mini-clubman-g2|2015~2024|2015|https://newstomato.com/ReadNews.aspx?no=602027|https://car.withnews.kr/?p=26866
mini-cooper-g4|2024~|2024|https://www.etoday.co.kr/news/view/2375357
nissan-qashqai-g2|2014~2016|2013|https://www.ajunews.com/view/20141111092236418|https://namu.wiki/w/%EB%8B%9B%EC%82%B0%20%EC%BA%90%EC%8B%9C%EC%B9%B4%EC%9D%B4/2%EC%84%B8%EB%8C%80
nissan-xtrail-t32|2019~2020|2013|https://www.kukinews.com/article/view/kuk201901020221|https://www.mt.co.kr/industry/2020/05/29/2020052821532872692
peugeot-2008-g1|2014~2020|2013|https://www.osen.co.kr/article/G1109994006
peugeot-2008-g2|2020~|2019|https://www.dailian.co.kr/news/view/908521/
peugeot-208-g2|2020~|2019|https://www.dailian.co.kr/news/view/906703/
peugeot-3008-g2|2017~2025|2016|https://www.autoview.co.kr/ko-kr/articles/61130|https://zdnet.co.kr/view/?no=20250703153535
peugeot-308-g3|2022~|2021|https://www.autoview.co.kr/ko-kr/articles/95129
peugeot-5008-g2|2017~2026|2017|https://newstomato.com/ReadNews.aspx?no=789650|https://www.etoday.co.kr/news/view/2553365
peugeot-508-g1|2011~2019|2010|https://www.segye.com/newsView/20110525002014|https://www.autoview.co.kr/ko-kr/articles/66712
porsche-cayenne-g3|2019~|2017|https://m.seoul.co.kr/news/2019/02/01/20190201500110
porsche-panamera-971|2017~2024|2016|http://www.autoherald.co.kr/news/articleView.html?idxno=23371|https://www.ajunews.com/view/20240402150713291
porsche-taycan|2020~|2019|https://zdnet.co.kr/view/?no=20201126144124
toyota-prius-xw50|2016~2023|2015|https://www.news2day.co.kr/article/20160322081813
volvo-ex30|2025~|2023|https://ceoscoredaily.com/page/view/2025021911465467328
volvo-s60-g2|2011~2019|2010|https://www.autoview.co.kr/ko-kr/articles/40652
volvo-s90|2016~|2016|https://zdnet.co.kr/view/?no=20160926084925
volvo-v60-g2|2019~|2018|https://www.dailian.co.kr/news/view/776701/
volvo-v90-cc|2017~|2016|https://zdnet.co.kr/view/?no=20170321095904
vw-id-5|2025~|2021|https://www.osen.co.kr/article/G1112554535
vw-touareg-g2|2011~2016|2010|https://www.etnews.com/201107070061|https://namu.wiki/w/%ED%8F%AD%EC%8A%A4%EB%B0%94%EA%B2%90%20%ED%88%AC%EC%95%84%EB%A0%89
vw-touareg-g3|2020~2026|2018|https://www.dailian.co.kr/news/view/866740/|https://www.osen.co.kr/article/G1112777161
`;
// 국내 출시는 확인했지만 판매가 끝난 해는 찾지 못해, 끝은 생산이 끝난 해를 그대로 둔 수입차
const KOREA_START = `
audi-a6-c7|2011~2018|2011|https://newstomato.com/ReadNews.aspx?no=181995
audi-q5-8r|2009~2016|2008|https://www.newswire.co.kr/newsRead.php?no=396749
tesla-model-s-2012|2017~2021|2012|https://nocutnews.co.kr/news/4752804
tesla-model-x-2015|2018~2021|2015|https://news.mtn.co.kr/news-detail/2018081716162172280
vw-tiguan-g2|2018~2024|2016|https://newspim.com/news/view/20180418000150
audi-a7-g1|2011~2018|2010|https://www.autoview.co.kr/ko-kr/articles/41788
audi-a7-g2|2020~2025|2018|https://www.dailian.co.kr/news/view/876787/
audi-q3-g1|2012~2018|2011|https://www.autoview.co.kr/ko-kr/articles/44629
audi-q8-e-tron|2020~2025|2018|https://www.dailian.co.kr/news/view/901856/
bmw-i3-i01|2014~2022|2013|https://mydaily.co.kr/page/view/2014042411292404437
bmw-x4-f26|2014~2018|2014|https://www.etoday.co.kr/news/view/969099
citroen-c4-picasso-g2|2014~2022|2013|https://www.autoview.co.kr/ko-kr/articles/53945
ford-kuga-g2|2015~2019|2012|https://www.etoday.co.kr/news/view/1248432
jaguar-f-pace|2016~2025|2016|https://www.seoul.co.kr/news/economy/car/2016/08/24/20160824021007
jaguar-xe|2015~2024|2015|https://www.autoview.co.kr/ko-kr/articles/56313
jeep-cherokee-kl|2014~2023|2013|https://www.dailian.co.kr/news/view/485442
landrover-discovery-sport|2015~2026|2014|https://www.etnews.com/20150430000104
lexus-ct|2011~2022|2011|https://newstomato.com/ReadNews.aspx?no=140437
lexus-gs-g4|2012~2020|2011|https://www.hankyung.com/amp/2012031203787
maserati-levante|2016~2024|2016|https://www.sidae.com/article/2016112214018085674
mercedes-cls-c257|2018~2023|2018|https://news.mtn.co.kr/news-detail/2018110114563576821
mercedes-eqa-h243|2021~2026|2021|https://www.dailian.co.kr/news/view/999909/
mercedes-eqb|2022~2026|2021|https://www.koreatimes.co.kr/business/companies/20220629/mercedes-benz-korea-launches-new-eqb-300-4matic-amg
mercedes-eqc-n293|2019~2023|2019|https://biz.newdaily.co.kr/site/data/html/2019/10/21/2019102100164.html
porsche-cayenne-g2|2010~2017|2010|https://www.autoview.co.kr/ko-kr/articles/37971
porsche-macan-g1|2014~2026|2014|https://www.osen.co.kr/article/G1109855603
volvo-s60-g3|2019~2024|2018|https://www.dailian.co.kr/news/view/820986/
volvo-v40|2013~2019|2012|https://www.autoview.co.kr/ko-kr/articles/59186
vw-arteon|2018~2023|2017|https://www.dailian.co.kr/news/view/756684/
vw-jetta-g6|2011~2018|2010|https://www.autoview.co.kr/ko-kr/articles/41096
vw-t-roc-g1|2021~2025|2017|https://www.asiae.co.kr/en/article/2021012911055728324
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
