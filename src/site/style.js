// One stylesheet for every page. Fonts and images are served from this site (public/assets): nothing loads from anywhere else.
export const CSS = `
@font-face{font-family:Cinzel;src:url(/assets/fonts/cinzel.woff2) format("woff2");font-weight:400 700;font-display:swap}
@font-face{font-family:"Inter Tight";src:url(/assets/fonts/inter-tight.woff2) format("woff2");font-weight:400 800;font-display:swap}
@font-face{font-family:Inter;src:url(/assets/fonts/inter.woff2) format("woff2");font-weight:400 700;font-display:swap}
@font-face{font-family:"IBM Plex Mono";src:url(/assets/fonts/ibm-plex-mono-500.woff2) format("woff2");font-weight:500;font-display:swap}
:root{--night:#0E0C0A;--night2:#14110E;--bone:#F6F1E7;--paper:#F1ECE2;--card:#FBF8F2;--ink:#17130F;--ink2:#5B5144;--ember:#FF5B1F;--ember2:#FF8A3D;--muted:#B9AE9C;--line:rgba(246,241,231,.14);--rule:#D9D0C0;--ok:#1F7A3D}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}html,body{margin:0}
body{background:var(--paper);color:var(--ink);font:17px/1.55 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-underline-offset:3px;text-decoration-color:var(--ember)}
.mono{font:500 11.5px "IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.18em;text-transform:uppercase}
.w{max-width:1200px;margin:0 auto;padding:0 40px}
.btn{display:inline-flex;align-items:center;gap:10px;padding:14px 22px;border-radius:999px;font:600 15px "Inter Tight",sans-serif;text-decoration:none;white-space:nowrap}
.btn.ember{background:linear-gradient(180deg,#FF7A35,#EE4A12);color:#1A0802;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 10px 28px rgba(255,91,31,.28)}
.btn.ember:hover{filter:brightness(1.06)}
.btn.glass{background:rgba(246,241,231,.08);border:1px solid var(--line);color:var(--bone)}
.btn.glass:hover{border-color:rgba(246,241,231,.35)}
.btn.dark{background:var(--ink);color:var(--bone)}
/* top bar */
.top{position:absolute;inset:0 0 auto 0;z-index:5}
.top.solid{position:static;background:var(--night)}
nav{display:flex;align-items:center;justify-content:space-between;padding:22px 40px;max-width:1440px;margin:0 auto;color:var(--bone)}
.logo{display:flex;align-items:center;gap:12px;font:600 17px Cinzel,serif;letter-spacing:.34em;text-decoration:none}
.coin{width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FFD2A8,#FF8A3D 32%,#E0430E 70%,#8A2206);box-shadow:inset 0 -2px 3px rgba(0,0,0,.35),inset 0 2px 2px rgba(255,255,255,.45),0 2px 12px rgba(255,91,31,.4);display:grid;place-items:center;font:700 15px Cinzel,serif;color:#2A0D02;letter-spacing:0}
.links{display:flex;gap:30px;color:var(--muted)}.links a{text-decoration:none}.links a:hover,.links a[aria-current=page]{color:var(--bone)}
/* hero */
.hero{position:relative;min-height:clamp(640px,100svh,940px);overflow:hidden;isolation:isolate;color:var(--bone);background:var(--night);display:flex;flex-direction:column;justify-content:center}
.hero picture,.hero .art{position:absolute;inset:0;width:100%;height:100%;z-index:-2}
.hero .art{object-fit:cover;object-position:50% 62%}
.hero:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(14,12,10,.93) 0%,rgba(14,12,10,.55) 34%,rgba(14,12,10,.2) 62%,rgba(14,12,10,.92) 100%),linear-gradient(90deg,rgba(14,12,10,.6),transparent 58%)}
.hgrid{display:grid;grid-template-columns:1.15fr .85fr;gap:48px;align-items:center;max-width:1440px;width:100%;margin:0 auto;padding:110px 40px 64px}
.chip{display:inline-flex;gap:10px;align-items:center;background:rgba(14,12,10,.55);border:1px solid var(--line);padding:7px 12px;border-radius:999px}
.chip i{width:6px;height:6px;border-radius:50%;background:var(--ember);box-shadow:0 0 10px var(--ember)}
h1{font:500 clamp(46px,6.2vw,96px)/1 Cinzel,serif;letter-spacing:.01em;margin:22px 0 20px;text-shadow:0 2px 30px rgba(0,0,0,.45)}
h1 mark{background:linear-gradient(180deg,#FF7A35,#EE4A12);color:#1A0802;padding:0 .12em;border-radius:4px}
.lead{font-size:clamp(17px,1.45vw,20px);color:#E9E1D3;max-width:600px;margin:0 0 28px}.lead b{color:var(--bone);font-weight:600}
.cta{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.status{margin-top:18px;color:var(--muted)}
.panel{border-radius:20px;background:rgba(18,15,12,.74);border:1px solid var(--line);box-shadow:0 30px 80px rgba(0,0,0,.55);padding:16px;font-size:14px}
.ph{display:flex;justify-content:space-between;color:var(--muted);padding:2px 4px 12px}.ph b{color:var(--bone);font-weight:500}
.msg{background:rgba(246,241,231,.08);border-radius:14px 14px 4px 14px;padding:10px 12px;margin:0 0 10px auto;max-width:88%;color:#EFE8DA}
.say{color:#D8CFBF;margin:0 0 12px;padding:0 4px}.say code{font:500 12px "IBM Plex Mono",monospace;color:var(--ember2)}
.card{background:var(--bone);color:var(--ink);border-radius:14px;padding:14px 16px;margin-top:8px}
.ct{display:flex;justify-content:space-between;gap:8px;color:#7A6E5E}.ok{color:var(--ok)}
.amt{font:650 32px/1.1 "Inter Tight",sans-serif;letter-spacing:-.02em;margin:6px 0 10px}.amt small{font:500 13px Inter,sans-serif;color:#7A6E5E;letter-spacing:0;margin-left:6px}
.bar{height:7px;border-radius:9px;background:#E3DACB;overflow:hidden}.bar i{display:block;height:100%;width:62%;background:linear-gradient(90deg,#FF8A3D,#EE4A12)}
.row{display:flex;justify-content:space-between;font:500 12px "IBM Plex Mono",monospace;color:#5E5345;margin-top:8px}
.checks{list-style:none;margin:8px 0 0;padding:0;font:500 12px "IBM Plex Mono",monospace;color:#3E352B}.checks li{display:flex;justify-content:space-between;padding:5px 0;border-top:1px dashed #DDD3C2}.checks li:first-child{border-top:0}.checks span{color:var(--ok)}
.credit{position:absolute;left:40px;bottom:18px;color:rgba(246,241,231,.42);font-size:10px}
/* sections */
section{padding:120px 0;border-top:1px solid var(--rule)}
.eyebrow{color:var(--ink2);margin-bottom:22px;display:flex;align-items:center;gap:10px}.eyebrow:before{content:"";width:26px;height:1px;background:var(--ember)}
h2{font:700 clamp(36px,4.6vw,64px)/1.03 "Inter Tight",sans-serif;letter-spacing:-.035em;margin:0 0 22px;max-width:900px}
h2 em{font-style:normal;color:var(--ember)}
.sub{font-size:19px;color:var(--ink2);max-width:660px;margin:0}
.dark{background:var(--night);color:var(--bone);border-top:0}.dark .eyebrow{color:var(--muted)}.dark .sub{color:#CFC5B4}
.vaultbox{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:rgba(246,241,231,.12);border:1px solid rgba(246,241,231,.12);border-radius:22px;overflow:hidden;margin-top:48px}
.vaultbox div{background:var(--night2);padding:26px 26px 28px}
.vaultbox b{display:block;font:650 28px/1.1 "Inter Tight",sans-serif;letter-spacing:-.02em;margin-bottom:8px}.vaultbox b.e{color:var(--ember)}
.vaultbox p{margin:0;color:var(--muted);font-size:15.5px}
.plates{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:60px}
.plate{background:var(--card);border:1px solid var(--rule);border-radius:22px;padding:30px 26px 32px;box-shadow:0 1px 0 #fff inset,0 18px 40px -28px rgba(60,40,20,.35)}
.num{font:600 26px Cinzel,serif;color:var(--ember);letter-spacing:.06em}
.plate h3{font:700 30px/1 "Inter Tight",sans-serif;letter-spacing:-.03em;margin:22px 0 6px}.plate .k{color:var(--ink2);margin-bottom:14px}
.plate p{margin:0;color:#3E352B;font-size:15.5px}
.split{display:grid;grid-template-columns:1fr 1fr;gap:64px;align-items:center}.split h2{font-size:clamp(34px,3.6vw,52px)}
.rules{background:var(--card);border:1px solid var(--rule);border-radius:22px;padding:8px 26px;box-shadow:0 30px 60px -40px rgba(60,40,20,.45)}
.rules .r{display:flex;justify-content:space-between;gap:16px;padding:18px 0;border-top:1px solid #E6DDCD}.rules .r:first-child{border-top:0}
.rules .r span{color:var(--ink2)}.rules .r b{font:600 15px "IBM Plex Mono",monospace;text-align:right}
.rules .cap{color:var(--ink2);padding:0 0 16px}
.links2{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}.links2 a{display:inline-flex;gap:8px;align-items:center;padding:8px 12px;border-radius:999px;background:#E8E1D4;color:#3E352B;text-decoration:none}.links2 a:hover{background:#DFD6C6}
.links2 i{width:7px;height:7px;border-radius:50%;background:var(--ok)}
.prin{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--rule);margin-top:56px}
.prin div{padding:28px 24px 0 0}
.prin h4{font:700 22px/1.15 "Inter Tight",sans-serif;letter-spacing:-.02em;margin:0 0 10px}.prin p{margin:0;color:var(--ink2);font-size:15.5px}
.road{margin-top:56px;border-top:1px solid var(--rule)}
.step{display:grid;grid-template-columns:90px 1fr 200px;gap:24px;padding:28px 0;border-bottom:1px solid var(--rule);align-items:baseline}
.step .rn{font:600 30px Cinzel,serif;color:var(--ember)}
.step h4{font:700 26px/1.1 "Inter Tight",sans-serif;letter-spacing:-.02em;margin:0 0 6px}.step p{margin:0;color:var(--ink2)}
.st{justify-self:end;border-radius:999px;padding:6px 12px;border:1px solid var(--rule);color:#3E352B}.st.now{background:var(--ink);color:var(--bone);border-color:var(--ink)}
details{border-bottom:1px solid var(--rule);padding:20px 0}
details summary{cursor:pointer;font:700 20px "Inter Tight",sans-serif;letter-spacing:-.01em;list-style:none}
details summary::-webkit-details-marker{display:none}
details summary:after{content:"+";float:right;color:var(--ink2);font-weight:400}
details[open] summary:after{content:"\\2212"}
details p{color:var(--ink2);margin:12px 0 0;max-width:760px}
.final{position:relative;overflow:hidden;color:var(--bone);background:var(--night);text-align:center;padding:140px 0;border-top:0;isolation:isolate}
.final .art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:40% 80%;z-index:-2;opacity:.55}
.final:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 50% 60%,rgba(14,12,10,.2),rgba(14,12,10,.92) 70%)}
.final h2{font:500 clamp(44px,6vw,92px)/1 Cinzel,serif;letter-spacing:.01em;margin:0 auto 26px;max-width:none}
.final .eyebrow{justify-content:center;color:var(--muted)}
.notice{background:var(--night2);color:#CFC5B4;border-top:1px solid rgba(246,241,231,.08);padding:22px 0;font-size:14.5px}
footer{background:var(--night);color:#8E8474;padding:40px 0 48px;font-size:14px}
footer .w{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}footer a{margin-right:18px;color:var(--muted)}
/* demo: what happens if... (radio inputs + CSS, no scripts) */
.demo{position:relative;display:grid;grid-template-columns:330px 1fr;gap:28px;margin-top:56px;align-items:start}
.demo input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.tabs label{display:flex;gap:14px;align-items:center;padding:16px 18px;border:1px solid var(--rule);border-radius:16px;margin-bottom:10px;cursor:pointer;background:var(--card);font:600 17px "Inter Tight",sans-serif}
.tabs label i{font:600 18px Cinzel,serif;color:var(--ember);font-style:normal;min-width:26px}
.tabs label:hover{border-color:#B9AE9C}
.stage{background:var(--night);color:var(--bone);border-radius:22px;padding:22px;min-height:360px;box-shadow:0 30px 60px -40px rgba(40,25,10,.6)}
.scn{display:none}
.scn .msg{margin:0 0 10px auto}
.scn .say{margin:0 0 14px}
.lane{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.lane>div{background:var(--bone);color:var(--ink);border-radius:14px;padding:14px 16px}
.lane ul{list-style:none;margin:8px 0 0;padding:0;font:500 12.5px "IBM Plex Mono",monospace}
.lane li{padding:5px 0;border-top:1px dashed #DDD3C2}.lane li:first-child{border-top:0}
.v-ok{color:var(--ok)}.v-bad{color:#C2410C}.v-ask{color:#B45309}.v-skip{color:#7A6E5E}
.result{margin-top:12px;border-radius:14px;padding:14px 16px;font:600 16px "Inter Tight",sans-serif;border:1px solid var(--line);color:var(--bone)}
.result.ok{background:rgba(31,122,61,.18)}.result.bad{background:rgba(194,65,12,.22)}.result.warn{background:rgba(180,83,9,.22)}.result.ask{background:rgba(255,138,61,.16)}
.share{display:inline-flex;margin-left:auto;padding:6px 12px;border:1px solid var(--rule);border-radius:999px;text-decoration:none;color:var(--ink2)}
.share:hover{border-color:var(--ink2)}
.dark .share{border-color:rgba(246,241,231,.25);color:var(--muted)}
.eyebrow .share{margin-left:auto}
.log{margin-top:40px;border-top:1px solid var(--rule)}
.log article{display:grid;grid-template-columns:150px 1fr;gap:24px;padding:24px 0;border-bottom:1px solid var(--rule)}
.log h3{font:700 22px/1.2 "Inter Tight",sans-serif;letter-spacing:-.02em;margin:0 0 6px}.log p{margin:0 0 6px;color:#3E352B}
#d-job:checked~.tabs label[for=d-job]{background:var(--ink);color:var(--bone);border-color:var(--ink)}#d-job:checked~.stage .s-job{display:block}#d-job:focus-visible~.tabs label[for=d-job]{outline:2px solid var(--ember);outline-offset:2px}
#d-trick:checked~.tabs label[for=d-trick]{background:var(--ink);color:var(--bone);border-color:var(--ink)}#d-trick:checked~.stage .s-trick{display:block}#d-trick:focus-visible~.tabs label[for=d-trick]{outline:2px solid var(--ember);outline-offset:2px}
#d-leak:checked~.tabs label[for=d-leak]{background:var(--ink);color:var(--bone);border-color:var(--ink)}#d-leak:checked~.stage .s-leak{display:block}#d-leak:focus-visible~.tabs label[for=d-leak]{outline:2px solid var(--ember);outline-offset:2px}
#d-ask:checked~.tabs label[for=d-ask]{background:var(--ink);color:var(--bone);border-color:var(--ink)}#d-ask:checked~.stage .s-ask{display:block}#d-ask:focus-visible~.tabs label[for=d-ask]{outline:2px solid var(--ember);outline-offset:2px}
/* ---------- motion: CSS only, no scripts ---------- */
@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes pop{0%{opacity:0;transform:scale(0)}70%{opacity:1;transform:scale(1.3)}100%{opacity:1;transform:scale(1)}}
@keyframes fill{from{width:0}}
@keyframes kb{from{transform:scale(1.03) translate(0,0)}to{transform:scale(1.13) translate(-1.2%,-1.5%)}}
@keyframes flicker{0%,100%{opacity:.75}12%{opacity:.95}24%{opacity:.7}38%{opacity:1}52%{opacity:.8}66%{opacity:.98}80%{opacity:.72}}
@keyframes ember{0%{transform:translate(0,0) scale(1);opacity:0}8%{opacity:1}65%{opacity:.85}100%{transform:translate(var(--dx),-78vh) scale(.35);opacity:0}}
@keyframes spin{to{transform:rotateY(360deg)}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes shine{0%{background-position:160% 0}55%,100%{background-position:-60% 0}}
@keyframes sweep{0%,72%{left:-60%}100%{left:140%}}
@keyframes marquee{to{transform:translateX(-50%)}}
@keyframes turn{to{transform:rotate(360deg)}}
@keyframes breathe{0%,100%{opacity:.55;transform:scale(.96)}50%{opacity:1;transform:scale(1.04)}}
@keyframes ping{0%{box-shadow:0 0 0 0 rgba(255,91,31,.55)}100%{box-shadow:0 0 0 10px rgba(255,91,31,0)}}
@keyframes mark{from{background-size:0% 100%;color:var(--bone)}to{background-size:100% 100%;color:#1A0802}}
@keyframes scn{from{opacity:0;transform:translateY(10px) scale(.99)}to{opacity:1;transform:none}}
@keyframes rv{from{opacity:0;transform:translateY(46px)}to{opacity:1;transform:none}}
.in{animation:rise .7s cubic-bezier(.2,.8,.2,1) var(--at,0s) both}
.pop{display:inline-block;animation:pop .45s cubic-bezier(.3,1.6,.5,1) var(--at,0s) both}
.bar i{animation:fill 1.6s cubic-bezier(.2,.8,.2,1) var(--at,0s) both}
h1 mark{background-repeat:no-repeat;background-size:100% 100%;animation:mark .9s cubic-bezier(.2,.8,.2,1) .8s both}
.hero .art{animation:kb 42s ease-in-out infinite alternate;transform-origin:45% 70%}
.glow{position:absolute;left:36%;top:78%;width:70vw;height:70vw;max-width:1100px;max-height:1100px;transform:translate(-50%,-50%);z-index:-1;pointer-events:none;background:radial-gradient(circle,rgba(255,128,48,.30),rgba(255,91,31,.08) 38%,transparent 62%);mix-blend-mode:screen;animation:flicker 3.4s steps(1,end) infinite}
.embers{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
.embers i{position:absolute;left:var(--x);bottom:-8px;width:var(--s);height:var(--s);border-radius:50%;background:#FFC38A;box-shadow:0 0 6px 2px rgba(255,120,40,.85);opacity:0;animation:ember var(--t) linear var(--d) infinite}
.status .live{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--ember);margin-right:10px;vertical-align:1px;animation:ping 1.8s ease-out infinite}
.btn.ember{position:relative;overflow:hidden}
.btn.ember:after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.5),transparent);transform:skewX(-20deg);animation:sweep 5.5s ease-in-out 2.5s infinite}
.btn{transition:transform .25s ease,box-shadow .25s ease}.btn:hover{transform:translateY(-2px)}
/* the coin */
.coin3d{position:relative;width:var(--size,120px);height:var(--size,120px);perspective:700px;animation:bob 6s ease-in-out infinite;filter:drop-shadow(0 14px 28px rgba(255,91,31,.45))}
.coin3d .spin{position:absolute;inset:0;transform-style:preserve-3d;animation:spin 9s linear infinite}
.coin3d .face,.coin3d i{position:absolute;inset:0;border-radius:50%}
.coin3d i{background:radial-gradient(circle at 40% 35%,#D9561A,#9A2C07);transform:translateZ(calc(var(--z)*1px))}
.coin3d .face{display:grid;place-items:center;padding-top:calc(var(--size,120px)*.04);font:700 calc(var(--size,120px)*.52)/1 Cinzel,serif;color:#2A0D02;background:radial-gradient(circle at 35% 30%,#FFD9B5,#FF8A3D 30%,#E0430E 68%,#7E1E05);box-shadow:inset 0 -6px 10px rgba(0,0,0,.35),inset 0 6px 8px rgba(255,255,255,.45);backface-visibility:hidden;overflow:hidden}
.coin3d .face:after{content:"";position:absolute;inset:7%;border-radius:50%;border:1.5px solid rgba(42,13,2,.3)}
.coin3d .face:before{content:"";position:absolute;inset:0;border-radius:50%;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.6) 50%,transparent 62%);background-size:260% 100%;animation:shine 4.5s ease-in-out infinite}
.coin3d .front{transform:translateZ(6px)}
.coin3d .back{transform:rotateY(180deg) translateZ(6px)}
.pwrap{position:relative}
.pwrap .coin3d{position:absolute;right:-30px;top:-58px;z-index:2}
.pwrap .ph{justify-content:flex-start;gap:10px}
.fcoin{display:flex;justify-content:center;margin:0 0 30px}
/* marquee */
.marquee{background:var(--night);color:var(--muted);border-top:1px solid var(--line);border-bottom:1px solid var(--line);overflow:hidden;padding:18px 0;position:relative}
.marquee:before,.marquee:after{content:"";position:absolute;top:0;bottom:0;width:120px;z-index:1;pointer-events:none}
.marquee:before{left:0;background:linear-gradient(90deg,var(--night),transparent)}.marquee:after{right:0;background:linear-gradient(270deg,var(--night),transparent)}
.track{display:flex;gap:48px;width:max-content;animation:marquee 48s linear infinite}
.track span{display:inline-flex;align-items:center;gap:14px;white-space:nowrap}
.track span:before{content:"";width:9px;height:9px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FFD2A8,#FF8A3D 40%,#E0430E)}
.marquee:hover .track{animation-play-state:paused}
/* open vault dial */
.vgrid{display:grid;grid-template-columns:1.2fr .8fr;gap:48px;align-items:center}
.dial{position:relative;width:min(340px,80vw);aspect-ratio:1;margin:0 auto}
.ring{position:absolute;border-radius:50%}
.r1{inset:0;background:repeating-conic-gradient(rgba(246,241,231,.45) 0deg 1deg,transparent 1deg 6deg);-webkit-mask:radial-gradient(circle,transparent 63%,#000 64%,#000 71%,transparent 72%);mask:radial-gradient(circle,transparent 63%,#000 64%,#000 71%,transparent 72%);animation:turn 70s linear infinite}
.r2{inset:13%;border:1.5px dashed rgba(255,138,61,.55);animation:turn 38s linear infinite reverse}
.r3{inset:24%;background:radial-gradient(circle,rgba(255,110,40,.35),transparent 68%);animation:breathe 3.6s ease-in-out infinite}
.dialcoin{position:absolute;inset:0;display:grid;place-items:center}
/* small life everywhere */
.plate{transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s ease,border-color .35s ease}
.plate:hover{transform:translateY(-6px);border-color:#E7B48F;box-shadow:0 1px 0 #fff inset,0 34px 60px -30px rgba(255,91,31,.38)}
.plate:hover .num{text-shadow:0 0 18px rgba(255,91,31,.55)}
.st.now{animation:ping 1.8s ease-out infinite}
.tabs label{transition:background .25s ease,color .25s ease,border-color .25s ease,transform .25s ease}.tabs label:hover{transform:translateX(4px)}
.scn{animation:scn .45s cubic-bezier(.2,.8,.2,1) both}
.lane li{animation:rise .4s ease both;animation-delay:calc(var(--i,0)*.16s + .25s)}
.result{animation:rise .45s ease .95s both}
details summary{transition:color .2s ease}details summary:hover{color:var(--ember)}
.links2 a{transition:background .2s ease,transform .2s ease}.links2 a:hover{transform:translateY(-2px)}
@supports (animation-timeline: view()){
 section:not(.hero) .eyebrow,section:not(.hero) h2,section:not(.hero) .sub,.plate,.rules,.vaultbox,.step,.prin>div,section details,.demo,.links2,.dial,.log article{animation:rv linear both;animation-timeline:view();animation-range:entry 5% cover 26%}
 .plate:nth-child(2),.prin>div:nth-child(2){animation-range:entry 12% cover 30%}
 .plate:nth-child(3),.prin>div:nth-child(3){animation-range:entry 19% cover 34%}
 .plate:nth-child(4),.prin>div:nth-child(4){animation-range:entry 26% cover 38%}
}
/* text pages */
.page{background:var(--paper);padding:72px 0 110px}
.prose{max-width:760px}
.prose h1{font:500 clamp(40px,5vw,64px)/1.05 Cinzel,serif;color:var(--ink);text-shadow:none;margin:0 0 24px}
.prose h2{font:700 26px/1.2 "Inter Tight",sans-serif;letter-spacing:-.02em;margin:40px 0 10px}
.prose p,.prose li{color:#3E352B}
.prose .mono{color:var(--ink2)}
@media (max-width:900px){
 .links{display:none}.hgrid{grid-template-columns:1fr;padding:96px 20px 48px}.w{padding:0 20px}nav{padding:18px 20px}
 .plates,.prin{grid-template-columns:1fr 1fr}.split{grid-template-columns:1fr}.vaultbox{grid-template-columns:1fr}
 .demo{grid-template-columns:1fr}.vgrid{grid-template-columns:1fr}.pwrap .coin3d{right:-6px;top:-46px;--size:84px!important}.lane{grid-template-columns:1fr}.log article{grid-template-columns:1fr;gap:6px}
 .step{grid-template-columns:56px 1fr}.st{grid-column:2;justify-self:start}section{padding:80px 0}.credit{left:20px}
}
@media (max-width:560px){.plates,.prin{grid-template-columns:1fr}nav .btn{display:none}.hero .art{object-position:46% 70%}}
@media (prefers-reduced-motion: reduce){*,*:before,*:after{animation:none!important;transition:none!important}.embers,.glow{display:none}}
`;
