// 중고 거래 글(당근, 중고나라, 번개장터)의 주소에서 가구 이름을 알아낸다. 브라우저와 서버(api/_market.mjs)가 함께 쓴다.
// 당근은 자동 접근을 막아 글을 읽지 않고 주소에 든 제목만 쓴다. 나머지 둘은 서버가 글의 제목과 크기만 읽는다.
(function (g) {
const at = (h, d) => h === d || h.endsWith('.' + d);
// 중고 거래 글이 아니면 null. read는 서버가 읽어도 되는 글의 주소이고, 받은 주소를 그대로 쓰지 않고 글 번호로 다시 만든다
function of(url) {
  let u; try { u = new URL(url); } catch (e) { return null; }
  const h = u.hostname, p = u.pathname;
  if (at(h, 'daangn.com') || at(h, 'karrotmarket.com')) {
    let s = ''; try { s = decodeURIComponent((p.match(/\/buy-sell\/([^/]+)/) || [])[1] || ''); } catch (e) {}
    return { site: '당근', title: /-[a-z0-9]{6,}$/i.test(s) ? clean(s.replace(/-[a-z0-9]{6,}$/i, '').replace(/-+/g, ' ')) : '', read: '' };
  }
  if (at(h, 'bunjang.co.kr')) { const m = p.match(/^\/products\/(\d{1,15})(?:\/|$)/); return { site: '번개장터', title: '', read: m ? 'https://m.bunjang.co.kr/products/' + m[1] : '' }; }
  if (at(h, 'joongna.com')) { const m = p.match(/^\/product\/(\d{1,15})(?:\/|$)/); return { site: '중고나라', title: '', read: m ? 'https://web.joongna.com/product/' + m[1] : '' }; }
  if (h.endsWith('cafe.naver.com') && /^\/joonggonara(\/|$)/i.test(p)) return { site: '중고나라 카페', title: '', read: '' };
  return null;
}
const SELL = /^(?:(?:팝니다|팔아요|팔아여|팔게요|판매|판매합니다|판매해요|판매중|판매완료|예약중|거래완료|내놓습니다|내놔요|드려요|드립니다|드림|정리합니다|처분|처분합니다|급처|급처분|급매|급처합니다|급히|무료|무료나눔|나눔|나눔합니다|나눔해요|직거래|직거래만|택배|택배가능|택배비|배송비|무료배송|무배|배송가능|용달|용달가능|네고|네고가능|네고불가|쿨거래|쿨거래시|가격|가격내림|가격인하|최저가|할인|정가|이사|이사로|이사정리|상태|상태좋음|상태좋은|상태최상|최상|특급|a급|s급|b급|거의|거의새것|새것|새거|새것같은|새상품|새제품|미개봉|미사용|중고|실사용|깨끗한|깨끗해요|저렴하게|저렴히|싸게|당근|당근마켓|번개장터|번장|중고나라|에서|앱에서)|\d[\d,.]*(?:만|천)?원(?:에)?|\d+만)$/i;
// 글 제목에서 가구를 찾는 데 쓸 말만 남긴다. 파는 말, 값, 연락처, 그림 글자를 뺀다
function clean(s) {
  return String(s || '').normalize('NFC').slice(0, 300).replace(/01\d[\s.-]?\d{3,4}[\s.-]?\d{4}|[\w.+-]+@[\w-]+\.\S+|https?:\/\/\S+/g, ' ').replace(/[^0-9a-zA-Zà-ÿ가-힣\s.,×*/+-]/g, ' ').replace(/,(?!\d{3})/g, ' ')
    .split(/[\s/+]+/).map(w => w.replace(/^[.-]+|[.-]+$/g, '')).filter(w => /[0-9a-zA-Zà-ÿ가-힣]/.test(w) && !SELL.test(w)).join(' ').slice(0, 80).trim();
}
// 제품을 정할 수 없는 말뿐인가. "원목 책상"만으로는 크기를 알 수 없어 조사하지 않는다
const KIND = /^(?:\d{1,2}인용?|\d{1,2}[칸단]|1개|대형|소형|중형|큰|작은|예쁜|튼튼한|심플한|모던|빈티지|앤틱|미니|슬림|와이드|접이식|이동식|조립식|높이조절|가정용|사무용|학생용?|어린이|유아|아기|신혼|자취|원룸|원목|철제|유리|대리석|세라믹|패브릭|가죽|라탄|나무|화이트|블랙|그레이|브라운|아이보리|베이지|흰색|검정색?|회색|갈색|가구|세트|책상|컴퓨터책상|책장|책꽂이|서랍|서랍장|옷장|장롱|행거|소파|쇼파|의자|식탁|테이블|탁자|좌탁|밥상|협탁|침대|매트리스|프레임|선반|수납장|장식장|거실장|신발장|화장대|거울|스툴|벤치|tv장|tv|티비장|티비|다이|진열장|렌지대|주방|거실|컴퓨터|커피|사이드)$/i;
const vague = s => !String(s || '').split(/\s+/).some(w => w && !KIND.test(w));
g.Market = { of, clean, vague };
if (typeof module !== 'undefined' && module.exports) module.exports = g.Market;
})(typeof window !== 'undefined' ? window : globalThis);
