// usage: node render.js spec.json outdir
// spec: {type:"post", slides:[{kind:"cover|list|big|cta", pose:"<posts-relative jpg>", ...}]}
//    or {type:"story", tag, q1, q2, hint, pose}
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const HERE = __dirname;
const POSTS = path.resolve(HERE, '../../fitmitler-media/posts');
const [specFile, outDir] = process.argv.slice(2);
const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const font = (f) => 'file://' + path.join(HERE, f);
const CSS = `
@font-face{font-family:Bangers;font-weight:400;src:url(${font('bangers-latin-400-normal.woff2')});unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}
@font-face{font-family:Bangers;font-weight:400;src:url(${font('bangers-latin-ext-400-normal.woff2')});unicode-range:U+0100-0130,U+0132-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0,U+2C60-2C7F,U+A720-A7FF;}
@font-face{font-family:Mont;font-weight:700;src:url(${font('montserrat-latin-700-normal.woff2')});unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}
@font-face{font-family:Mont;font-weight:700;src:url(${font('montserrat-latin-ext-700-normal.woff2')});unicode-range:U+0100-0130,U+0132-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0,U+2C60-2C7F,U+A720-A7FF;}
@font-face{font-family:Mont;font-weight:800;src:url(${font('montserrat-latin-800-normal.woff2')});unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}
@font-face{font-family:Mont;font-weight:800;src:url(${font('montserrat-latin-ext-800-normal.woff2')});unicode-range:U+0100-0130,U+0132-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0,U+2C60-2C7F,U+A720-A7FF;}
*{margin:0;padding:0;box-sizing:border-box}
body{width:var(--w);height:var(--h);background-size:cover;position:relative;overflow:hidden;font-family:Mont,'Noto Color Emoji',sans-serif;color:#fff}
.b{font-family:Bangers,'Noto Color Emoji';font-weight:400;letter-spacing:1px;line-height:1.02}
.abs{position:absolute;left:0;right:0;text-align:center}
.pill{display:inline-block;background:#22c55e;color:#0b1220;border-radius:16px;padding:6px 26px 2px;font-size:46px}
.white{color:#fff;text-shadow:5px 5px 0 #070a14}
.green{color:#22c55e;text-shadow:5px 5px 0 #070a14}
.card{background:rgba(10,14,28,.72);border:1.5px solid rgba(255,255,255,.07);border-radius:26px}
.row{display:flex;align-items:center;gap:28px;height:110px;padding:0 30px;margin:0 72px 24px;font-weight:800;font-size:40px}
.num{flex:none;width:64px;height:64px;border-radius:50%;background:#22c55e;color:#0b1220;display:flex;align-items:center;justify-content:center;font-size:34px}
.foot{position:absolute;bottom:38px;font-size:44px}
.page{position:absolute;right:52px;bottom:42px;font-weight:800;font-size:36px;color:#e8ebf2}
`;

function postHtml(sl, i, n, base) {
  let body = '';
  if (sl.kind === 'cover') {
    body = `<div class="abs" style="top:90px"><span class="pill b">${esc(sl.tag)}</span></div>
<div class="abs b white" style="top:190px;font-size:${sl.size || 132}px">${esc(sl.t1)}</div>
<div class="abs b green" style="top:${190 + (sl.size || 132) * 1.04}px;font-size:${sl.size || 132}px">${esc(sl.t2)}</div>
<div class="abs" style="top:${200 + (sl.size || 132) * 2.12}px;font-weight:700;font-size:44px;color:#e2e8f0">${esc(sl.sub)}</div>`;
  } else if (sl.kind === 'list') {
    body = `<div class="abs b green" style="top:92px;font-size:${sl.size || 92}px">${esc(sl.head)}</div>
<div style="position:absolute;top:232px;left:0;right:0">${sl.items
      .map((t, k) => `<div class="row card"><div class="num">${k + 1}</div><div>${esc(t)}</div></div>`)
      .join('')}</div>`;
  } else if (sl.kind === 'big') {
    body = `<div class="abs" style="top:90px"><span class="pill b">${esc(sl.tag)}</span></div>
<div class="card" style="position:absolute;top:210px;left:62px;right:62px;height:410px;text-align:center">
<div class="b white" style="margin-top:56px;font-size:${sl.size || 150}px">${esc(sl.big)}</div>
<div style="margin-top:26px;font-weight:800;font-size:46px;color:#e8ebf2">${esc(sl.text)}</div>
<div style="margin-top:28px"><span style="display:inline-block;background:#22c55e;color:#0b1220;border-radius:14px;padding:10px 22px;font-weight:800;font-size:34px">${esc(sl.pill)}</span></div></div>`;
  } else if (sl.kind === 'cta') {
    body = `<div class="abs b white" style="top:118px;font-size:${sl.size || 104}px;padding:0 90px">${esc(sl.q)}</div>
<div class="abs" style="top:${sl.lineTop || 530}px;font-weight:700;font-size:44px;color:#e2e8f0">Yorumlara yaz 👇 • 📌 Kaydet</div>`;
  }
  const page = i === 0 ? `1/${n} KAYDIR →` : `${i + 1}/${n}`;
  return `<html><head><style>:root{--w:1080px;--h:1350px}${CSS}</style></head>
<body style="background-image:url(file://${base})">${body}
<div class="foot b" style="left:52px;color:#fff">@FİTMİTLER</div><div class="page">${page}</div></body></html>`;
}

function storyHtml(st, base) {
  return `<html><head><style>:root{--w:1080px;--h:1920px}${CSS}</style></head>
<body style="background-image:url(file://${base})">
<div class="abs" style="top:244px"><span class="b" style="display:inline-block;background:#0b1220;color:#b5ec52;border-radius:18px;padding:8px 30px 2px;font-size:50px">${esc(st.tag)}</span></div>
<div class="abs b" style="top:362px;font-size:${st.size || 138}px;color:#0b1220;padding:0 60px">${esc(st.q1)}</div>
<div class="abs b" style="top:${362 + (st.size || 138) * 1.04}px;font-size:${st.size || 138}px;color:#fff;text-shadow:5px 5px 0 #0b1220;padding:0 60px">${esc(st.q2)}</div>
<div class="abs" style="top:${400 + (st.size || 138) * 2.1}px;font-weight:800;font-size:44px;color:#0b1220">${esc(st.hint)}</div>
<div class="abs b" style="top:1712px;font-size:52px;color:#0b1220">@FİTMİTLER</div></body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'fm-'));
  const shoot = async (html, w, h, out) => {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const f = path.join(tmp, 'p.html');
    fs.writeFileSync(f, html);
    await page.goto('file://' + f);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: out, type: 'jpeg', quality: 92 });
    await page.close();
  };
  if (spec.type === 'post') {
    for (let i = 0; i < spec.slides.length; i++) {
      const sl = spec.slides[i];
      const base = path.join(tmp, `b${i}.png`);
      execFileSync('python3', [path.join(HERE, 'base.py'), 'post', path.join(POSTS, sl.pose), base]);
      await shoot(postHtml(sl, i, spec.slides.length, base), 1080, 1350, path.join(outDir, `${i + 1}.jpg`));
    }
  } else {
    for (const st of spec.stories) {
      const base = path.join(tmp, `s${st.n}.png`);
      execFileSync('python3', [path.join(HERE, 'base.py'), 'story', path.join(POSTS, st.pose), base]);
      await shoot(storyHtml(st, base), 1080, 1920, path.join(outDir, `story${st.n}.jpg`));
    }
  }
  await browser.close();
})();
