// One stylesheet for every page. System fonts only: no font or script is loaded from anywhere else.
export const CSS = `
:root{--ink:#0D0F12;--ink2:#14171C;--bone:#F4F1EA;--forge:#FF5B1F;--steel:#8B93A1;--line:#23272E;--ok:#3DDC84}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--ink);color:var(--bone);font:17px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
a{color:var(--bone);text-decoration-color:var(--forge);text-underline-offset:3px}
a:hover{color:var(--forge)}
.wrap{max-width:1040px;margin:0 auto;padding:0 24px}
header.top{border-bottom:1px solid var(--line)}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;height:68px}
.brand{display:flex;align-items:center}
.brand svg{width:112px;height:auto;display:block}
nav a{margin-left:22px;text-decoration:none;color:var(--steel);font-size:15px}
nav a:hover,nav a[aria-current=page]{color:var(--bone)}
.hero{padding:96px 0 72px;background-image:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px);background-size:60px 60px;background-position:-1px -1px;border-bottom:1px solid var(--line)}
.hero h1{font-size:clamp(44px,8vw,84px);line-height:1.02;letter-spacing:-0.03em;margin:0 0 20px;font-weight:800}
.hero h1 .dot{color:var(--forge)}
.hero p.lead{font-size:clamp(18px,2.4vw,22px);color:var(--bone);max-width:640px;margin:0 0 32px}
.cta{display:flex;gap:14px;flex-wrap:wrap}
.btn{display:inline-block;padding:13px 22px;border-radius:10px;font-weight:650;text-decoration:none;font-size:16px}
.btn.primary{background:var(--forge);color:var(--ink)}
.btn.primary:hover{color:var(--ink);filter:brightness(1.08)}
.btn.ghost{border:1px solid var(--line);color:var(--bone);background:var(--ink2)}
.btn.ghost:hover{border-color:var(--steel);color:var(--bone)}
.note{color:var(--steel);font-size:14px;margin-top:18px}
section{padding:72px 0;border-bottom:1px solid var(--line)}
section h2{font-size:clamp(28px,4vw,38px);letter-spacing:-0.02em;margin:0 0 28px}
.grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}
.card{background:var(--ink2);border:1px solid var(--line);border-radius:14px;padding:24px}
.card .n{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--forge);font-size:14px;margin-bottom:10px}
.card h3{margin:0 0 8px;font-size:20px}
.card p{margin:0;color:var(--steel)}
table.price{width:100%;border-collapse:collapse;font-size:16px}
table.price td{padding:14px 4px;border-bottom:1px solid var(--line)}
table.price td:last-child{text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--bone)}
table.price td:first-child{color:var(--bone)}
table.price small{color:var(--steel);display:block}
ul.checks{list-style:none;padding:0;margin:0}
ul.checks li{padding:12px 0 12px 30px;position:relative;border-bottom:1px solid var(--line)}
ul.checks li:before{content:"";position:absolute;left:2px;top:21px;width:10px;height:10px;border-radius:50%;background:var(--forge)}
details{border-bottom:1px solid var(--line);padding:16px 0}
details summary{cursor:pointer;font-weight:650;list-style:none}
details summary::-webkit-details-marker{display:none}
details summary:after{content:"+";float:right;color:var(--steel)}
details[open] summary:after{content:"-"}
details p{color:var(--steel);margin:12px 0 0}
.prose{max-width:720px}
.prose h1{font-size:clamp(34px,5vw,48px);letter-spacing:-0.02em;margin:56px 0 16px}
.prose h2{font-size:24px;margin:40px 0 10px}
.prose p,.prose li{color:#D9D6CF}
.prose code,.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px}
pre.copy{white-space:pre-wrap;word-break:break-word;background:var(--ink2);border:1px solid var(--line);border-radius:12px;padding:18px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px;color:var(--bone)}
.steps{counter-reset:s;list-style:none;padding:0}
.steps>li{counter-increment:s;padding:18px 0 18px 52px;position:relative;border-bottom:1px solid var(--line)}
.steps>li:before{content:counter(s);position:absolute;left:0;top:16px;width:34px;height:34px;border-radius:50%;background:var(--ink2);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--forge)}
footer{padding:40px 0 56px;color:var(--steel);font-size:14px}
footer .wrap{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}
footer a{color:var(--steel);margin-right:18px}
@media (max-width:640px){nav a{margin-left:14px}.hero{padding:64px 0 48px}section{padding:52px 0}}
`;
