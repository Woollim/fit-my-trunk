// 증적 주소를 가져와 글이나 이미지로 바꾼다. 외부인이 적은 주소라서 https와 공인 IP만, 크기와 시간을 제한해 연다.
const https = require('https'), dns = require('dns'), net = require('net');
const LIMIT = 4 * 1024 * 1024, TEXT = 40000;

const blocked = new net.BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) blocked.addSubnet(a, n, 'ipv4');
// IPv6는 공인 주소(2000::/3)만 두고, IPv4를 품는 변환 주소는 막는다
const isPublic = ip => net.isIPv4(ip) ? !blocked.check(ip, 'ipv4') : /^[23]/.test(ip) && !/^(2002:|2001:0{0,4}:)/i.test(ip) && ip.includes(':');
// 연결에 쓰는 바로 그 주소를 검사해야 이름을 바꿔치기하는 공격을 막는다
const lookup = (host, opt, cb) => dns.lookup(host, { ...opt, all: true }, (e, list) => {
  if (e) return cb(e);
  const ok = list.filter(a => isPublic(a.address)); if (!ok.length || ok.length !== list.length) return cb(new Error('공인 주소가 아님'));
  opt.all ? cb(null, ok) : cb(null, ok[0].address, ok[0].family);
});

function get(url, hops = 4) {
  return new Promise((done, fail) => {
    let u; try { u = new URL(url); } catch (e) { return fail(new Error('주소 형식이 아님')); }
    if (u.protocol !== 'https:' || (u.port && u.port !== '443') || u.username) return fail(new Error('https 주소가 아님'));
    const host = u.hostname.replace(/^\[|\]$/g, ''); if (net.isIP(host) && !isPublic(host)) return fail(new Error('공인 주소가 아님'));
    const req = https.get(u, { lookup, timeout: 15000, headers: { 'user-agent': 'Mozilla/5.0 (compatible; fit-my-trunk-verify)', 'accept-language': 'ko,en;q=0.8', 'accept-encoding': 'identity' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.destroy(); clearTimeout(timer); return hops ? get(new URL(res.headers.location, u).href, hops - 1).then(done, fail) : fail(new Error('넘김이 너무 많음')); }
      if (res.statusCode !== 200) { res.destroy(); return fail(new Error('응답 ' + res.statusCode)); }
      const parts = []; let size = 0;
      res.on('data', d => { size += d.length; if (size > LIMIT) { req.destroy(new Error('4MB보다 큼')); } else parts.push(d); });
      res.on('end', () => { clearTimeout(timer); done({ url: u.href, type: String(res.headers['content-type'] || '').toLowerCase(), body: Buffer.concat(parts) }); });
      res.on('error', fail);
    });
    const timer = setTimeout(() => req.destroy(new Error('시간 초과')), 25000);
    req.on('timeout', () => req.destroy(new Error('시간 초과'))); req.on('error', e => { clearTimeout(timer); fail(e); });
  });
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', times: '×' };
function toText(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<\/(p|div|li|tr|h\d|dt|dd|section)>|<br\s*\/?>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ').replace(/<[^>]+>/g, ' ')
    .replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => { if (e[0] !== '#') return ENT[e.toLowerCase()] || m; const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; })
    .replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
}
const norm = s => String(s).toLowerCase().replace(/[×✕*]/g, 'x').replace(/[\s|:,.'"`·-]/g, '');
const hasQuote = (text, quote) => { const q = norm(quote); return q.length > 2 && norm(text).includes(q); };
// 긴 페이지는 앞부분과, 원문 속 숫자 주변만 남긴다
function trim(text, quotes) {
  if (text.length <= TEXT) return text;
  const keep = [[0, 4000]];
  for (const n of new Set(quotes.join(' ').match(/\d[\d.,]*/g) || [])) for (let i = text.indexOf(n), c = 0; i >= 0 && c < 5; i = text.indexOf(n, i + n.length), c++) keep.push([Math.max(0, i - 600), i + 600]);
  keep.sort((a, b) => a[0] - b[0]); const out = []; let end = 0;
  for (const [a, b] of keep) { if (b <= end) continue; if (a > end) out.push('\n[…줄임…]\n'); out.push(text.slice(Math.max(a, end), b)); end = b; }
  return out.join('').slice(0, TEXT);
}
async function collect(url, quotes, fetcher = get) {
  try {
    const r = await fetcher(url), type = r.type.split(';')[0].trim(), kind = { 'image/jpeg': 'image', 'image/png': 'image', 'image/webp': 'image', 'image/gif': 'image', 'application/pdf': 'document' }[type];
    if (kind) return { url, ok: true, kind, type, data: r.body.toString('base64') };
    if (!/^(text\/|application\/(xhtml|json))/.test(type)) return { url, ok: false, why: '읽을 수 없는 형식 ' + type.slice(0, 40) };
    const label = (r.type.match(/charset=["']?([\w-]+)/) || r.body.subarray(0, 2048).toString('latin1').match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1] || 'utf-8';
    let raw; try { raw = new TextDecoder(label).decode(r.body); } catch (e) { raw = r.body.toString('utf8'); }
    const text = /html|xhtml/.test(type) ? toText(raw) : raw;
    if (text.length < 50) return { url, ok: false, why: '페이지에 글이 거의 없음' };
    return { url, ok: true, kind: 'text', text: trim(text, quotes), missing: quotes.filter(q => !hasQuote(text, q)) };
  } catch (e) { return { url, ok: false, why: String(e.message || e).slice(0, 100) }; }
}
module.exports = { collect, get, toText, hasQuote, isPublic, trim };
