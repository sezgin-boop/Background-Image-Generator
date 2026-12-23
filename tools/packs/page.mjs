// The page around a pack's private file (tools/make-pack.mjs, tools/packs/maker.js). Kept as a
// string here, not as an .html file: the site serves its whole repository, and this page makes 4K
// videos for anyone who opens it.

export const PAGE = ({ fonts, fontLinks, assets, code, product }) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>New Year pack</title>
${fontLinks}
<style>${fonts}
:root { color-scheme: dark; --ink: #f6f1e8; --muted: #a9a2b4; --line: rgba(255, 255, 255, 0.1); --card: rgba(255, 255, 255, 0.045); }
* { box-sizing: border-box; margin: 0; }
body { min-height: 100vh; color: var(--ink); font: 400 15.5px/1.55 Inter, system-ui, sans-serif; background: radial-gradient(900px 480px at 78% -120px, rgba(226, 162, 74, 0.2), transparent 70%), radial-gradient(760px 520px at 4% -60px, rgba(122, 40, 110, 0.32), transparent 70%), #0a0810; }
main { width: min(1040px, 100% - 40px); margin: 0 auto; padding: 60px 0 90px; }
h1 { font: 400 clamp(46px, 8vw, 78px)/0.95 'Instrument Serif', serif; letter-spacing: -0.02em; }
.lede { max-width: 620px; margin-top: 16px; font-size: 17px; color: var(--muted); }
section { margin-top: 28px; padding: 28px; border: 1px solid var(--line); border-radius: 22px; background: var(--card); }
h2 { display: flex; align-items: baseline; gap: 12px; font: 650 22px/1.2 Outfit, sans-serif; }
h2 span { font: 400 30px/1 'Instrument Serif', serif; color: #ffd79a; }
section > p { margin-top: 8px; max-width: 700px; color: var(--muted); }
button { border: 0; border-radius: 999px; cursor: pointer; font: 650 16px/1 Inter, sans-serif; }
button:focus-visible, a:focus-visible { outline: 2px solid #ffd79a; outline-offset: 3px; }
.go { margin-top: 20px; padding: 17px 28px; color: #1b0f05; background: linear-gradient(100deg, #fff1d2, #ffcf7f 55%, #ff9c6e); }
.go:hover { filter: brightness(1.06); } .go:disabled { opacity: 0.45; cursor: default; }
.go.stop { color: var(--ink); background: rgba(255, 255, 255, 0.14); }
.small { flex: none; padding: 9px 14px; font-size: 13px; color: var(--ink); background: rgba(255, 255, 255, 0.11); }
.small:hover { background: rgba(255, 255, 255, 0.2); }
#eta { min-height: 24px; margin-top: 14px; color: #ffe0ae; }
#jobs { display: grid; gap: 12px; margin-top: 12px; padding: 0; list-style: none; }
#jobs li { padding: 15px 17px; border-radius: 15px; background: rgba(0, 0, 0, 0.3); }
.job-top { display: flex; justify-content: space-between; align-items: center; gap: 14px; min-height: 31px; }
.note { color: var(--muted); font-size: 14px; }
.bar { height: 5px; margin-top: 11px; overflow: hidden; border-radius: 9px; background: rgba(255, 255, 255, 0.1); }
.bar i { display: block; width: 0; height: 100%; border-radius: 9px; background: linear-gradient(90deg, #ff9c6e, #ffd890); }
#error { margin-top: 14px; padding: 13px 16px; border-radius: 13px; color: #ffd9d2; background: rgba(214, 60, 50, 0.24); }
[hidden] { display: none !important; }
#film video { display: block; width: 100%; margin-top: 18px; border-radius: 15px; background: #000; }
#pics { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 14px; margin-top: 18px; align-items: start; }
figure img { display: block; width: 100%; border-radius: 11px; } figcaption { margin-top: 6px; font-size: 13px; color: var(--muted); }
#words { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 18px; }
.field { min-width: 0; padding: 14px 16px; border-radius: 15px; background: rgba(0, 0, 0, 0.3); } .field.big { grid-column: 1 / -1; }
.field-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 7px; color: var(--muted); font-size: 13px; }
.field p { white-space: pre-wrap; overflow-wrap: anywhere; } .field.big p { max-height: 330px; overflow: auto; font-size: 14.5px; }
ol.steps { display: grid; gap: 11px; margin: 16px 0 0; padding-left: 22px; } ol.steps li::marker { color: #ffd79a; font-weight: 650; }
ol.steps b { font-weight: 650; } a { color: #ffd79a; }
@media (max-width: 720px) { #words { grid-template-columns: 1fr; } section { padding: 22px 18px; } main { padding-top: 40px; } }
</style></head><body><main>
<h1>New Year Fireworks</h1>
<p class="lede">Everything for your first Gumroad product, in one private file. It works on this computer: nothing is uploaded, and nobody else can open it unless you send it to them.</p>

<section><h2><span>1</span>Make the files</h2>
<p>Press the button once. This computer’s graphics card makes every video and picture, then saves three ZIP files in your Downloads. Have about 6 GB free, plug a laptop in, and keep this tab open. If the browser asks to download several files, press Allow.</p>
<button type="button" class="go" id="go" disabled>Make the files</button>
<p id="eta" role="status"></p><p id="error" role="alert" hidden></p>
<p id="tall-note" hidden>This computer can’t make tall videos in 4K, so they will be 1080 × 1920. The description in step 3 already says so.</p>
<ul id="jobs"></ul></section>

<section><h2><span>2</span>Pictures for the product page</h2>
<p>Five covers, a square thumbnail and a short preview video. Upload the covers in order, then preview.mov. The .mp4 is the same video, for Instagram, TikTok or YouTube.</p>
<button type="button" class="go" id="save-pics">Save the pictures and video</button>
<div id="film"></div><div id="pics"></div></section>

<section><h2><span>3</span>Words for the product page</h2>
<p>Copy each one into the field with the same name on Gumroad.</p>
<div id="words"></div></section>

<section><h2><span>4</span>Put it on Gumroad</h2>
<ol class="steps">
<li>Sign up at <a href="https://gumroad.com" target="_blank" rel="noopener">gumroad.com</a>, then open <b>Settings, Payments</b> and add your details and euro bank account. Gumroad needs this before you can publish.</li>
<li>Go to <b>Products, New product</b>. Choose <b>Digital product</b>, paste the name and type the price, ${product.price} dollars.</li>
<li>On the <b>Product</b> tab, paste the description, the URL ending and the summary. Under Cover, upload cover-1 to cover-5, then preview.mov. Under Thumbnail, upload thumbnail.</li>
<li>On the <b>Content</b> tab, upload the three ZIP files from step 1. They are large, so give the upload time to finish.</li>
<li>If you see a <b>Receipt</b> tab, paste the message on the receipt there.</li>
<li>On the <b>Share</b> tab, pick the category closest to video assets and add the tags.</li>
<li>Press <b>Publish</b>, open your product page and look at it once as a buyer would.</li>
</ol>
<p>Then send the link to Claude, to put it on hueloop.app and in your posts.</p></section>
</main>
<script type="application/json" id="pack-assets">${assets}</script>
<script>${code}</script>
</body></html>`;
