export default function Estilos() {
  return (
    <style>{`
.tt-float{animation:tt-float 3s ease-in-out infinite}
.tt-pulse{animation:tt-pulse 2s ease-in-out infinite}
.tt-spin{animation:tt-spin 12s linear infinite}
.tt-dash{animation:tt-dash 6s linear infinite}
.tt-pop{animation:tt-pop .45s cubic-bezier(.2,1.4,.4,1) both}
.tt-chest{animation:tt-chest 1.6s ease-in-out infinite}
.tt-glow{animation:tt-glow 2.4s ease-in-out infinite}
.tt-slide{animation:tt-slide .35s ease both}
.tt-crece{transform-box:fill-box;transform-origin:50% 100%;animation:tt-crece .7s cubic-bezier(.2,1.2,.4,1) both}
.tt-holo{position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:linear-gradient(115deg,transparent 30%,rgba(125,211,252,.13) 42%,rgba(244,114,182,.13) 50%,rgba(250,204,21,.13) 58%,transparent 70%);background-size:250% 100%;animation:tt-holo 7s ease-in-out infinite}
.tt-tile{transform-box:fill-box;transform-origin:center;transition:transform .22s ease,filter .22s ease;cursor:pointer}
.tt-tile:hover{transform:translateY(-4px) scale(1.05);filter:drop-shadow(0 8px 6px rgba(0,0,0,.45))}
.tt-entra{transform-box:fill-box;transform-origin:center;animation:tt-entra .55s cubic-bezier(.2,1.2,.4,1) both;animation-delay:calc(var(--d) * 16ms)}
.tt-onda{transform-box:fill-box;transform-origin:center;animation:tt-onda 1.2s ease-out both}
.tt-sello{transform-box:fill-box;transform-origin:center;animation:tt-sello .9s cubic-bezier(.2,1.4,.4,1) both}
.tt-flota{animation:tt-flota 2.6s ease-out both}
.tt-salto{animation:tt-salto .24s ease-out}
.tt-barrido{animation:tt-barrido 4.5s ease-in-out infinite}
.tt-sheet{animation:tt-sheet .4s cubic-bezier(.2,.9,.3,1) both}
.tt-fade{animation:tt-fade .28s ease both}
.tt-toast{animation:tt-toast .5s cubic-bezier(.2,1.2,.4,1) both}
.tt-avion{animation:tt-avion 7s ease-in-out infinite}
.tt-latido{animation:tt-latido 1.4s ease-in-out infinite}
.tt-llena{animation:tt-llena 1s cubic-bezier(.2,.9,.3,1) both}
.tt-brillo-txt{background:linear-gradient(100deg,#fde68a 0%,#fff 45%,#fbbf24 60%,#fde68a 100%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:tt-brillotxt 3.6s linear infinite}
@keyframes tt-entra{from{opacity:0;transform:scale(.6) translateY(10px)}to{opacity:1;transform:none}}
@keyframes tt-onda{0%{transform:scale(.3);opacity:.95}100%{transform:scale(2.6);opacity:0}}
@keyframes tt-sello{0%{transform:scale(2.2) rotate(-14deg);opacity:0}55%{transform:scale(.92) rotate(3deg);opacity:1}100%{transform:scale(1) rotate(0)}}
@keyframes tt-flota{0%{transform:translateY(0);opacity:0}12%{opacity:1}100%{transform:translateY(-70px);opacity:0}}
@keyframes tt-salto{0%{transform:translateY(0)}45%{transform:translateY(-16px)}100%{transform:translateY(0)}}
@keyframes tt-barrido{0%{transform:translateX(-80px)}60%,100%{transform:translateX(230px)}}
@keyframes tt-sheet{from{opacity:0;transform:translateY(46px) scale(.97)}to{opacity:1;transform:none}}
@keyframes tt-fade{from{opacity:0}to{opacity:1}}
@keyframes tt-toast{from{opacity:0;transform:translateY(-26px) scale(.9)}to{opacity:1;transform:none}}
@keyframes tt-avion{0%,100%{transform:translate(0,0) rotate(0)}50%{transform:translate(-18px,-12px) rotate(-3deg)}}
@keyframes tt-latido{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes tt-llena{from{width:0}}
@keyframes tt-brillotxt{to{background-position:-220% 0}}
[data-motion='reduce'] [class*='tt-']{animation:none!important;transition:none!important}
[data-motion='reduce'] .tt-brillo-txt{color:#fde68a;background:none}
@media (prefers-reduced-motion:reduce){[class*='tt-']{animation:none!important;transition:none!important}.tt-brillo-txt{color:#fde68a;background:none}}
@keyframes tt-crece{from{transform:scaleY(.2);opacity:0}to{transform:none;opacity:1}}
@keyframes tt-holo{0%,100%{background-position:100% 0}50%{background-position:0 0}}
@keyframes tt-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes tt-pulse{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes tt-spin{to{transform:rotate(360deg)}}
@keyframes tt-dash{to{stroke-dashoffset:-60}}
@keyframes tt-pop{0%{transform:scale(.6) rotate(-6deg);opacity:0}100%{transform:scale(1) rotate(0);opacity:1}}
@keyframes tt-chest{0%,100%{transform:rotate(-4deg) scale(1)}50%{transform:rotate(4deg) scale(1.06)}}
@keyframes tt-glow{0%,100%{filter:drop-shadow(0 0 2px currentColor)}50%{filter:drop-shadow(0 0 10px currentColor)}}
@keyframes tt-slide{from{transform:translateX(24px);opacity:0}to{transform:none;opacity:1}}
[data-motion='reduce'] .tt-float,[data-motion='reduce'] .tt-pulse,[data-motion='reduce'] .tt-spin,[data-motion='reduce'] .tt-dash,[data-motion='reduce'] .tt-pop,[data-motion='reduce'] .tt-chest,[data-motion='reduce'] .tt-glow,[data-motion='reduce'] .tt-slide,[data-motion='reduce'] .tt-crece,[data-motion='reduce'] .tt-holo{animation:none!important}
[data-motion='reduce'] .tt-holo{background-position:50% 0}
@media (prefers-reduced-motion:reduce){.tt-float,.tt-pulse,.tt-spin,.tt-dash,.tt-pop,.tt-chest,.tt-glow,.tt-slide,.tt-crece,.tt-holo{animation:none!important}.tt-holo{background-position:50% 0}}
.tt-root{--tt-bg:#050505;--tt-em:#10B981;--tt-ag:#C0C0C0;--tt-au:#fbbf24}
.tt-cubo{transform-style:preserve-3d}
.tt-cubo .tt-cara{position:absolute;inset:0;backface-visibility:hidden}
[data-motion='reduce'] .tt-cubo{transition:none!important}
`}</style>
  );
}
