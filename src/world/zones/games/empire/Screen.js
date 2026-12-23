// Robot Empire's screen: laid over the game while one plays — the map of the world (./board.js), which one drags and
// zooms; a bar on top (the season, the year, whose turn it is), a bar below (one's money, the share of the world
// each empire holds, the end of the turn); the card of the land one has chosen — what stands there, what may be
// bought, where its robots may go —; and sheets over it all: the first page, the choice of an empire and of how hard
// the game is, a table being made up, an attack and its chances, the treasury in spring, the dispatches, who holds
// what (and how that went, year after year), the rules.
//
// One plays with the pointer alone: a land of one's own, then the land its robots should go to — a sheet asks how
// many; everything else is a button that says what it does. A season is played by all the empires at once: what one
// orders is drawn on the map (an arrow, and how many go) and waits there until one says OK, and everybody has. The
// screen decides nothing: what may be done is the rules' (./rules.js), what is done goes
// through the session (`ctl`, see Empire.js), which is told and tells back. Its styles come with it, so that
// nothing of it is in the page while the game's switch is off.
import { LANDS, REGIONS } from './map.js';
import { makeBoard, landNear, ICONS, FLAGS } from './board.js';
import { EMPIRE, EMPIRES, LEVELS, TERRAIN, HOMES, REGION_LANDS, landsOf, incomeOf, incomeParts, yieldOf, wayBetween, attackOf, defenceOf, attackParts, defenceParts, forecast, refuses, costOf, knows, roughly, between, moves } from './rules.js';

const CSS = `
.robot-empire { position: absolute; inset: 0; display: none; z-index: 15; pointer-events: auto; overflow: hidden; background: #2c6388; color: #f4efe2; font: 14px/1.35 'Avenir Next', 'Segoe UI', system-ui, -apple-system, sans-serif; -webkit-user-select: none; user-select: none; }
.robot-empire.on { display: block; }
.robot-empire * { box-sizing: border-box; }
.robot-empire button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; padding: 0; text-align: left; }
.robot-empire button:disabled { cursor: default; opacity: 0.45; }
.re-map { position: absolute; inset: 0; width: 100%; height: 100%; display: block; cursor: grab; touch-action: none; }
.re-map.drag { cursor: grabbing; }
.re-ic { display: inline-block; width: 1.15em; height: 1.15em; vertical-align: -0.2em; flex: none; }
.re-ic svg { display: block; width: 100%; height: 100%; }
.re-top, .re-bar { position: absolute; left: 0; right: 0; display: flex; align-items: center; gap: 12px; background: rgba(13, 19, 30, 0.9); }
.re-top { top: 0; min-height: 46px; padding: calc(4px + var(--safe-t, 0px)) calc(10px + var(--safe-r, 0px)) 4px calc(10px + var(--safe-l, 0px)); border-bottom: 1px solid rgba(242, 193, 78, 0.4); }
.re-bar { bottom: 0; min-height: 62px; padding: 8px calc(12px + var(--safe-r, 0px)) calc(8px + var(--safe-b, 0px)) calc(12px + var(--safe-l, 0px)); border-top: 1px solid rgba(242, 193, 78, 0.4); }
.re-x { width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; background: rgba(255, 255, 255, 0.1) !important; font-size: 15px; flex: none; }
.re-x:hover { background: rgba(255, 255, 255, 0.22) !important; }
.re-title { font: 700 17px/1 Georgia, 'Times New Roman', serif; letter-spacing: 0.14em; color: #f2c14e; white-space: nowrap; }
.re-when { display: flex; align-items: center; gap: 8px; white-space: nowrap; font-weight: 600; }
.re-pips { display: flex; gap: 3px; }
.re-pips i { width: 9px; height: 9px; border-radius: 50%; background: rgba(255, 255, 255, 0.2); }
.re-pips i.on { box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.85); }
.re-pips i:nth-child(1).on { background: #7fd66b; } .re-pips i:nth-child(2).on { background: #f6d24a; } .re-pips i:nth-child(3).on { background: #ee8a3a; } .re-pips i:nth-child(4).on { background: #cfe9ff; }
.re-turn { padding: 5px 12px; border-radius: 999px; font-weight: 700; white-space: nowrap; background: var(--tone, rgba(255, 255, 255, 0.14)); color: #10141c; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.re-turn.wait { background: rgba(255, 255, 255, 0.12); color: #f4efe2; box-shadow: inset 4px 0 0 var(--tone, #888); }
.re-clock { font: 700 15px/1 ui-monospace, 'SF Mono', Menlo, monospace; color: #f2c14e; white-space: nowrap; }
.re-clock.low { color: #ff7a5c; }
.re-gap { flex: 1; }
.re-btn { padding: 7px 12px !important; border-radius: 10px; background: rgba(255, 255, 255, 0.1) !important; white-space: nowrap; font-weight: 600; }
.re-btn:hover { background: rgba(255, 255, 255, 0.2) !important; }
.re-purse { display: flex; align-items: center; gap: 9px; white-space: nowrap; }
.re-purse .re-ic { width: 30px; height: 30px; }
.re-purse b { display: block; font-size: 20px; line-height: 1.05; }
.re-purse small { display: block; font-size: 11.5px; color: rgba(244, 239, 226, 0.72); }
.re-world { flex: 1; min-width: 0; display: grid; gap: 4px; }
.re-end { padding: 13px 22px !important; border-radius: 13px; background: linear-gradient(#f7d266, #e9a82c) !important; color: #2a1d05 !important; font-weight: 800; font-size: 15.5px; white-space: nowrap; box-shadow: 0 3px 0 #9a6a10; flex: none; }
.re-end:hover:not(:disabled) { filter: brightness(1.08); }
.re-end:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 1px 0 #9a6a10; }
.re-end.nudge { animation: re-nudge 1.4s ease-in-out infinite; }
@keyframes re-nudge { 50% { box-shadow: 0 3px 0 #9a6a10, 0 0 0 6px rgba(247, 210, 102, 0.35); } }
.re-card { position: absolute; left: calc(10px + var(--safe-l, 0px)); bottom: calc(72px + var(--safe-b, 0px)); width: 322px; max-height: calc(100% - 136px - var(--safe-b, 0px)); overflow-y: auto; border-radius: 14px; background: rgba(15, 21, 32, 0.94); border: 1px solid rgba(255, 255, 255, 0.16); box-shadow: 0 10px 34px rgba(0, 0, 0, 0.45); display: none; touch-action: pan-y; -webkit-overflow-scrolling: touch; }
.re-card.on { display: block; }
.re-card header { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); box-shadow: inset 6px 0 0 var(--tone, #888); border-radius: 14px 14px 0 0; }
.re-card header div { flex: 1; min-width: 0; }
.re-card header b { display: block; font: 700 18px/1.15 Georgia, 'Times New Roman', serif; }
.re-card header small { display: block; font-size: 12px; color: rgba(244, 239, 226, 0.75); }
.re-sec { padding: 9px 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: grid; gap: 6px; }
.re-sec:last-child { border-bottom: 0; }
.re-sec > small { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(244, 239, 226, 0.6); }
.re-force { display: flex; align-items: baseline; gap: 7px; }
.re-force b { font-size: 17px; }
.re-force small { color: rgba(244, 239, 226, 0.7); font-size: 12px; }
.re-note { font-size: 12.5px; color: rgba(244, 239, 226, 0.78); }
.re-buy { display: grid; grid-template-columns: 1fr auto auto; align-items: center; gap: 8px; }
.re-buy span { min-width: 0; }
.re-buy span small { display: block; font-size: 11.5px; color: rgba(244, 239, 226, 0.66); }
.re-step { display: flex; align-items: center; background: rgba(255, 255, 255, 0.08); border-radius: 9px; }
.re-step button { width: 30px; height: 32px; text-align: center; font-size: 17px; font-weight: 700; }
.re-step button:hover:not(:disabled) { background: rgba(255, 255, 255, 0.14) !important; border-radius: 9px; }
.re-step b { min-width: 30px; text-align: center; }
.re-go { padding: 8px 12px !important; border-radius: 9px; background: #f2c14e !important; color: #2a1d05 !important; font-weight: 800; white-space: nowrap; text-align: center !important; }
.re-go:hover:not(:disabled) { filter: brightness(1.08); }
.re-row { display: flex; align-items: center; gap: 8px; width: 100%; padding: 8px 10px !important; border-radius: 9px; background: rgba(255, 255, 255, 0.07) !important; box-shadow: inset 4px 0 0 var(--tone, transparent); }
.re-row:hover:not(:disabled) { background: rgba(255, 255, 255, 0.16) !important; }
.re-row span { flex: 1; min-width: 0; }
.re-row span small { display: block; font-size: 11.5px; color: rgba(244, 239, 226, 0.68); }
.re-row em { font-style: normal; font-weight: 800; white-space: nowrap; }
.re-good { color: #7fe08a; } .re-fair { color: #f6d24a; } .re-poor { color: #ff8266; } .re-dim { color: rgba(244, 239, 226, 0.6); }
.re-feed { position: absolute; right: calc(10px + var(--safe-r, 0px)); top: calc(56px + var(--safe-t, 0px)); width: min(300px, 46%); display: flex; flex-direction: column; gap: 4px; pointer-events: none; }
.re-feed button { pointer-events: auto; padding: 5px 10px !important; border-radius: 9px; background: rgba(13, 19, 30, 0.82) !important; font-size: 12.5px; box-shadow: inset 4px 0 0 var(--tone, #888); animation: re-fade 12s forwards; }
@keyframes re-fade { 0% { opacity: 0; transform: translateX(12px); } 3% { opacity: 1; transform: none; } 85% { opacity: 1; } 100% { opacity: 0; } }
.re-coach { position: absolute; left: 50%; top: calc(56px + var(--safe-t, 0px)); transform: translateX(-50%); max-width: min(520px, calc(100% - 24px)); padding: 9px 16px; border-radius: 12px; background: rgba(247, 210, 102, 0.96); color: #2a1d05; font-weight: 700; text-align: center; box-shadow: 0 6px 22px rgba(0, 0, 0, 0.35); display: none; pointer-events: none; }
.re-coach.on { display: block; }
.re-coach small { display: block; font-weight: 600; font-size: 12px; opacity: 0.8; }
.re-report { position: absolute; left: 50%; top: calc(112px + var(--safe-t, 0px)); transform: translateX(-50%); width: min(430px, calc(100% - 24px)); padding: 12px 16px; border-radius: 14px; background: rgba(15, 21, 32, 0.96); border: 2px solid #888; box-shadow: 0 10px 34px rgba(0, 0, 0, 0.5); display: none; cursor: pointer; }
.re-report.on { display: block; animation: re-pop 0.25s; }
@keyframes re-pop { 0% { transform: translateX(-50%) scale(0.9); opacity: 0; } }
.re-report.win { border-color: #7fe08a; } .re-report.loss { border-color: #ff8266; }
.re-report b { display: block; font: 700 19px/1.2 Georgia, 'Times New Roman', serif; }
.re-report.win b { color: #9cf0a6; } .re-report.loss b { color: #ffa08a; }
.re-report table { width: 100%; border-collapse: collapse; margin-top: 7px; font-size: 13px; }
.re-report td { padding: 3px 0; } .re-report td:last-child { text-align: right; font-weight: 700; }
.re-report td i:not(.re-flag) { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: var(--tone, #888); margin-right: 6px; }
.re-tip { position: absolute; padding: 5px 9px; border-radius: 8px; background: rgba(13, 19, 30, 0.92); font-size: 12.5px; pointer-events: none; display: none; white-space: nowrap; box-shadow: inset 4px 0 0 var(--tone, #888); z-index: 2; }
.re-tip.on { display: block; }
.re-zoom { position: absolute; right: calc(10px + var(--safe-r, 0px)); bottom: calc(76px + var(--safe-b, 0px)); display: grid; gap: 6px; }
.re-zoom button { width: 40px; height: 38px; border-radius: 10px; background: rgba(13, 19, 30, 0.86) !important; text-align: center; font-weight: 800; font-size: 18px; border: 1px solid rgba(255, 255, 255, 0.16) !important; }
.re-zoom button.txt { font-size: 10.5px; letter-spacing: 0.03em; }
.re-zoom button:hover { background: rgba(40, 52, 72, 0.95) !important; }
.re-toasts { position: absolute; left: 50%; bottom: calc(84px + var(--safe-b, 0px)); transform: translateX(-50%); display: flex; flex-direction: column-reverse; align-items: center; gap: 6px; pointer-events: none; width: min(560px, calc(100% - 24px)); z-index: 4; }
.re-toasts div { padding: 8px 14px; border-radius: 11px; background: rgba(13, 19, 30, 0.94); border: 1px solid rgba(255, 255, 255, 0.2); text-align: center; animation: re-toast 4.2s forwards; }
.re-toasts div.bad { border-color: #ff8266; } .re-toasts div.good { border-color: #7fe08a; }
@keyframes re-toast { 0% { opacity: 0; transform: translateY(8px); } 6% { opacity: 1; transform: none; } 84% { opacity: 1; } 100% { opacity: 0; } }
.re-veil { position: absolute; inset: 0; display: none; place-items: center; background: rgba(6, 10, 18, 0.58); padding: calc(10px + var(--safe-t, 0px)) 10px calc(10px + var(--safe-b, 0px)); z-index: 5; }
.re-veil.on { display: grid; }
.re-veil.clear { background: rgba(6, 10, 18, 0.25); }
.re-sheet { width: min(720px, 100%); max-height: 100%; overflow-y: auto; border-radius: 18px; background: #121a27; border: 1px solid rgba(242, 193, 78, 0.5); padding: 18px 20px; box-shadow: 0 18px 60px rgba(0, 0, 0, 0.55); touch-action: pan-y; -webkit-overflow-scrolling: touch; }
.re-sheet.narrow { width: min(470px, 100%); }
.re-sheet.wide { width: min(960px, 100%); }
.re-sheet h1 { margin: 0 0 4px; font: 700 clamp(26px, 5vw, 38px)/1.1 Georgia, 'Times New Roman', serif; letter-spacing: 0.1em; color: #f2c14e; text-align: center; }
.re-sheet h2 { margin: 0 0 6px; font: 700 22px/1.2 Georgia, 'Times New Roman', serif; }
.re-sheet h3 { margin: 14px 0 4px; font: 700 15px/1.2 Georgia, 'Times New Roman', serif; color: #f2c14e; }
.re-sheet p { margin: 0 0 10px; color: rgba(244, 239, 226, 0.86); }
.re-sheet p.lead { text-align: center; }
.re-sheet ul { margin: 0 0 8px; padding-left: 18px; color: rgba(244, 239, 226, 0.86); }
.re-sheet li { margin: 2px 0; }
.re-sheet footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 14px; }
.re-sheet footer .re-btn { padding: 10px 16px !important; }
.re-sheet footer .re-go { padding: 10px 18px !important; font-size: 15px; }
.re-menu { display: grid; gap: 8px; margin: 14px 0 4px; }
.re-big { display: flex; align-items: center; gap: 12px; padding: 12px 14px !important; border-radius: 13px; background: rgba(255, 255, 255, 0.07) !important; border: 1px solid rgba(255, 255, 255, 0.14) !important; box-shadow: inset 6px 0 0 var(--tone, #f2c14e); }
.re-big:hover { background: rgba(242, 193, 78, 0.2) !important; border-color: rgba(242, 193, 78, 0.7) !important; }
.re-big span { flex: 1; min-width: 0; font-weight: 700; font-size: 16px; }
.re-big span small { display: block; font-weight: 500; font-size: 12.5px; color: rgba(244, 239, 226, 0.72); }
.re-empires { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 8px; margin-top: 10px; }
.re-emp { display: grid; gap: 3px; align-content: start; padding: 10px 12px 11px !important; border-radius: 13px; background: rgba(255, 255, 255, 0.06) !important; border: 1px solid rgba(255, 255, 255, 0.14) !important; border-top: 6px solid var(--tone, #888) !important; }
.re-emp:hover:not(:disabled) { background: rgba(255, 255, 255, 0.14) !important; border-color: var(--tone, #888) !important; }
.re-emp b { font: 700 16px/1.2 Georgia, 'Times New Roman', serif; }
.re-emp small { font-size: 12px; color: rgba(244, 239, 226, 0.7); }
.re-emp span { font-size: 12.5px; font-weight: 700; color: #f2c14e; }
.re-emp em { font-style: normal; font-size: 12.5px; color: rgba(244, 239, 226, 0.84); }
.re-there { list-style: none; padding: 0 !important; display: grid; gap: 5px; }
.re-there li { padding: 7px 10px; border-radius: 9px; background: rgba(255, 255, 255, 0.07); box-shadow: inset 5px 0 0 var(--tone, #888); }
.re-vs { display: grid; grid-template-columns: 1fr auto 1fr; align-items: stretch; gap: 8px; margin: 8px 0 12px; }
.re-vs div { padding: 9px 11px; border-radius: 11px; background: rgba(255, 255, 255, 0.07); border-top: 5px solid var(--tone, #888); min-width: 0; }
.re-vs div b { display: block; font: 700 16px/1.2 Georgia, 'Times New Roman', serif; overflow: hidden; text-overflow: ellipsis; }
.re-vs div small { display: block; font-size: 12px; color: rgba(244, 239, 226, 0.75); }
.re-vs > i { align-self: center; font-style: normal; font-size: 22px; color: #f2c14e; }
.re-slide { display: grid; gap: 4px; margin: 6px 0; }
.re-slide label { display: flex; justify-content: space-between; align-items: baseline; font-weight: 600; }
.re-slide label b { font-size: 22px; }
.re-slide input { width: 100%; height: 30px; accent-color: #f2c14e; touch-action: pan-x; }
.re-quick { display: flex; flex-wrap: wrap; gap: 6px; }
.re-quick button { padding: 6px 11px !important; border-radius: 8px; background: rgba(255, 255, 255, 0.09) !important; font-weight: 600; font-size: 12.5px; }
.re-quick button:hover { background: rgba(255, 255, 255, 0.2) !important; }
.re-quick button.on { background: rgba(242, 193, 78, 0.28) !important; box-shadow: inset 0 0 0 1px #f2c14e; }
.re-odds { margin: 12px 0 4px !important; padding: 10px 12px; border-radius: 11px; background: rgba(255, 255, 255, 0.06); }
.re-odds b { font-size: 24px; margin-right: 6px; }
.re-odds small { display: block; font-size: 12.5px; color: rgba(244, 239, 226, 0.75); }
.re-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.re-table th { text-align: left; font-weight: 600; color: rgba(244, 239, 226, 0.6); padding: 3px 6px 3px 0; }
.re-table td { padding: 4px 6px 4px 0; border-top: 1px solid rgba(255, 255, 255, 0.08); vertical-align: top; }
.re-table td i:not(.re-flag) { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: var(--tone, #888); margin-right: 6px; }
@media (max-width: 760px) {
  .re-title { display: none; }
  .re-top { gap: 8px; } .re-bar { gap: 10px; }
  .re-btn.re-help { padding: 7px 12px !important; font-size: 16px; } .re-btn.re-help span { display: none; }
  .re-card { left: 0; right: 0; width: auto; bottom: calc(62px + var(--safe-b, 0px)); max-height: 46%; border-radius: 14px 14px 0 0; border-width: 1px 0 0; }
  .re-feed { left: calc(8px + var(--safe-l, 0px)); right: auto; width: min(250px, 66%); top: calc(128px + var(--safe-t, 0px)); }
  .re-feed button { font-size: 11.5px; padding: 4px 8px !important; }
  .re-zoom { top: calc(54px + var(--safe-t, 0px)); bottom: auto; gap: 4px; }
  .re-zoom button { width: 36px; height: 34px; }
  .re-coach { left: calc(8px + var(--safe-l, 0px)); right: calc(52px + var(--safe-r, 0px)); transform: none; max-width: none; top: calc(54px + var(--safe-t, 0px)); padding: 7px 10px; font-size: 13px; }
  .re-coach small { font-size: 11px; }
  .re-report { top: calc(54px + var(--safe-t, 0px)); z-index: 3; }
  .re-card { font-size: 13.5px; } .re-card header b { font-size: 16.5px; }
  .re-sec { padding: 7px 10px; gap: 5px; }
  .re-purse b { font-size: 17px; } .re-purse .re-ic { width: 24px; height: 24px; }
  .re-end { padding: 12px 14px !important; }
  .re-sheet { padding: 14px 14px; }
  .re-toasts { bottom: auto; top: calc(56px + var(--safe-t, 0px)); flex-direction: column; }
}
.re-flag { display: inline-block; width: 1.5em; height: 1em; border-radius: 2px; overflow: hidden; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6), 0 1px 3px rgba(0, 0, 0, 0.4); vertical-align: -0.14em; flex: none; margin-right: 0.4em; }
.re-flag svg { display: block; width: 100%; height: 100%; }
.re-flag.mid { width: 33px; height: 22px; border-radius: 3px; margin-right: 0; }
.re-flag.big { width: 57px; height: 38px; border-radius: 3px; margin: 0 0 5px; }
.re-flags { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 10px 0 12px; }
.re-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #b0a890; margin-right: 0.5em; }
.re-top, .re-bar { background: linear-gradient(180deg, rgba(25, 33, 48, 0.97), rgba(11, 16, 26, 0.97)); box-shadow: 0 0 18px rgba(0, 0, 0, 0.5); }
.re-top { border-bottom: 1px solid rgba(242, 193, 78, 0.6); } .re-bar { border-top: 1px solid rgba(242, 193, 78, 0.6); }
.re-title { display: flex; align-items: center; gap: 8px; text-shadow: 0 1px 0 rgba(0, 0, 0, 0.6); }
.re-title .re-ic { width: 20px; height: 20px; }
.re-turn { display: flex; align-items: center; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 2px 6px rgba(0, 0, 0, 0.35); }
.re-turn span { overflow: hidden; text-overflow: ellipsis; }
.re-world { cursor: pointer; }
.re-shares { display: flex; gap: 6px; height: auto; background: none; border-radius: 0; overflow: hidden; }
.re-shares span { display: flex; align-items: center; padding: 2px 9px 2px 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.12); font-weight: 800; font-size: 12.5px; white-space: nowrap; }
.re-shares span.me { background: rgba(242, 193, 78, 0.24); border-color: #f2c14e; }
.re-shares span.free { color: rgba(244, 239, 226, 0.7); font-weight: 600; padding-left: 9px; }
.re-world:hover .re-shares span { border-color: rgba(255, 255, 255, 0.3); }
.re-goal { position: relative; height: 17px; border-radius: 9px; background: rgba(255, 255, 255, 0.08); overflow: hidden; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.5); color: #fff; }
.re-goal > i { position: absolute; left: 0; top: 0; bottom: 0; min-width: 6px; border-radius: 9px; background: linear-gradient(#f9d976, #e6a82e); transition: width 0.5s; }
.re-goal em { position: relative; display: block; font: 700 11px/17px system-ui, sans-serif; font-style: normal; text-align: center; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 6px rgba(0, 0, 0, 0.6); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.re-goal .re-flag { width: 15px; height: 10px; }
@media (max-width: 760px) { .re-shares { display: none; } .re-goal { display: block !important; } .re-goal em { font-size: 10.5px; } }
.re-card { background: linear-gradient(180deg, rgba(27, 35, 51, 0.97), rgba(12, 17, 27, 0.97)); border: 1px solid rgba(242, 193, 78, 0.4); box-shadow: 0 16px 44px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.07); }
.re-card header { background: linear-gradient(90deg, rgba(255, 255, 255, 0.08), transparent); }
.re-sheet { background: linear-gradient(180deg, #1b2435, #0e1521); border: 1px solid rgba(242, 193, 78, 0.6); box-shadow: 0 26px 80px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.07); outline: 1px solid rgba(242, 193, 78, 0.16); outline-offset: -7px; }
.re-sheet h1 { text-shadow: 0 2px 0 rgba(0, 0, 0, 0.5), 0 0 26px rgba(242, 193, 78, 0.35); }
.re-go { background: linear-gradient(#f9d976, #e6a82e) !important; box-shadow: 0 2px 0 #9a6a10, inset 0 1px 0 rgba(255, 255, 255, 0.5); }
.re-go:active:not(:disabled) { transform: translateY(1px); box-shadow: 0 1px 0 #9a6a10; }
.re-row { background: linear-gradient(180deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.05)) !important; border: 1px solid rgba(255, 255, 255, 0.08) !important; }
.re-big { background: linear-gradient(180deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.04)) !important; }
.re-emp { background: linear-gradient(180deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.03)) !important; }
.re-coach { background: linear-gradient(#fbe08a, #f2c14e); border: 1px solid #fff3c4; box-shadow: 0 8px 26px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.6); }
.re-report { background: linear-gradient(180deg, #1d2738, #0f1622); }
.re-zoom button { background: linear-gradient(180deg, rgba(30, 40, 58, 0.94), rgba(13, 19, 30, 0.94)) !important; border: 1px solid rgba(242, 193, 78, 0.3) !important; }
.re-next { padding: 11px 13px !important; border-radius: 12px; background: rgba(255, 255, 255, 0.1) !important; border: 1px solid rgba(242, 193, 78, 0.45) !important; font-weight: 700; white-space: nowrap; flex: none; }
.re-next:hover:not(:disabled) { background: rgba(242, 193, 78, 0.22) !important; }
.re-next:disabled { opacity: 0.35; }
.re-next b, .re-news b { display: inline-block; min-width: 18px; margin-left: 6px; padding: 0 5px; border-radius: 9px; background: #f2c14e; color: #2a1d05; font-size: 12px; line-height: 18px; text-align: center; }
.re-news b:empty, .re-next b:empty { display: none; }
.re-levels { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0 4px; }
.re-levels button { flex: 1 1 150px; padding: 8px 11px !important; border-radius: 11px; background: rgba(255, 255, 255, 0.07) !important; border: 1px solid rgba(255, 255, 255, 0.14) !important; text-align: left; }
.re-levels button:hover { background: rgba(255, 255, 255, 0.14) !important; }
.re-levels button.on { background: rgba(242, 193, 78, 0.22) !important; border-color: #f2c14e !important; }
.re-levels b { display: block; font: 700 15px/1.2 Georgia, 'Times New Roman', serif; }
.re-levels small { display: block; font-size: 11.5px; color: rgba(244, 239, 226, 0.72); }
.re-start { justify-self: start; display: inline-block; padding: 1px 8px; border-radius: 8px; font: 700 11px/17px system-ui, sans-serif; font-style: normal; }
.re-start.easy { background: rgba(127, 224, 138, 0.2); color: #9cf0a6; } .re-start.medium { background: rgba(242, 193, 78, 0.2); color: #f2c14e; } .re-start.hard { background: rgba(255, 130, 102, 0.2); color: #ffa08a; }
.re-sum { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 14px; }
.re-sum td { padding: 5px 0; border-top: 1px solid rgba(255, 255, 255, 0.08); } .re-sum td:last-child { text-align: right; font-weight: 700; white-space: nowrap; }
.re-sum tr.total td { border-top: 2px solid rgba(242, 193, 78, 0.6); font-size: 17px; color: #f2c14e; }
.re-log { list-style: none; padding: 0 !important; margin: 8px 0 0; display: grid; gap: 4px; max-height: 52vh; overflow-y: auto; }
.re-log button { display: flex; gap: 8px; align-items: baseline; width: 100%; padding: 6px 9px !important; border-radius: 8px; background: rgba(255, 255, 255, 0.06) !important; text-align: left; box-shadow: inset 4px 0 0 var(--tone, #888); font-size: 13px; }
.re-log button:hover:not(:disabled) { background: rgba(255, 255, 255, 0.14) !important; }
.re-log small { flex: none; width: 78px; color: rgba(244, 239, 226, 0.6); font-size: 11.5px; }
.re-graph { display: block; width: 100%; height: auto; margin: 8px 0 2px; background: rgba(255, 255, 255, 0.04); border-radius: 10px; }
.re-bar-of { display: inline-block; vertical-align: middle; width: 70px; height: 8px; border-radius: 4px; background: rgba(255, 255, 255, 0.12); overflow: hidden; margin-right: 6px; } .re-bar-of u { display: block; height: 100%; background: #f2c14e; text-decoration: none; }
@media (max-width: 760px) { .re-next span, .re-news span { display: none; } .re-next { padding: 11px 9px !important; } .re-next::before { content: '▸▸'; } }
.re-when .tight { display: none; }
@media (max-width: 760px) { .re-pips, .re-when .wide { display: none; } .re-when .tight { display: inline; } .re-news, .re-help { padding: 7px 9px !important; } .re-top { gap: 6px; } }
@media (max-width: 760px) { .re-title { display: none; } .re-flag.big { width: 42px; height: 28px; } .re-flags { gap: 5px; } .re-flag.mid { width: 27px; height: 18px; } }
.re-order { display: flex; align-items: center; gap: 8px; padding: 6px 6px 6px 10px; border-radius: 9px; background: rgba(242, 193, 78, 0.12); box-shadow: inset 4px 0 0 #f2c14e; }
.re-order span { flex: 1; min-width: 0; } .re-order span small { display: block; font-size: 11.5px; color: rgba(244, 239, 226, 0.68); }
.re-order button { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; background: rgba(255, 255, 255, 0.12) !important; font-size: 13px; }
.re-order button:hover { background: rgba(255, 130, 102, 0.5) !important; }
.re-end b { display: inline-block; min-width: 18px; margin-left: 7px; padding: 0 5px; border-radius: 9px; background: #2a1d05; color: #f7d266; font-size: 12px; line-height: 18px; text-align: center; vertical-align: 1px; }
.re-end b:empty { display: none; }
.re-report table td:first-child { padding-right: 10px; }
.re-report td b, .re-what td b { display: inline; font: 700 13.5px/1.3 'Avenir Next', 'Segoe UI', system-ui, -apple-system, sans-serif; }
.re-report td { white-space: nowrap; } .re-report td:first-child { white-space: normal; }
.re-what td { font-size: 13px; } .re-what td:last-child { font-weight: 600; }
.re-report small { display: block; margin-top: 6px; font-size: 11.5px; color: rgba(244, 239, 226, 0.6); }
body.empire-open #ui .stick-zone, body.empire-open #ui .pads { display: none !important; }
body.empire-open > button[title="Show the keys of this game again"] { display: none !important; }
`;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n) => `$${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')}`;
const pct = (v) => `${Math.round(v * 100)}%`;
const rgb = (c, a = 1) => `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${a})`;
const toneOf = (e, a = 1) => (e < 0 ? `rgba(176, 168, 144, ${a})` : rgb(EMPIRES[e].tone, a));
export const robots = (n) => `${n} robot${n === 1 ? '' : 's'}`;
export const galleons = (n) => `${n} galleon${n === 1 ? '' : 's'}`;
const ic = (name, c = 'currentColor', e = 'rgba(12, 16, 24, 0.85)') => `<i class="re-ic">${ICONS[name](c, e)}</i>`;
/** The flag of empire `e`, as a small picture in a line of words (nothing for nobody's). */
const flagOf = (e, size = '') => (e >= 0 && FLAGS[e] ? `<i class="re-flag${size ? ` ${size}` : ''}">${FLAGS[e]}</i>` : '');
const times = (x) => `×${Math.round(x * 100) / 100}`;
const grade = (v) => (v < 0 ? 're-dim' : v >= 0.7 ? 're-good' : v >= 0.45 ? 're-fair' : 're-poor');
/** What is known of a number of robots, in a few signs: the number, '≤40', '100+', '?'. */
const short = (know, n) => (know === 2 ? String(n) : know === 1 ? (n > 100 ? '100+' : `≤${between(n)[1]}`) : '?');
const seasonsOf = (g) => (g.year - 1) * 4 + g.season + 1;

export class EmpireScreen {
  constructor(app) {
    this.app = app;
    if (!document.getElementById('empire-style')) { const st = document.createElement('style'); st.id = 'empire-style'; st.textContent = CSS; document.head.append(st); }
    const el = (this.el = document.createElement('div'));
    el.className = 'robot-empire';
    el.innerHTML = `<canvas class="re-map"></canvas>
<div class="re-feed"></div><div class="re-tip"></div><div class="re-coach"></div><div class="re-report"></div>
<div class="re-card"></div>
<div class="re-zoom"><button type="button" data-do="zin" title="Nearer" aria-label="Nearer">+</button><button type="button" data-do="zout" title="Further" aria-label="Further">−</button><button type="button" class="txt" data-do="zhome" title="Back to your lands">HOME</button><button type="button" class="txt" data-do="zall" title="The whole world">ALL</button></div>
<div class="re-top"><button type="button" class="re-x" data-do="leave" title="Leave the table" aria-label="Leave the table">✕</button><b class="re-title">${ic('robot', '#f2c14e', '#131a26')}${esc(EMPIRE.name.toUpperCase())}</b><span class="re-when"></span><span class="re-turn"></span><span class="re-clock"></span><span class="re-gap"></span><button type="button" class="re-btn re-news" data-do="news" aria-label="Dispatches" title="What has happened">✉<span> News</span><b></b></button><button type="button" class="re-btn re-help" data-do="rules" aria-label="How to play">?<span> How to play</span></button></div>
<div class="re-bar"><div class="re-purse"></div><div class="re-world" data-do="standing" title="Who holds what"><div class="re-shares"></div><div class="re-goal"></div></div><button type="button" class="re-next" data-do="next" title="The next of your lands whose robots have no order yet (N)"><span>Next army</span><b></b></button><button type="button" class="re-end" data-do="end" title="Your orders are carried out — with everybody's, at once">OK ▸</button></div>
<div class="re-toasts"></div>
<div class="re-veil"><div class="re-sheet"></div></div>`;
    (document.getElementById('ui') || document.body).append(el);
    this.q = (s) => el.querySelector(s);
    this.canvas = this.q('.re-map');
    this.board = makeBoard(this.canvas, EMPIRES.map((E) => E.tone));
    this.ctl = null;
    this.sel = -1; this.hover = -1; this.sea = false; this.targets = new Map(); this.coasts = null;
    this.soft = null; // a sheet the player opened: { kind: 'rules' | 'move' | 'leave', … }
    this.lots = { army: 1, ship: 1 };
    this.flashes = []; this.arrows = []; this.pops = [];
    this.last = null; // …and the report of the last one, for the sheet of the treasury
    this.results = []; // what the season that has just been played did to one: [{ html, good }] — shown together when all of it is known
    this.log = []; this.unread = 0; // the dispatches: what happened that one may want to read again; those not read yet
    this.nextK = 0; // (which of one's lands "next army" shows next)
    this.keys = {}; // what each part of the screen was last drawn from
    this.time = 0; this.dirty = true; this.moving = false; this.size = ''; this.reveal = false; this.painted = 0;
    this.coach = { step: 0, done: false };
    this._reportHide = 0;

    // ---- the pointer on the map: a drag moves it, two fingers (or the wheel) bring it nearer, a tap chooses a land
    const P = new Map(), c = this.canvas;
    let drag = null;
    const local = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', (e) => {
      try { c.setPointerCapture(e.pointerId); } catch { /* an old browser */ }
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (P.size === 1) drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId }; else if (drag) drag.moved = true;
      e.preventDefault();
    });
    c.addEventListener('pointermove', (e) => {
      const p = P.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse') this.point(e, ...local(e)); return; }
      if (P.size === 1) {
        if (drag && !drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) { drag.moved = true; c.classList.add('drag'); this.tip(null); }
        if (drag?.moved) { this.board.pan(e.clientX - p.x, e.clientY - p.y); this.dirty = true; }
        p.x = e.clientX; p.y = e.clientY;
      } else if (P.size === 2) {
        const [a0, b0] = [...P.values()].map((v) => ({ ...v }));
        p.x = e.clientX; p.y = e.clientY;
        const [a1, b1] = [...P.values()], d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y), d1 = Math.hypot(a1.x - b1.x, a1.y - b1.y), r = c.getBoundingClientRect();
        this.board.pan((a1.x + b1.x - a0.x - b0.x) / 2, (a1.y + b1.y - a0.y - b0.y) / 2);
        if (d0 > 8) this.board.zoomAt((a1.x + b1.x) / 2 - r.left, (a1.y + b1.y) / 2 - r.top, d1 / d0);
        this.dirty = true;
      }
    });
    const up = (e) => {
      if (!P.delete(e.pointerId)) return;
      c.classList.remove('drag');
      if (drag && drag.id === e.pointerId) { const tapped = !drag.moved && e.type === 'pointerup'; drag = null; if (tapped) { const [x, y] = local(e); this.tap(x, y, e.pointerType); } }
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('pointerleave', () => { this.hover = -1; this.tip(null); this.dirty = true; });
    c.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = local(e); this.board.zoomAt(x, y, Math.exp(-Math.max(-160, Math.min(160, e.deltaY)) * 0.0024)); this.dirty = true; }, { passive: false });
    c.addEventListener('dblclick', (e) => { const [x, y] = local(e); this.board.zoomAt(x, y, 1.7); this.dirty = true; });
    // ---- everything else is a button: what it does is its `data-do`
    el.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-do]');
      if (b && el.contains(b)) { e.preventDefault(); b.blur(); if (!b.disabled) this.do(b.dataset.do, b); return; } // (blur: a key pressed later must not press it again)
      if (e.target === this.q('.re-veil') && this.soft) this.closeSoft();
      if (e.target.closest?.('.re-report')) this.report(null);
    });
    el.addEventListener('input', (e) => { if (e.target.matches?.('.re-slide input') && this.soft?.kind === 'move') { this.soft.n = Number(e.target.value); this.soft.quick = ''; this.moveLive(); } });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // ---- the keys, while it is open: the game hears none of them (E would leave the table at a slip of the finger)
    this._key = (e) => {
      if (!this.ctl || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target, field = t && (t.isContentEditable || /^(TEXTAREA|SELECT)$/.test(t.tagName) || (t.tagName === 'INPUT' && t.type !== 'range'));
      if (field) return;
      e.stopPropagation();
      if (e.code === 'Escape') { e.preventDefault(); if (this.soft) this.closeSoft(); else if (this.sea || this.sel >= 0) this.select(-1); else this.do('leave'); return; }
      if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (this.soft?.kind === 'move') { e.preventDefault(); this.do('go'); } return; }
      if (t?.tagName === 'INPUT' || this.soft) return;
      const step = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70], KeyA: [70, 0], KeyD: [-70, 0], KeyW: [0, 70], KeyS: [0, -70] }[e.code];
      if (step) { e.preventDefault(); this.board.pan(step[0], step[1]); this.dirty = true; return; }
      if (e.code === 'KeyN' || e.code === 'Tab') { e.preventDefault(); this.do('next'); return; }
      if (e.key === '+' || e.key === '=') this.do('zin'); else if (e.key === '-' || e.key === '_') this.do('zout');
    };
  }

  get isOpen() { return !!this.ctl; }

  /** Opens it for a session (`ctl`: what the session lets the screen read and do — see Empire.js). */
  open(ctl) {
    this.ctl = ctl;
    this.el.classList.add('on');
    document.body.classList.add('empire-open');
    window.addEventListener('keydown', this._key, { capture: true });
    this.app.covered = true; // (behind it the world is drawn one frame in four: main.js)
    try { document.exitPointerLock?.(); } catch { /* not locked */ }
    this.sel = -1; this.hover = -1; this.sea = false; this.targets = new Map(); this.coasts = null; this.soft = null; this.lots = { army: 1, ship: 1 };
    this.flashes = []; this.arrows = []; this.pops = []; this.results = []; this.last = null; this.log = []; this.unread = 0; this.nextK = 0; this.keys = {}; this.size = ''; this.dirty = true; this.time = 0; this.painted = 0;
    let done = false; try { done = localStorage.getItem('mmf.empire.coach') === '1'; } catch { /* no storage */ }
    this.coach = { step: 0, done };
    for (const s of ['.re-feed', '.re-toasts']) this.q(s).innerHTML = '';
    this.report(null); this.tip(null);
    this.layout();
    this.board.fitAll();
  }

  close() {
    if (!this.ctl) return;
    this.ctl = null;
    this.el.classList.remove('on');
    document.body.classList.remove('empire-open');
    window.removeEventListener('keydown', this._key, { capture: true });
    this.app.covered = false;
    clearTimeout(this._reportHide);
  }

  /** The picture takes the size of the screen (asked every frame: a phone turned, a window pulled). */
  layout() {
    // (as fine as the screen is, up to twice — less on a very large one: the picture kept of the map is wider than the screen)
    const w = this.el.clientWidth, h = this.el.clientHeight, dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(6e6 / Math.max(1, w * h * 2.08)))), size = `${w}x${h}@${dpr}`;
    if (size === this.size || !w || !h) return;
    this.size = size;
    this.board.resize(w, h, dpr);
    this.dirty = true;
  }

  // ------------------------------------------------------------------------------------------ what is said
  /** A word at the bottom of the screen, a few seconds (`kind`: '' | 'good' | 'bad'). */
  say(text, kind = '') {
    const box = this.q('.re-toasts'), d = document.createElement('div');
    d.className = kind; d.textContent = text;
    box.append(d);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => d.remove(), 4300);
  }
  /** A line of the dispatches, on the side: what an empire did (`i`: the land it is about — a click looks at it). */
  dispatch(text, i = -1, e = -1) {
    const box = this.q('.re-feed'), b = document.createElement('button');
    b.type = 'button'; b.innerHTML = `${flagOf(e)}${esc(text)}`; b.style.setProperty('--tone', toneOf(e));
    if (i >= 0) { b.dataset.do = 'look'; b.dataset.at = String(i); }
    box.prepend(b);
    while (box.children.length > 5) box.lastChild.remove();
    setTimeout(() => b.remove(), 12000);
  }
  /** The report of a battle of one's own (null: put away). */
  report(html, kind = '') {
    const box = this.q('.re-report');
    clearTimeout(this._reportHide);
    if (!html) { box.classList.remove('on'); return; }
    box.className = `re-report on ${kind}`; box.innerHTML = html;
    this._reportHide = setTimeout(() => box.classList.remove('on'), kind === 'season' || kind === 'season win' || kind === 'season loss' ? 14000 : 6500);
  }
  tip(html, x = 0, y = 0, e = -1) {
    const box = this.q('.re-tip');
    if (!html) { box.classList.remove('on'); return; }
    box.innerHTML = html; box.style.setProperty('--tone', toneOf(e)); box.classList.add('on');
    const w = box.offsetWidth, W = this.el.clientWidth;
    box.style.left = `${Math.max(6, Math.min(W - w - 6, x + 14))}px`; box.style.top = `${Math.max(52, y - 34)}px`;
  }

  /**
   * Something of the season that is being played — one's own doing or another empire's (`r`: what the rules said of
   * it, `by`: whose it was): the map shows it (a land that changes hands flashes, robots that march or sail are an
   * arrow), the dispatches keep it, and what concerns one is kept for the report of the season (`seasonPlayed`).
   */
  played(r, by, mine) {
    const ctl = this.ctl, S = ctl.S, T = EMPIRES[by].tone, told = mine || r.against === S.me; // (`told`: its numbers are one's to know)
    const own = (i) => S.t.g.own[i];
    if (r.t === 'march' || r.t === 'sail' || r.t === 'fleet') for (const q of r.parts || [{ from: r.from, n: r.n, way: r.t }]) this.arrows.push({ a: q.from, b: r.to, at: this.time, sea: (q.way || r.t) !== 'march', tone: T, n: told || (r.t !== 'fleet' && !r.fought && !r.back && own(r.to) === S.me) ? q.n : 0 });
    if (r.fought && r.won && !r.met) this.flashes.push({ i: r.to, at: this.time, tone: T });
    else if (r.fought && !r.met) this.flashes.push({ i: r.to, at: this.time, tone: [1, 1, 1] });
    else if (!mine && (r.t === 'raise' || r.t === 'ship' || r.t === 'fort' || r.t === 'bribe')) this.flashes.push({ i: r.at, at: this.time, tone: r.t === 'bribe' ? T : [1, 0.95, 0.6] });
    // (where robots fought, a burst; and what fell on each side, if it is one's to know)
    if (r.fought) { this.pops.push({ i: r.met ? r.from : r.to, at: this.time + 0.45, burst: true, tone: T, text: told ? `−${r.fell}` : '', big: true }); if (told && r.lost && !r.met) this.pops.push({ i: r.from, at: this.time + 0.45, text: `−${r.lost}`, tone: [1, 0.62, 0.52] }); }
    if (this.arrows.length > 90) this.arrows.splice(0, this.arrows.length - 90);
    if (this.flashes.length > 90) this.flashes.splice(0, this.flashes.length - 90);
    if (this.pops.length > 90) this.pops.splice(0, this.pops.length - 90);
    this.dirty = true;
    const row = (good, text, numbers = '') => this.results.push({ good, html: `<tr><td>${text}</td><td>${numbers}</td></tr>` });
    if (r.t === 'bribe') {
      const at = LANDS[r.at].name;
      if (mine) { this.note(`The militia of ${at} comes over to you: ${robots(r.n)}`, r.at, by, true); row(true, `${flagOf(by)}The militia of ${esc(at)} comes over`, `+${r.n}`); }
      else { this.note(`${ctl.Who(by)} buys the militia of ${at} over`, r.at, by); if (LANDS[r.at].city || LANDS[r.at].next.some((q) => own(q) === S.me)) this.dispatch(`${ctl.Who(by)} buys the militia of ${at} over`, r.at, by); }
      return;
    }
    if (r.back) {
      // (one came second to a land, in the year the empires leave each other alone)
      if (mine) { this.note(`${ctl.Who(r.against)} was in ${LANDS[r.to].name} before you: your robots came home`, r.to, by, true); row(false, `${flagOf(r.against)}${esc(ctl.Who(r.against))} took ${esc(LANDS[r.to].name)} before you`, 'yours came home'); }
      return;
    }
    if (!r.fought) return;
    if (r.met) {
      // (two columns met on a border: one of them went no further)
      const border = `the border of ${LANDS[r.from].name} and ${LANDS[r.to].name}`;
      if (mine) { this.note(`Your robots met those of ${ctl.who(r.against)} on ${border}, and beat them`, r.to, by, true); row(true, `${flagOf(r.against)}Met ${esc(ctl.who(r.against))} on the way to ${esc(LANDS[r.to].name)}: beaten`, `${r.n} → ${r.left}`); }
      else if (r.against === S.me) { this.note(`${ctl.Who(by)} met your robots on ${border}: yours are lost`, r.from, by); row(false, `${flagOf(by)}${esc(ctl.Who(by))} met your robots on the way to ${esc(LANDS[r.from].name)}`, `${r.d} → 0`); }
      return;
    }
    const to = LANDS[r.to].name, all = r.region !== undefined ? ` — and all of ${REGIONS[r.region].name}` : '';
    if (mine) this.note(r.won ? `You take ${to}${all}` : `You are beaten back at ${to}`, r.to, by, true);
    else if (r.against === S.me) this.note(r.won ? `${ctl.Who(by)} takes ${to} from you` : `${ctl.Who(by)} attacks ${to}: you hold it`, r.to, by);
    else if (r.won && (r.fallen !== undefined || r.region !== undefined || LANDS[r.to].city)) this.note(r.fallen !== undefined ? `${EMPIRES[r.fallen].name} is no more: ${ctl.who(by)} took ${to}` : r.region !== undefined ? `${ctl.Who(by)} holds all of ${REGIONS[r.region].name}` : `${ctl.Who(by)} takes ${LANDS[r.to].city.name} (${to})`, r.to, by);
    if (mine) {
      const foe = r.against < 0 ? 'its militia' : ctl.who(r.against);
      row(r.won, r.won ? `${flagOf(by)}<b class="re-good">${esc(to)} is yours</b> — against ${esc(foe)}` : `${r.against < 0 ? '<i class="re-dot"></i>' : flagOf(r.against)}<b class="re-poor">Beaten back at ${esc(to)}</b> — by ${esc(foe)}`, `${r.n} → ${r.left} · ${r.d} → ${r.d - r.fell}`);
      if (r.won && r.taken) row(true, `Galleons taken in its harbour`, `+${r.taken}`);
      if (r.won && r.region !== undefined) row(true, `All of ${esc(REGIONS[r.region].name)} is yours`, `+${money(REGIONS[r.region].bonus)} a spring`);
      if (r.fallen !== undefined) row(true, `${esc(EMPIRES[r.fallen].name)} is no more`, '');
    } else if (r.against === S.me) {
      row(!r.won, r.won ? `${flagOf(by)}<b class="re-poor">${esc(ctl.Who(by))} takes ${esc(to)} from you</b>` : `${flagOf(by)}You hold ${esc(to)} against ${esc(ctl.who(by))}`, `${r.d} → ${r.won ? 0 : r.d - r.fell}`);
      this.dispatch(r.won ? `${ctl.Who(by)} takes ${to} from you` : `${ctl.Who(by)} attacks ${to}: you hold it`, r.to, by);
    } else if (r.won && (r.fallen !== undefined || r.region !== undefined || LANDS[r.to].city)) this.dispatch(r.fallen !== undefined ? `${EMPIRES[r.fallen].name} is no more: ${ctl.who(by)} took ${to}` : r.region !== undefined ? `${ctl.Who(by)} holds all of ${REGIONS[r.region].name}` : `${ctl.Who(by)} takes ${LANDS[r.to].city.name} (${to})`, r.to, by);
  }
  /** The season has been played, all of it (`was`: its name and year): what it did to one is reported together — one's battles, what was taken from one. */
  seasonPlayed(was, spring = false) {
    const rows = this.results.splice(0);
    this.select(-1);
    this.last = rows.length ? { was, html: rows.slice(0, 9).map((q) => q.html).join('') } : null;
    if (!rows.length || spring) { this.report(null); return; } // (in spring the sheet of the treasury says it)
    const bad = rows.some((q) => !q.good), good = rows.some((q) => q.good), more = rows.length - 7;
    this.report(`<b>${esc(was)}: what happened</b><table>${rows.slice(0, 7).map((q) => q.html).join('')}</table>${more > 0 ? `<small>…and ${more} more: the News has them all.</small>` : ''}<small>Your robots → those left · theirs → those left. Tap to put this away.</small>`, `season${bad && !good ? ' loss' : good && !bad ? ' win' : ''}`);
  }
  /** A line of the dispatches is written down (`i`: the land it is about, `e`: whose doing it was; `read`: one saw it happen). */
  note(text, i = -1, e = -1, read = false) {
    const g = this.ctl?.S.game;
    this.log.push({ text, i, e, when: g ? `${EMPIRE.seasons[g.season]} ${g.year}` : '' });
    if (this.log.length > 80) this.log.splice(0, this.log.length - 80);
    if (!read && this.soft?.kind !== 'news') this.unread = Math.min(99, this.unread + 1);
  }
  /** A season begins, and one gives one's orders (the session says so): in spring the treasury is laid out. */
  myTurnBegins() {
    const g = this.ctl?.S.game;
    this.nextK = 0;
    if (g && g.season === EMPIRE.buys && g.year > 1 && !this.soft) { this.soft = { kind: 'spring' }; this.keys.sheet = ''; }
  }
  /** One's lands whose robots have no order yet this season: those with somebody else's land beside them first, then those behind the lines with ten robots or more. */
  idleLands() {
    const S = this.ctl?.S, g = S?.game, me = S?.me, front = [], rear = [];
    if (!g || !this.myTurn()) return [];
    for (let i = 0; i < LANDS.length; i++) {
      if (g.own[i] !== me || !(g.idle[i] > 0)) continue;
      if (LANDS[i].next.some((b) => g.own[b] !== me && wayBetween(me, i, b))) front.push(i); else if (g.idle[i] >= 10) rear.push(i);
    }
    const by = (a, b) => g.idle[b] - g.idle[a] || a - b;
    return [...front.sort(by), ...rear.sort(by)];
  }

  // ------------------------------------------------------------------------------------------ the map: pointing, choosing
  point(e, x, y) {
    const S = this.ctl?.S, g = S?.game;
    if (!g || this.soft) return;
    const [mx, my] = this.board.toMap(x, y), i = landNear(mx, my, 0);
    if (i !== this.hover) { this.hover = i; this.dirty = true; }
    if (i < 0 || i === this.sel) { this.tip(null); return; }
    const o = g.own[i], know = S.phase === 'play' && S.me >= 0 ? knows(g, S.me, i) : 0, L = LANDS[i];
    this.tip(`${flagOf(o)}<b>${esc(L.name)}</b> · ${esc(o < 0 ? 'nobody\'s' : o === S.me ? 'yours' : this.ctl.who(o))}${S.phase === 'play' ? ` · ${know === 2 ? robots(g.arm[i]) : know === 1 ? `${roughly(g.arm[i])} robots` : 'robots unknown'}` : ''}`, x, y, o);
  }
  tap(x, y, type) {
    const [mx, my] = this.board.toMap(x, y);
    this.tapLand(landNear(mx, my, (type === 'mouse' ? 5 : 16) / this.board.k));
  }
  /** May one give orders now? (While the season waits for them: not once they are said, nor when one's empire is no longer one's own.) */
  myTurn() { const ctl = this.ctl, S = ctl?.S, g = S?.game; return !!g && S.phase === 'play' && S.me >= 0 && g.winner < 0 && !S.t?.out && !!g.alive[S.me] && !ctl.ready() && ctl.started(); }
  /** A land has been tapped (-1: the sea). */
  tapLand(i) {
    const ctl = this.ctl, S = ctl?.S, g = S?.game;
    if (!g || S.phase !== 'play' || this.soft) return;
    this.tip(null);
    if (i < 0) { this.select(-1); return; }
    const me = S.me, from = this.sel;
    if (this.myTurn() && from >= 0 && g.own[from] === me && i !== from) {
      // ---- a land of one's own is chosen, and another land is tapped: its robots go there — the sheet asks how many.
      // By land when the two are neighbours, by galleon when they are not (or when one asked for the sea).
      const A = LANDS[from], D = LANDS[i], ready = g.idle[from] > 0, sea = A.coast && D.coast && g.docked[from] > 0;
      if (this.sea) {
        if (!D.coast) { this.say(`${D.name} has no coast: galleons cannot go there.`, 'bad'); return; }
        if (!ready) {
          if (g.own[i] === me) this.openMove(from, i, 'sail', true);
          else this.say(`No robot is ready in ${A.name} this season: those just raised, and those that have their orders, stay.`, 'bad');
          return;
        }
        this.openMove(from, i, 'sail'); return;
      }
      if (ready && wayBetween(me, from, i)) { if (this.openMove(from, i, 'march')) return; }
      else if (ready && sea) { if (this.openMove(from, i, 'sail')) return; }
      else if (!ready && sea && g.own[i] === me) { if (this.openMove(from, i, 'sail', true)) return; }
      else if (g.own[i] !== me) {
        if (!ready) this.say(`No robot is ready in ${A.name} this season: those just raised, and those that have their orders, stay.`, 'bad');
        else if (A.next.includes(i)) this.say(`Mountains shut the border between ${A.name} and ${D.name}: go round, or by sea.`, 'bad');
        else this.say(!A.coast || !D.coast ? `${D.name} is not beside ${A.name}, and galleons sail from a coast to a coast.` : `${D.name} is not beside ${A.name}: only galleons go there, and none is ready in ${A.name}.`, 'bad');
      }
    }
    this.select(i);
  }
  /** Chooses a land (-1: none): its card opens, and where its robots may go is shown on the map. */
  select(i) {
    this.sel = i; this.sea = false; this.reveal = i >= 0;
    this.lots = { army: 1, ship: 1 };
    if (i >= 0 && this.coach.step === 0 && this.ctl?.S.game?.own[i] === this.ctl.S.me) this.coach.step = 1;
    this.retarget(); this.dirty = true;
  }
  /**
   * Where the robots of the chosen land may go, as the map shows it: a line that runs round each land beside it
   * (`targets`) — or, when galleons are choosing a shore, every coast they may sail to (`coasts`: too many for
   * lines that run; they are painted once, with the lands).
   */
  retarget() {
    const S = this.ctl?.S, g = S?.game, t = (this.targets = new Map()), from = this.sel, had = this.coasts;
    this.coasts = null;
    if (had) this.board.stale = true;
    if (!g || from < 0 || !this.myTurn() || g.own[from] !== S.me) return;
    if (this.sea) { const c = (this.coasts = new Set()); for (let i = 0; i < LANDS.length; i++) if (i !== from && LANDS[i].coast && (g.idle[from] > 0 || g.own[i] === S.me)) c.add(i); this.board.stale = true; return; }
    if (!(g.idle[from] > 0)) return;
    for (const b of LANDS[from].next) if (wayBetween(S.me, from, b)) t.set(b, g.own[b] === S.me ? 'own' : 'foe');
  }

  /** What is known of a battle before it: { text, sub, v (the chance, -1 when it is not known) }. */
  odds(way, to, n) {
    const S = this.ctl.S, g = S.game, know = knows(g, S.me, to), wa = attackOf(g, S.me, to, way), wd = defenceOf(g, to);
    if (know === 2) { const f = forecast(wa, wd, n, g.arm[to]); return { text: pct(f.win), sub: f.win > 0.02 ? `to take it · about ${Math.max(1, Math.round(f.left))} of yours left if you do` : 'to take it', v: f.win }; }
    if (know === 1) { const [lo, hi] = between(g.arm[to]), best = forecast(wa, wd, n, lo).win, worst = forecast(wa, wd, n, hi).win; return { text: pct(worst) === pct(best) ? pct(best) : `${pct(worst)} to ${pct(best)}`, sub: `to take it · ${roughly(g.arm[to])} robots stand there (${lo} to ${hi}) — a spy would count them`, v: (best + worst) / 2 }; }
    return { text: '?', sub: 'Nothing is known of what stands there: send a spy first, or try your luck', v: -1 };
  }

  // ------------------------------------------------------------------------------------------ the buttons
  do(what, b) {
    const ctl = this.ctl, S = ctl?.S, g = S?.game, B = this.board;
    if (!ctl) return;
    switch (what) {
      case 'zin': B.zoomAt(B.w / 2, B.h / 2, 1.5); this.dirty = true; break;
      case 'zout': B.zoomAt(B.w / 2, B.h / 2, 1 / 1.5); this.dirty = true; break;
      case 'zall': B.fitAll(); this.dirty = true; break;
      case 'zhome': { const at = this.homeLand(); if (at >= 0) B.focus(at); this.dirty = true; break; }
      case 'look': { const at = Number(b.dataset.at); if (this.soft?.kind === 'news') this.closeSoft(); if (at >= 0) { B.focus(at, Math.max(B.k, B.kMin * 2.4)); this.dirty = true; if (S.phase === 'play' && !this.soft) this.select(at); } break; }
      case 'rules': this.soft = { kind: 'rules' }; break;
      case 'news': if (g && (S.phase === 'play' || S.phase === 'over') && !this.soft) { this.soft = { kind: 'news' }; this.unread = 0; } break;
      case 'next': { if (this.soft) break; const list = this.idleLands(); if (!list.length) { if (this.myTurn()) this.say('Every robot of yours has its orders, or has nowhere to go this season.'); break; } const at = list[this.nextK++ % list.length]; B.focus(at, Math.max(B.k, B.kMin * 2.4)); this.select(at); break; }
      case 'level': ctl.setLevel(Number(b.dataset.k)); break;
      case 'standing': if (g && (S.phase === 'play' || S.phase === 'over') && !this.soft) this.soft = { kind: 'standing' }; break;
      case 'close': this.closeSoft(); break;
      case 'leave': if (S.phase === 'play' && g && g.winner < 0 && !S.t?.out) this.soft = { kind: 'leave' }; else ctl.quit(); break;
      case 'quit': this.soft = null; ctl.quit(); break;
      case 'unsel': this.select(-1); break;
      case 'end': if (this.myTurn()) { this.select(-1); this.report(null); if (ctl.done()) { if (this.coach.step < 3) { this.coach.step = 3; this.coachDone(); } } } break;
      case 'cancel': if (this.myTurn() && ctl.cancel(Number(b.dataset.k))) { this.retarget(); this.dirty = true; } break;
      case 'lookat': if (this.soft?.kind === 'move') { const at = this.soft.to; this.soft = null; this.select(at); } break;
      // ---- the first page, the empires, the table
      case 'resume': ctl.resume(); break;
      case 'alone': ctl.choose('alone'); break;
      case 'host': ctl.choose('host'); break;
      case 'join': ctl.join(Number(b.dataset.run)); break;
      case 'pick': ctl.pick(Number(b.dataset.e)); break;
      case 'repick': ctl.choose('guest'); break;
      case 'back': ctl.back(); break;
      case 'begin': ctl.begin(); break;
      // ---- the card of a land
      case 'less': case 'more': { const k = b.dataset.k, most = Math.max(1, Number(b.dataset.most) || 1); this.lots[k] = Math.max(1, Math.min(most, this.lots[k] + (what === 'more' ? 1 : -1))); this.keys.card = ''; break; }
      case 'most': { const k = b.dataset.k; this.lots[k] = Math.max(1, Number(b.dataset.most) || 1); this.keys.card = ''; break; }
      case 'raise': { const n = this.lots.army * EMPIRE.lot.army; if (ctl.order({ t: 'raise', at: this.sel, n })) { this.lots.army = 1; this.bought(this.sel, `+${n}`, [0.62, 0.94, 0.65]); } break; }
      case 'ship': { const n = this.lots.ship * EMPIRE.lot.ship; if (ctl.order({ t: 'ship', at: this.sel, n })) { this.lots.ship = 1; this.bought(this.sel, `+${n}`, [0.75, 0.9, 1]); } break; }
      case 'fort': if (ctl.order({ t: 'fort', at: this.sel })) this.bought(this.sel, '', [1, 0.95, 0.6]); break;
      case 'bribe': { const r = ctl.order({ t: 'bribe', at: this.sel }); if (r) { this.bought(this.sel, `+${r.n}`, [0.62, 0.94, 0.65]); this.say(`${LANDS[this.sel].name} is yours: its militia has come over, ${robots(r.n)}.`, 'good'); } break; }
      case 'spy': if (ctl.order({ t: 'spy', at: this.sel })) { const i = this.sel, v = ctl.S.game; this.say(`${LANDS[i].name}: ${robots(v.arm[i])}${v.fort[i] ? ', a fort' : ', no fort'}${LANDS[i].coast ? `, ${galleons(v.ships[i])}` : ''}.`, 'good'); } break;
      case 'sea': this.sea = !this.sea; this.retarget(); this.dirty = true; if (this.sea) this.say('Choose any coast on the map: your galleons carry your robots there.'); break;
      case 'to': this.openMove(this.sel, Number(b.dataset.at), b.dataset.way || 'march'); break;
      case 'from': this.openMove(Number(b.dataset.at), this.sel, b.dataset.way || 'march'); break;
      // ---- the sheet of a move
      case 'way': if (this.soft?.kind === 'move') this.openMove(this.soft.from, this.soft.to, b.dataset.way, b.dataset.fleet === '1'); break;
      case 'n': if (this.soft?.kind === 'move') { const m = this.soft, q = b.dataset.n; m.n = q === 'all' ? m.most : q === 'half' ? Math.max(1, Math.ceil(m.most / 2)) : Math.max(1, m.most - Number(q)); m.quick = q; const inp = this.q('.re-slide input'); if (inp) inp.value = String(m.n); this.moveLive(); } break;
      case 'go': if (this.soft?.kind === 'move') {
        const m = this.soft, o = m.fleet ? { t: 'fleet', from: m.from, to: m.to, n: m.n } : { t: m.way, from: m.from, to: m.to, n: m.n };
        this.soft = null;
        // (the order is drawn on the map, and waits: the land stays chosen while robots of it have none)
        if (ctl.order(o)) { if (this.coach.step < 2) this.coach.step = 2; if (ctl.S.game.idle[m.from] > 0) { this.retarget(); this.keys.card = ''; } else this.select(-1); }
        break;
      }
      default: break;
    }
  }
  /** Something has just been bought in land `i`: it flashes, and a figure rises from it. */
  bought(i, text, tone) { this.flashes.push({ i, at: this.time, tone: [1, 0.95, 0.6] }); if (text) this.pops.push({ i, at: this.time, text, tone, big: true }); this.dirty = true; }
  closeSoft() { this.soft = null; this.keys.sheet = null; } // (null: the sheet is drawn again — put away, or the one of the moment)
  coachDone() { this.coach.done = true; try { localStorage.setItem('mmf.empire.coach', '1'); } catch { /* no storage */ } }
  /** The land to come back to: one's home while one holds it, else the land of one's own with the most robots. */
  homeLand() {
    const S = this.ctl.S, g = S.game, e = S.me >= 0 ? S.me : S.empire;
    if (e < 0 || !g) return -1;
    if (g.own[HOMES[e]] === e) return HOMES[e];
    let best = -1; for (let i = 0; i < LANDS.length; i++) if (g.own[i] === e && (best < 0 || g.arm[i] > g.arm[best])) best = i;
    return best;
  }

  /** The sheet of a move: robots of land `from` to land `to`, by land or by sea (`fleet`: galleons alone). */
  openMove(from, to, way, fleet = false) {
    const S = this.ctl.S, g = S.game, E = EMPIRES[S.me];
    if (!this.myTurn() || from < 0 || to < 0 || from === to) return false;
    const most = fleet ? g.docked[from] : way === 'sail' ? Math.min(g.idle[from], g.docked[from] * E.carry) : g.idle[from];
    const why = fleet ? refuses(g, { t: 'fleet', from, to, n: 1 }) : refuses(g, { t: way, from, to, n: 1 });
    if (why || most < 1) { this.say(`That cannot be done: ${why || 'nothing there is ready to go'}.`, 'bad'); return false; }
    this.soft = { kind: 'move', from, to, way, fleet, most, n: most, quick: 'all' };
    this.keys.sheet = '';
    return true;
  }
  /** The sheet of a move follows its slider: the number, the chances, the galleons it takes. */
  moveLive() {
    const m = this.soft, S = this.ctl.S, g = S.game, E = EMPIRES[S.me], foe = g.own[m.to] !== S.me;
    const set = (sel, html) => { const n = this.q(sel); if (n) n.innerHTML = html; };
    set('.re-slide label b', String(m.n));
    this.el.querySelectorAll('.re-quick [data-n]').forEach((b) => b.classList.toggle('on', b.dataset.n === m.quick));
    if (foe && !m.fleet) { const o = this.odds(m.way, m.to, m.n); set('.re-odds', `<b class="${grade(o.v)}">${o.text}</b><small>${esc(o.sub)}</small>`); }
    if (m.way === 'sail' && !m.fleet) set('.re-boats', `${galleons(Math.ceil(m.n / E.carry))} of the ${g.docked[m.from]} ready in ${esc(LANDS[m.from].name)} carry them${E.carry > 1 ? ` (${E.carry} robots each)` : ''}${foe ? ' — and come home if the landing fails' : ', and stay there'}.`);
    const go = this.q('.re-sheet .re-go');
    if (go) go.textContent = m.fleet ? `Send ${galleons(m.n)}` : foe ? `Attack with ${robots(m.n)}` : `Move ${robots(m.n)}`;
  }

  // ------------------------------------------------------------------------------------------ every frame
  /** Every frame while it is open: what has changed is drawn again — the bars, the card, the sheet, the map. */
  frame(dt) {
    const ctl = this.ctl;
    if (!ctl) return;
    this.time += dt;
    this.layout();
    const S = ctl.S, g = S.game;
    // (the season has moved on, or one's orders are said: what was chosen to give orders from is let go)
    const turn = g ? `${g.year}|${g.season}|${ctl.ready()}|${S.phase}` : '', rev = g ? g.rev ?? g.count : -1;
    if (g && this.keys.turn !== turn) { this.keys.turn = turn; this.retarget(); if (this.soft?.kind === 'move' && !this.myTurn()) this.soft = null; this.dirty = true; }
    if (g && this.keys.count !== rev) { this.keys.count = rev; this.board.stale = true; this.dirty = true; this.retarget(); }
    if (this.soft?.kind === 'spring' && (!this.myTurn() || g.season !== EMPIRE.buys)) this.closeSoft(); // (the treasury's sheet goes with the turn it was laid out for)
    this.drawTop(); this.drawBar(); this.drawCard(); this.drawSheet(); this.drawCoach();
    this.pads();
    if (this.dirty || this.moving || (this.board.flying && this.time - this.painted > 0.085)) {
      this.painted = this.time;
      const me = S.me, play = S.phase === 'play' || S.phase === 'over';
      this.moving = this.board.paint({
        owner: (i) => (g ? g.own[i] : -1),
        plate: (i) => {
          if (!g || !play) return null;
          const know = S.phase === 'over' || me < 0 ? 2 : knows(g, me, i);
          if (!know) return null; // (a land one knows nothing of wears no plate: the map stays a map)
          return { n: short(know, g.arm[i]), ships: know === 2 && g.ships[i] > 0 ? String(g.ships[i]) : '', fort: know >= 1 && !!g.fort[i], dim: know < 2, mine: g.own[i] === me };
        },
        // (one's orders of the season: they wait on the map, an arrow each, until everybody's are carried out)
        plans: play && me >= 0 && g.plans ? g.plans.map((q) => ({ a: q.from, b: q.to, sea: q.t !== 'march', tone: EMPIRES[me].tone, n: q.t === 'fleet' ? 0 : q.n, ships: q.boats, foe: g.own[q.to] !== me })) : null,
        sel: this.sel, hover: this.hover, targets: this.targets, coasts: this.coasts, flashes: this.flashes, arrows: this.arrows, pops: this.pops, rings: this.rings(),
      }, this.time);
      this.dirty = false;
    }
  }

  /** The cities where one's money may be spent now (a ring of gold on the map): one's own, in spring, while one gives one's orders and a lot of robots can be paid for. */
  rings() {
    const S = this.ctl.S, g = S.game, key = g ? `${g.rev ?? g.count}|${S.phase}|${this.myTurn()}` : '';
    if (key === this.keys.rings) return this._rings;
    this.keys.rings = key;
    const out = new Set();
    if (g && this.myTurn() && g.season === EMPIRE.buys && g.gold[S.me] >= EMPIRES[S.me].army * EMPIRE.lot.army) for (let i = 0; i < LANDS.length; i++) if (g.own[i] === S.me && LANDS[i].city) out.add(i);
    return (this._rings = out);
  }
  /** What of the map lies under the bars and the card is told to it; a land one has just chosen comes out from under them. */
  pads() {
    const B = this.board, card = this.q('.re-card'), bar = this.q('.re-bar'), narrow = this.el.clientWidth <= 760, open = card.classList.contains('on');
    const pad = { l: open && !narrow ? card.offsetWidth + 14 : 0, r: 0, t: this.q('.re-top').offsetHeight, b: bar.offsetHeight + (open && narrow ? card.offsetHeight : 0) };
    if (pad.l !== B.pad.l || pad.t !== B.pad.t || pad.b !== B.pad.b) { B.pad = pad; this.dirty = true; }
    if (this.reveal && this.sel >= 0) { this.reveal = false; if (B.reveal(LANDS[this.sel].at[0], LANDS[this.sel].at[1], narrow ? 40 : 70)) this.dirty = true; }
  }

  drawTop() {
    const ctl = this.ctl, S = ctl.S, g = S.game, play = g && (S.phase === 'play' || S.phase === 'over');
    const waits = play && ctl.ready() ? ctl.waiting() : [];
    const key = play ? `${g.year}|${g.season}|${g.winner}|${S.me}|${S.phase}|${ctl.started()}|${this.myTurn()}|${waits.join()}` : S.phase;
    if (key !== this.keys.top) {
      this.keys.top = key;
      this.q('.re-when').innerHTML = play ? `<span class="re-pips" title="A year is four seasons: money comes in spring">${EMPIRE.seasons.map((_, k) => `<i class="${k === g.season ? 'on' : ''}"></i>`).join('')}</span><span class="wide">${EMPIRE.seasons[g.season]} · Year ${g.year}</span><span class="tight">${EMPIRE.seasons[g.season]} ${g.year}</span>` : '';
      const turn = this.q('.re-turn');
      if (!play) { turn.textContent = ''; turn.style.display = 'none'; }
      else {
        turn.style.display = '';
        const mine = this.myTurn();
        turn.className = `re-turn${mine ? '' : ' wait'}`; turn.style.setProperty('--tone', toneOf(g.winner >= 0 ? g.winner : S.me));
        turn.innerHTML = `${flagOf(g.winner >= 0 ? g.winner : S.me)}<span>${esc(g.winner >= 0 ? `${ctl.Who(g.winner)} ${g.winner === S.me ? 'hold' : 'holds'} the world` : !ctl.started() ? 'About to begin…' : mine ? 'Your orders' : waits.length ? `Waiting for ${waits.length > 2 ? `${waits.length} others` : waits.join(' and ')}…` : 'The season is played…')}</span>`;
      }
    }
    const left = play && g.winner < 0 ? ctl.remaining() : Infinity, clock = this.q('.re-clock'), text = left < Infinity ? `${Math.floor(Math.max(0, left) / 60)}:${String(Math.floor(Math.max(0, left) % 60)).padStart(2, '0')}` : '';
    if (clock.textContent !== text) { clock.textContent = text; clock.classList.toggle('low', left < 30); }
  }

  drawBar() {
    const ctl = this.ctl, S = ctl.S, g = S.game, play = g && (S.phase === 'play' || S.phase === 'over'), bar = this.q('.re-bar');
    const key = play ? `${g.rev ?? g.count}|${S.me}|${S.phase}|${this.myTurn()}|${this.coach.step}|${this.unread}` : 'none';
    if (key === this.keys.bar) return;
    this.keys.bar = key;
    bar.style.display = play ? '' : 'none';
    this.q('.re-news').style.display = play ? '' : 'none';
    this.q('.re-news b').textContent = play && this.unread ? String(this.unread) : '';
    this.q('.re-zoom').style.display = play ? '' : 'none';
    if (!play) return;
    const me = S.me, E = EMPIRES[me];
    this.q('.re-purse').innerHTML = `${ic('coin', '#f2c14e', '#5a3d05')}<div><b>${money(g.gold[me])}</b><small>+${money(incomeOf(g, me))} next spring</small></div>`;
    // (who holds how much, the first first — and how far one is from the 66 lands that win the world)
    const held = g.playing.map((e) => [e, landsOf(g, e)]).filter(([, n]) => n > 0).sort((p, q) => q[1] - p[1] || p[0] - q[0]), free = LANDS.length - held.reduce((n, h) => n + h[1], 0), mineN = landsOf(g, me);
    this.q('.re-shares').innerHTML = `${held.map(([e, n]) => `<span class="${e === me ? 'me' : ''}" title="${esc(ctl.Who(e))}: ${n} lands">${flagOf(e)}${n}</span>`).join('')}${free ? `<span class="free" title="Nobody's: ${free} lands">${free} free</span>` : ''}`;
    this.q('.re-goal').innerHTML = `<i style="width: ${Math.min(100, (mineN / EMPIRE.win) * 100)}%"></i><em>${flagOf(me)}${mineN} of the ${EMPIRE.win} lands that win the world</em>`;
    const end = this.q('.re-end'), mine = this.myTurn();
    end.disabled = !mine; end.classList.toggle('nudge', mine && this.coach.step === 2 && !this.coach.done);
    const given = mine ? ctl.orders().length : 0;
    end.innerHTML = mine ? `OK ▸<b>${given || ''}</b>` : g.winner >= 0 ? 'Over' : 'Wait…';
    const idle = mine ? this.idleLands().length : 0, next = this.q('.re-next');
    next.disabled = !idle; next.querySelector('b').textContent = idle ? String(idle) : '';
  }

  drawCoach() {
    const ctl = this.ctl, S = ctl.S, g = S.game, box = this.q('.re-coach');
    let text = '', sub = '';
    if (g && S.phase === 'play' && g.winner < 0 && !this.soft) {
      if (!ctl.started()) { text = `You are ${EMPIRES[S.me].name}`; sub = `The game begins in ${ctl.countdown()}…`; }
      else if (this.sea && this.myTurn()) { text = 'Choose any coast on the map'; sub = 'Your galleons carry your robots there — press Escape or tap the sea to give up'; }
      else if (!this.coach.done && this.myTurn()) {
        const home = LANDS[HOMES[S.me]];
        if (this.coach.step === 0) { text = `1 · Tap your home: ${home.name}`; sub = `It wears your colour, and ${home.city.name} is its gold dot`; }
        else if (this.coach.step === 1) { text = g.season === EMPIRE.buys ? '2 · It is spring: raise robots — then tap the land your robots should go to' : '2 · Now tap the land your robots should go to'; sub = 'Red outline: a land to attack. A sheet asks how many go — an arrow then shows your order'; }
        else if (this.coach.step === 2) { text = '3 · When your orders are given, press OK'; sub = 'Nothing has moved yet: all the empires move at once, when everybody has said OK'; }
      }
    }
    const key = `${text}|${sub}`;
    if (key === this.keys.coach) return;
    this.keys.coach = key;
    box.classList.toggle('on', !!text);
    box.innerHTML = text ? `${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ''}` : '';
  }

  drawCard() {
    const ctl = this.ctl, S = ctl.S, g = S.game, box = this.q('.re-card'), i = this.sel;
    const on = !!g && S.phase === 'play' && i >= 0;
    const key = on ? `${i}|${g.rev ?? g.count}|${this.sea}|${this.lots.army}|${this.lots.ship}|${this.myTurn()}` : 'none';
    if (key === this.keys.card) return;
    this.keys.card = key;
    box.classList.toggle('on', on);
    if (!on) { box.innerHTML = ''; return; }
    const me = S.me, E = EMPIRES[me], L = LANDS[i], o = g.own[i], mine = o === me, turn = this.myTurn(), know = knows(g, me, i), T = TERRAIN[L.ground];
    // (what one has ordered here this season: each may be taken back until one says OK — but a spy, whose report one has read)
    const given = ctl.orders().map((q, k) => [q, k]).filter(([q]) => (moves(q) ? q.from : q.at) === i);
    let out = 0; for (const [q] of given) if (q.t === 'march' || q.t === 'sail') out += q.n;
    const said = (q) => (q.t === 'march' ? `${g.own[q.to] === me ? 'Move' : 'Attack'}: ${robots(q.n)} to ${LANDS[q.to].name}` : q.t === 'sail' ? `${g.own[q.to] === me ? 'Sail' : 'Land'}: ${robots(q.n)} to ${LANDS[q.to].name}` : q.t === 'fleet' ? `${galleons(q.n)} to ${LANDS[q.to].name}` : q.t === 'raise' ? `${robots(q.n)} raised` : q.t === 'ship' ? `${galleons(q.n)} built` : q.t === 'fort' ? 'A fort built' : q.t === 'bribe' ? 'Its militia bought over' : 'A spy sent');
    const orders = given.length ? `<div class="re-sec"><small>Your orders here — carried out when you press OK, with everybody's</small>${given.map(([q, k]) => `<div class="re-order"><span>${esc(said(q))}</span>${turn && q.t !== 'spy' ? `<button type="button" data-do="cancel" data-k="${k}" title="Take this order back" aria-label="Take this order back">✕</button>` : ''}</div>`).join('')}</div>` : '';
    const region = REGION_LANDS[L.region], got = region.filter((q) => g.own[q] === me).length;
    const head = `<header style="--tone: ${toneOf(o)}">${flagOf(o, 'mid')}<div><b>${esc(L.name)}</b><small>${esc(mine ? 'Yours' : o < 0 ? 'Nobody\'s' : ctl.Who(o))} · ${T.name}${L.city ? ` · ${L.city.home >= 0 ? 'capital' : 'city'}: ${esc(L.city.name)}` : ''}</small></div><button type="button" class="re-x" data-do="unsel" aria-label="Close">✕</button></header>`;
    const forces = `<div class="re-sec">
<div class="re-force">${ic('robot')}<b>${know === 2 ? g.arm[i] : know === 1 ? esc(roughly(g.arm[i])) : '?'}</b><span>robots${mine && out ? ' stay' : ''}</span><small>${mine ? (out ? `${out} have their orders: they leave when the season is played${g.idle[i] ? ` · ${g.idle[i]} more may go` : ''}` : g.idle[i] === g.arm[i] ? 'all ready to move' : `${g.idle[i]} ready to move · ${g.arm[i] - g.idle[i]} resting`) : know === 1 ? `between ${between(g.arm[i]).join(' and ')}: a spy would count them` : know === 0 ? 'too far to see: a spy would say' : ''}</small></div>
${L.coast ? `<div class="re-force">${ic('galleon', '#bfe6ff')}<b>${know === 2 ? g.ships[i] : '?'}</b><span>galleons</span><small>${mine && g.ships[i] ? (g.docked[i] === g.ships[i] ? 'all ready to sail' : `${g.docked[i]} ready to sail`) : ''}</small></div>` : ''}
${know >= 1 && g.fort[i] ? `<div class="re-force">${ic('fort', '#f2c14e', '#3a2a08')}<span>Fortified</span><small>its defenders are worth ${times(EMPIRE.fortified)} — the fort falls with the land</small></div>` : ''}
<div class="re-note">Yields <b>${money(yieldOf(mine ? me : Math.max(0, o), i))}</b> every spring${T.def !== 1 ? ` · ${T.name}: defenders ${times(T.def)}` : ''}<br>${esc(REGIONS[L.region].name)}: you hold ${got} of its ${region.length} lands${got === region.length ? ` — ${money(REGIONS[L.region].bonus)} more every spring` : ` (all of them: ${money(REGIONS[L.region].bonus)} more every spring)`}</div>
</div>`;
    let body = '';
    if (mine) {
      // ---- one's own: what may be bought here, and where its robots may go
      if (turn && g.season !== EMPIRE.buys) body += `<div class="re-sec"><div class="re-note">${ic('coin', '#f2c14e', '#5a3d05')} The treasury opens in spring: robots, galleons and forts are bought then. Next spring brings <b>+${money(incomeOf(g, me))}</b>.</div></div>`;
      if (turn) {
        const buy = [];
        if (g.season !== EMPIRE.buys) { /* nothing is bought now */ } else if (L.city) {
          const lot = EMPIRE.lot.army, most = Math.floor(g.gold[me] / (E.army * lot)), n = Math.min(this.lots.army, Math.max(1, most));
          buy.push(`<div class="re-buy"><span>${ic('robot')} Raise ${n * lot} robots<small>${money(E.army)} each · they move next season</small></span><div class="re-step"><button type="button" data-do="less" data-k="army" data-most="${most}" ${n <= 1 ? 'disabled' : ''}>−</button><b>${n * lot}</b><button type="button" data-do="more" data-k="army" data-most="${most}" ${n >= most ? 'disabled' : ''}>+</button></div><button type="button" class="re-go" data-do="raise" ${most < 1 ? 'disabled' : ''}>${money(n * lot * E.army)}</button></div>`);
          if (L.coast) { const lot2 = EMPIRE.lot.ship, most2 = Math.floor(g.gold[me] / (E.ship * lot2)), n2 = Math.min(this.lots.ship, Math.max(1, most2)); buy.push(`<div class="re-buy"><span>${ic('galleon', '#bfe6ff')} Build ${n2 * lot2} galleons<small>${money(E.ship)} each · each carries ${E.carry === 1 ? 'a robot' : `${E.carry} robots`} to any coast</small></span><div class="re-step"><button type="button" data-do="less" data-k="ship" data-most="${most2}" ${n2 <= 1 ? 'disabled' : ''}>−</button><b>${n2 * lot2}</b><button type="button" data-do="more" data-k="ship" data-most="${most2}" ${n2 >= most2 ? 'disabled' : ''}>+</button></div><button type="button" class="re-go" data-do="ship" ${most2 < 1 ? 'disabled' : ''}>${money(n2 * lot2 * E.ship)}</button></div>`); }
        }
        if (g.season === EMPIRE.buys && !g.fort[i]) buy.push(`<div class="re-buy"><span>${ic('fort', '#f2c14e', '#3a2a08')} Fortify ${esc(L.name)}<small>its defenders are worth ${times(EMPIRE.fortified)}</small></span><span></span><button type="button" class="re-go" data-do="fort" ${g.gold[me] < E.fort ? 'disabled' : ''}>${money(E.fort)}</button></div>`);
        if (g.season === EMPIRE.buys) body += `<div class="re-sec"><small>Spring — spend: you have ${money(g.gold[me])}</small>${buy.join('')}${L.city ? '' : '<div class="re-note">Robots are raised in your cities (a ring of gold on the map), galleons in those on a coast.</div>'}</div>`;
        const rows = [], shut = [];
        if (g.idle[i] > 0) {
          for (const b of L.next) {
            const way = wayBetween(me, i, b), foe = g.own[b] !== me;
            if (!way) { shut.push(LANDS[b].name); continue; }
            const od = foe ? this.odds('march', b, g.idle[i]) : null;
            rows.push(`<button type="button" class="re-row" style="--tone: ${toneOf(g.own[b])}" data-do="to" data-at="${b}" data-way="march"><span>${flagOf(g.own[b])}${foe ? 'Attack' : 'Move to'} ${esc(LANDS[b].name)}<small>${foe ? `${esc(g.own[b] < 0 ? 'nobody\'s' : ctl.who(g.own[b]))} · ${short(knows(g, me, b), g.arm[b])} robots` : 'yours'}</small></span>${od ? `<em class="${grade(od.v)}">${od.text}</em>` : ''}</button>`);
          }
          if (L.coast && g.docked[i] > 0) rows.push(`<button type="button" class="re-row" style="--tone: #7cc4f0" data-do="sea"><span>${ic('galleon', '#bfe6ff')} ${this.sea ? 'Choosing a coast on the map…' : 'By galleon, to any coast…'}<small>${galleons(g.docked[i])} ready: up to ${robots(Math.min(g.idle[i], g.docked[i] * E.carry))}</small></span></button>`);
          else if (L.coast) rows.push('<div class="re-note">No galleon is ready here: build some in a city on a coast, and your robots cross the sea.</div>');
          if (shut.length) rows.push(`<div class="re-note">Mountains shut the border with ${esc(shut.join(', '))}.</div>`);
        } else if (L.coast && g.docked[i] > 0) rows.push(`<button type="button" class="re-row" style="--tone: #7cc4f0" data-do="sea"><span>${ic('galleon', '#bfe6ff')} ${this.sea ? 'Choosing a coast on the map…' : 'Send galleons to another of your coasts…'}<small>${galleons(g.docked[i])} ready</small></span></button>`);
        body += `<div class="re-sec"><small>${g.idle[i] > 0 ? `Send its robots — ${g.idle[i]} ready · or tap any land on the map` : out ? 'All its robots that may go have their orders' : 'Its robots rest until next season'}</small>${rows.join('')}</div>`;
      } else body += `<div class="re-sec"><div class="re-note">${esc(g.winner >= 0 ? 'The game is over.' : 'Your orders are given: the season is played when everybody\'s are.')}</div></div>`;
    } else if (turn) {
      // ---- somebody else's, or nobody's: attack it from a land of one's own, or have it spied on
      const rows = [], truce = g.year <= EMPIRE.truce && o >= 0;
      if (!truce) {
        for (const a of L.next) { if (g.own[a] !== me || !(g.idle[a] > 0) || !wayBetween(me, a, i)) continue; const od = this.odds('march', i, g.idle[a]); rows.push([od.v, `<button type="button" class="re-row" style="--tone: ${toneOf(me)}" data-do="from" data-at="${a}" data-way="march"><span>Attack from ${esc(LANDS[a].name)}<small>${robots(g.idle[a])} ready there</small></span><em class="${grade(od.v)}">${od.text}</em></button>`]); }
        if (L.coast) {
          const ports = []; for (let a = 0; a < LANDS.length; a++) if (g.own[a] === me && LANDS[a].coast && g.docked[a] > 0 && g.idle[a] > 0) ports.push(a);
          ports.sort((a, b) => Math.min(g.idle[b], g.docked[b] * E.carry) - Math.min(g.idle[a], g.docked[a] * E.carry) || a - b);
          for (const a of ports.slice(0, 3)) { const n = Math.min(g.idle[a], g.docked[a] * E.carry), od = this.odds('sail', i, n); rows.push([od.v - 2, `<button type="button" class="re-row" style="--tone: #7cc4f0" data-do="from" data-at="${a}" data-way="sail"><span>${ic('galleon', '#bfe6ff')} Land from ${esc(LANDS[a].name)}<small>${robots(n)} aboard ${galleons(Math.ceil(n / E.carry))}</small></span><em class="${grade(od.v)}">${od.text}</em></button>`]); }
        }
      }
      rows.sort((a, b) => b[0] - a[0]);
      const shutBy = L.next.filter((a) => g.own[a] === me && !wayBetween(me, a, i));
      body += `<div class="re-sec"><small>Take it</small>${truce ? '<div class="re-note">In the first year the empires leave each other alone: take what is nobody\'s.</div>' : rows.length ? rows.map((r) => r[1]).join('') : `<div class="re-note">${shutBy.length ? `Mountains shut the border with ${esc(shutBy.map((a) => LANDS[a].name).join(', '))}: go round, or land from galleons.` : L.coast ? 'None of your robots can reach it now: bring some to a land beside it, or to a harbour with galleons.' : 'None of your robots can reach it now: bring some to a land beside it.'}</div>`}</div>`;
      if (o < 0 && L.next.some((a) => g.own[a] === me)) {
        // (nobody's, beside one's own: its militia may be bought over — in spring, as everything that is bought)
        const cost = costOf(g, { t: 'bribe', at: i }), why = refuses(g, { t: 'bribe', at: i }), spring = g.season === EMPIRE.buys;
        body += `<div class="re-sec"><button type="button" class="re-row" style="--tone: #f2c14e" data-do="bribe" ${why ? 'disabled' : ''}><span>${ic('coin', '#f2c14e', '#5a3d05')} Buy its militia over<small>${spring ? (why && why !== 'not enough money' ? esc(why) : 'its robots join you, and the land is yours — without a fight') : 'in spring, when the treasury opens'}</small></span><em>${money(cost)}</em></button></div>`;
      }
      if (know < 2) { const why = refuses(g, { t: 'spy', at: i }), cost = costOf(g, { t: 'spy', at: i }); body += `<div class="re-sec"><button type="button" class="re-row" data-do="spy" ${why ? 'disabled' : ''}><span>${ic('spy')} Send a spy<small>${why ? esc(why) : 'its robots, its fort and its galleons, known until spring'}</small></span><em>${cost ? money(cost) : 'free'}</em></button></div>`; }
    }
    box.innerHTML = head + forces + orders + body;
    box.scrollTop = 0;
  }

  drawSheet() {
    const ctl = this.ctl, S = ctl.S, g = S.game, veil = this.q('.re-veil'), sheet = this.q('.re-sheet');
    let key = '', html = '', narrow = false, wide = false, clear = false;
    if (this.soft) {
      const m = this.soft;
      key = `${m.kind}|${m.from}|${m.to}|${m.way}|${m.fleet}|${m.kind === 'news' ? this.log.length : ''}`;
      if (key === this.keys.sheet) return;
      if (m.kind === 'rules') html = this.rulesHtml();
      else if (m.kind === 'spring') {
        // (spring: what came in, part by part, and what it may be spent on)
        narrow = true;
        const me = S.me, P = incomeParts(g, me), n = landsOf(g, me), cities = LANDS.filter((L, i) => L.city && g.own[i] === me).length;
        html = `<h2>${flagOf(me)}Spring of the year ${g.year}</h2><p>The treasury opens: what your lands yield has come in.</p>
${this.last ? `<h3>${esc(this.last.was)}: what happened</h3><table class="re-sum re-what">${this.last.html}</table><h3>The treasury</h3>` : ''}<table class="re-sum"><tr><td>${n} land${n === 1 ? '' : 's'}</td><td>+${money(P.lands)}</td></tr>${cities ? `<tr><td>${cities} ${cities === 1 ? 'city' : 'cities'}</td><td>+${money(P.cities)}</td></tr>` : ''}${P.regions.map((k) => `<tr><td>All of ${esc(REGIONS[k].name)}</td><td>+${money(REGIONS[k].bonus)}</td></tr>`).join('')}<tr class="total"><td>In your treasury</td><td>${money(g.gold[me])}</td></tr></table>
<p class="re-note">Spring is when money is spent: <b>robots</b> and <b>galleons</b> in your cities — a ring of gold on the map —, a <b>fort</b> on any land of yours, the <b>militia</b> of a land that is nobody's, beside one of yours. What you keep is still there next spring.</p>
<footer><button type="button" class="re-go" data-do="close">To the map</button></footer>`;
      }
      else if (m.kind === 'news') {
        narrow = true;
        html = `<h2>Dispatches</h2>${this.log.length ? `<ul class="re-log">${this.log.slice().reverse().map((n) => `<li><button type="button" style="--tone: ${toneOf(n.e)}" ${n.i >= 0 ? `data-do="look" data-at="${n.i}"` : 'disabled'}><small>${esc(n.when)}</small><span>${flagOf(n.e)}${esc(n.text)}</span></button></li>`).join('')}</ul>` : '<p class="re-note">Nothing yet. What the empires do to you, the cities that fall, the regions and the empires that end are written here — tap a line to look at the land it is about.</p>'}<footer><button type="button" class="re-go" data-do="close">Back to the map</button></footer>`;
      }
      else if (m.kind === 'standing') {
        // (who holds what: the lands, the cities, what comes in next spring — the lands are there for all to see)
        const rows = g.playing.map((e) => [e, landsOf(g, e)]).sort((p, q) => q[1] - p[1] || p[0] - q[0]).map(([e, n]) => `<tr><td>${flagOf(e)}${esc(ctl.Who(e))}</td><td>${n ? `${n} land${n === 1 ? '' : 's'}` : 'no more'}</td><td>${n ? ((c) => `${c} ${c === 1 ? 'city' : 'cities'}`)(LANDS.filter((L, i) => L.city && g.own[i] === e).length) : ''}</td><td>${n ? `+${money(incomeOf(g, e))}` : ''}</td></tr>`).join('');
        // (…and the seven regions: how much of each is one's own, who holds the most of it, what holding it whole brings)
        const regions = REGIONS.map((r, k) => { const lands = REGION_LANDS[k], mine = lands.filter((i) => g.own[i] === S.me).length, top = g.playing.map((e) => [e, lands.filter((i) => g.own[i] === e).length]).sort((p, q) => q[1] - p[1] || p[0] - q[0])[0]; return `<tr><td>${esc(r.name)}</td><td><span class="re-bar-of"><u style="width: ${(mine / lands.length) * 100}%"></u></span>${mine} of ${lands.length}</td><td>${top && top[1] ? `${flagOf(top[0])}${top[1]}` : '—'}</td><td>+${money(r.bonus)}</td></tr>`; }).join('');
        html = `<h2>The world, ${EMPIRE.seasons[g.season].toLowerCase()} of the year ${g.year}</h2><p>Whoever holds ${EMPIRE.win} of its ${LANDS.length} lands has won. ${LANDS.length - g.playing.reduce((n, e) => n + landsOf(g, e), 0)} are still nobody's. Level: ${esc(LEVELS[g.level]?.name || '')}.</p><table class="re-table"><tr><th>Empire</th><th>Lands</th><th>Cities</th><th>Next spring</th></tr>${rows}</table>${this.graphHtml()}<h3>The seven regions</h3><table class="re-table"><tr><th>Region</th><th>Yours</th><th>Holds the most</th><th>Whole, every spring</th></tr>${regions}</table><footer><button type="button" class="re-go" data-do="close">Back to the map</button></footer>`;
      }
      else if (m.kind === 'leave') { narrow = true; const alone = S.kind === 'alone' || (S.t?.humans() || 1) <= 1; html = `<h2>Leave the table?</h2><p>${alone ? 'Your conquest is kept as it stands: ask at the table again, and you take it up where you left it.' : `The others play on, and the game plays ${esc(EMPIRES[S.me].name)} from here: you cannot come back to this game.`}</p><footer><button type="button" class="re-btn" data-do="close">Stay</button><button type="button" class="re-go" data-do="quit">Leave</button></footer>`; }
      else if (m.kind === 'move') { narrow = true; clear = true; html = this.moveHtml(m); }
    } else if (S.phase === 'front') {
      const kept = ctl.saved(), tables = ctl.tables();
      key = `front|${kept ? `${kept.me}|${kept.g.year}|${kept.g.count}` : ''}|${tables.map((t) => `${t.run}:${t.name}:${t.n}`).join()}|${ctl.looking()}`;
      if (key === this.keys.sheet) return;
      html = `<h1>${esc(EMPIRE.name.toUpperCase())}</h1><div class="re-flags">${EMPIRES.map((_, k) => flagOf(k, 'mid')).join('')}</div><p class="lead">The whole world, ${LANDS.length} lands, seven empires of robots. Raise robots, build galleons, take land after land: hold ${EMPIRE.win} lands and the world is yours.</p><div class="re-menu">
${kept ? `<button type="button" class="re-big" style="--tone: ${toneOf(kept.me)}" data-do="resume"><span>Take up your conquest again<small>${esc(EMPIRES[kept.me].name)} · year ${kept.g.year} · ${landsOf(kept.g, kept.me)} lands — from where you left it</small></span></button>` : ''}
${tables.map((t) => `<button type="button" class="re-big" style="--tone: #7cc4f0" data-do="join" data-run="${t.run}"><span>Join ${esc(t.name)}'s table<small>${t.n} there · each takes an empire, the game plays the others · it begins when ${esc(t.name)} says so</small></span></button>`).join('')}
<button type="button" class="re-big" data-do="alone"><span>${kept ? 'A new conquest, alone' : 'Play alone'}<small>You against the six other empires, played by the game · kept when you leave${kept ? ' — the conquest that waits is given up' : ''}</small></span></button>
<button type="button" class="re-big" style="--tone: #b48cf0" data-do="host"><span>Open a table for friends<small>Whoever asks at this map table may join you: each takes an empire, the game plays the others</small></span></button>
</div><p class="re-note">${ctl.looking() ? 'Looking for the tables that are open…' : tables.length ? '' : 'No table is open here just now.'}</p><footer><button type="button" class="re-btn" data-do="rules">How to play</button><button type="button" class="re-btn" data-do="quit">Not now</button></footer>`;
    } else if (S.phase === 'pick') {
      const taken = ctl.taken();
      key = `pick|${S.kind}|${S.want}|${S.level}|${[...taken].map(([k, n]) => `${k}:${n}`).join()}`;
      if (key === this.keys.sheet) return;
      wide = true;
      const levels = S.want === 'guest' ? `<p class="re-note">This table plays at the level <b>${esc(LEVELS[g?.level]?.name || LEVELS[1].name)}</b>.</p>` : `<div class="re-levels">${LEVELS.map((V, k) => `<button type="button" data-do="level" data-k="${k}" class="${k === S.level ? 'on' : ''}"><b>${esc(V.name)}</b><small>${esc(V.note)}</small></button>`).join('')}</div>`;
      html = `<h2>Choose your empire</h2><p>Each begins in its own capital, pays its own price for robots and galleons, and has a way of its own.${S.kind === 'guest' && S.host ? ` You are joining ${esc(S.host.name)}'s table.` : ' First, how hard the six others are:'}</p>${levels}<div class="re-empires">${EMPIRES.map((E, k) => { const who = taken.get(k), L = LANDS[HOMES[k]]; return `<button type="button" class="re-emp" style="--tone: ${toneOf(k)}" data-do="pick" data-e="${k}" ${who ? 'disabled' : ''}>${flagOf(k, 'big')}<b>${esc(E.name)}</b><small>${who ? `taken by ${esc(who)}` : `${esc(L.city.name)} · ${esc(REGIONS[L.region].name)}`}</small><i class="re-start ${E.start}">${E.start === 'easy' ? 'an easy start' : E.start === 'hard' ? 'a hard start' : 'a fair start'}</i><span>robot ${money(E.army)} · galleon ${money(E.ship)}${E.carry > 1 ? ` (carries ${E.carry})` : ''}</span><em>${esc(E.way)}</em></button>`; }).join('')}</div><footer><button type="button" class="re-btn" data-do="back">Back</button></footer>`;
    } else if (S.phase === 'lobby') {
      const there = ctl.there(), host = S.kind === 'host';
      key = `lobby|${S.kind}|${S.empire}|${there.map((t) => `${t.name}:${t.empire}`).join()}`;
      if (key === this.keys.sheet) return;
      narrow = true;
      const list = `<ul class="re-there"><li style="--tone: ${toneOf(S.empire)}">${flagOf(S.empire)}You — ${esc(EMPIRES[S.empire]?.name || 'choosing an empire…')}</li>${there.map((t) => `<li style="--tone: ${toneOf(t.empire)}">${flagOf(t.empire)}${esc(t.name)} — ${esc(t.empire >= 0 ? EMPIRES[t.empire].name : 'choosing an empire…')}${t.host ? ' · opened the table' : ''}</li>`).join('')}</ul>`;
      html = host
        ? `<h2>Your table</h2><p>${there.length ? 'Here with you:' : 'Nobody has joined yet. Whoever walks up to this map table and asks to play is offered your table.'}</p>${list}<p class="re-note">The empires nobody takes are played by the game. Nobody can join once it has begun; everybody gives their orders at once, and a season may last ${Math.round(ctl.limit() / 60)} minutes.</p><footer><button type="button" class="re-btn" data-do="back">Close the table</button><button type="button" class="re-go" data-do="begin">${there.filter((t) => t.empire >= 0).length ? `Begin with ${there.filter((t) => t.empire >= 0).length === 1 ? esc(there.find((t) => t.empire >= 0).name) : `these ${there.filter((t) => t.empire >= 0).length}`}` : 'Begin alone'}</button></footer>`
        : `<h2>${esc(S.host?.name || 'A')}'s table</h2><p>The game begins when ${esc(S.host?.name || 'its host')} says so.</p>${list}<footer><button type="button" class="re-btn" data-do="back">Leave this table</button><button type="button" class="re-btn" data-do="repick">Change empire</button></footer>`;
    } else if (S.phase === 'over' && g) {
      const won = g.winner === S.me, dead = !g.alive[S.me];
      key = `over|${g.winner}|${S.me}|${S.t?.out}`;
      if (key === this.keys.sheet) return;
      narrow = true;
      const rows = g.playing.map((e) => [e, landsOf(g, e)]).sort((a, b) => b[1] - a[1]).map(([e, n]) => `<tr><td>${flagOf(e)}${esc(ctl.Who(e))}</td><td>${n ? `${n} lands` : 'no more'}</td></tr>`).join('');
      html = `<h1>${won ? 'THE WORLD IS YOURS' : g.winner >= 0 ? 'THE WORLD IS TAKEN' : dead ? 'YOUR EMPIRE IS NO MORE' : 'THE TABLE WENT ON'}</h1><p class="lead">${won ? `${esc(EMPIRES[S.me].name)} holds ${landsOf(g, S.me)} lands after ${seasonsOf(g)} seasons — year ${g.year}.` : g.winner >= 0 ? `${esc(ctl.Who(g.winner))} holds ${landsOf(g, g.winner)} lands in the year ${g.year}.` : dead ? `Your last land was taken in the year ${g.year}.` : 'The game plays your empire from here.'}</p><table class="re-table">${rows}</table>${this.graphHtml()}<p class="re-note">${won ? (g.level >= 1 ? `Level ${esc(LEVELS[g.level].name)}: your ${seasonsOf(g)} seasons go to the board of the fastest empires.` : `Level ${esc(LEVELS[g.level].name)}: not for the board — try ${esc(LEVELS[1].name)}.`) : `Level ${esc(LEVELS[g.level]?.name || '')}.`}</p><footer><button type="button" class="re-go" data-do="quit">Leave the table</button></footer>`;
    }
    if (key === this.keys.sheet) return;
    this.keys.sheet = key;
    veil.classList.toggle('on', !!html); veil.classList.toggle('clear', clear);
    sheet.className = `re-sheet${narrow ? ' narrow' : wide ? ' wide' : ''}`;
    sheet.innerHTML = html; sheet.scrollTop = 0;
    if (this.soft?.kind === 'move') this.moveLive();
  }

  /** How many lands each empire held, year after year: a line each, in its colour (what the session wrote down each spring, and now). */
  graphHtml() {
    const S = this.ctl.S, g = S.game, rows = [...(S.hist || []), [g.year + (g.season + 1) / 4, ...EMPIRES.map((_, e) => landsOf(g, e))]];
    if (rows.length < 3) return '';
    const W = 420, H = 124, l = 30, r = 10, t = 12, b = 22, y0 = rows[0][0], y1 = Math.max(rows[rows.length - 1][0], y0 + 1), most = Math.max(...rows.map((q) => Math.max(...q.slice(1)))), top = most * 1.3 >= EMPIRE.win ? Math.max(EMPIRE.win + 4, most + 2) : Math.max(8, Math.ceil(most * 1.3));
    const x = (year) => l + ((year - y0) / (y1 - y0)) * (W - l - r), y = (n) => H - b - (n / top) * (H - t - b);
    const lines = g.playing.map((e) => `<polyline points="${rows.map((q) => `${x(q[0]).toFixed(1)},${y(q[e + 1]).toFixed(1)}`).join(' ')}" fill="none" stroke="${toneOf(e)}" stroke-width="${e === S.me ? 3.2 : 1.8}" stroke-linejoin="round" stroke-linecap="round" opacity="${e === S.me ? 1 : 0.85}"/>`).join('');
    const years = []; for (let k = Math.ceil(y0), step = Math.max(1, Math.ceil((y1 - y0) / 8)); k <= y1; k += step) years.push(`<text x="${x(k).toFixed(1)}" y="${H - 7}" text-anchor="middle">${k}</text>`);
    return `<svg class="re-graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="The lands of each empire, year after year"><g font-family="system-ui, sans-serif" font-size="10" fill="rgba(244, 239, 226, 0.6)">${top >= EMPIRE.win ? `<line x1="${l}" y1="${y(EMPIRE.win)}" x2="${W - r}" y2="${y(EMPIRE.win)}" stroke="#f2c14e" stroke-dasharray="4 4" opacity="0.7"/><text x="${l - 5}" y="${y(EMPIRE.win) + 3.5}" text-anchor="end" fill="#f2c14e">${EMPIRE.win}</text>` : `<text x="${l - 5}" y="${y(top) + 3.5}" text-anchor="end">${top}</text><line x1="${l}" y1="${y(top)}" x2="${W - r}" y2="${y(top)}" stroke="rgba(255, 255, 255, 0.12)"/>`}<text x="${l - 5}" y="${y(0) + 3.5}" text-anchor="end">0</text><line x1="${l}" y1="${y(0)}" x2="${W - r}" y2="${y(0)}" stroke="rgba(255, 255, 255, 0.25)"/>${years.join('')}<text x="${W - r}" y="${t + 4}" text-anchor="end">lands, year after year</text></g>${lines}</svg>`;
  }

  moveHtml(m) {
    const ctl = this.ctl, S = ctl.S, g = S.game, me = S.me, E = EMPIRES[me], A = LANDS[m.from], D = LANDS[m.to], o = g.own[m.to], foe = o !== me, know = knows(g, me, m.to);
    const both = !m.fleet && wayBetween(me, m.from, m.to) && A.coast && D.coast && g.docked[m.from] > 0 && g.idle[m.from] > 0, sail = m.way === 'sail';
    const parts = foe ? [...attackParts(g, me, m.to, m.way).map(([w, x]) => `your robots — ${w}: ${times(x)}`), ...(know >= 1 ? defenceParts(g, m.to) : defenceParts({ ...g, fort: [] }, m.to)).map(([w, x]) => `its defenders — ${w}: ${times(x)}`)] : [];
    const title = m.fleet ? `Send galleons to ${esc(D.name)}` : foe ? `${sail ? 'Land in' : 'Attack'} ${esc(D.name)}` : `${sail ? 'Sail' : 'Move'} to ${esc(D.name)}`;
    return `<h2>${title}</h2>
<div class="re-vs"><div style="--tone: ${toneOf(me)}"><b>${flagOf(me)}${esc(A.name)}</b><small>${m.fleet ? `${galleons(g.docked[m.from])} ready` : `${robots(g.idle[m.from])} ready${sail ? ` · ${galleons(g.docked[m.from])}` : ''}`}</small></div><i>${sail || m.fleet ? ic('galleon', '#bfe6ff') : '➜'}</i><div style="--tone: ${toneOf(o)}"><b>${flagOf(o)}${esc(D.name)}</b><small>${foe ? `${esc(o < 0 ? 'nobody\'s' : ctl.Who(o))} · ${know === 2 ? robots(g.arm[m.to]) : know === 1 ? `${roughly(g.arm[m.to])} robots` : 'robots unknown'}${know >= 1 && g.fort[m.to] ? ' · fortified' : ''}` : `yours · ${robots(g.arm[m.to])}`}</small></div></div>
${both || (sail && !foe && g.docked[m.from] > 0) ? `<div class="re-quick" style="margin-bottom: 8px">${both ? `<button type="button" data-do="way" data-way="march" class="${!sail && !m.fleet ? 'on' : ''}">By land</button><button type="button" data-do="way" data-way="sail" class="${sail && !m.fleet ? 'on' : ''}">By galleon</button>` : ''}${!foe && A.coast && D.coast && g.docked[m.from] > 0 ? `${both ? '' : `<button type="button" data-do="way" data-way="sail" class="${!m.fleet ? 'on' : ''}">Robots, by galleon</button>`}<button type="button" data-do="way" data-way="sail" data-fleet="1" class="${m.fleet ? 'on' : ''}">Galleons alone</button>` : ''}</div>` : ''}
<div class="re-slide"><label><span>${m.fleet ? 'Galleons to send' : 'Robots to send'}</span><b>${m.n}</b></label><input type="range" min="1" max="${m.most}" value="${m.n}" step="1" aria-label="How many"></div>
<div class="re-quick"><button type="button" data-do="n" data-n="all">All ${m.most}</button>${m.most >= 4 ? '<button type="button" data-do="n" data-n="half">Half</button>' : ''}${!m.fleet && m.most > 10 ? '<button type="button" data-do="n" data-n="10">Leave 10 behind</button>' : ''}${!m.fleet && m.most > 30 ? '<button type="button" data-do="n" data-n="30">Leave 30 behind</button>' : ''}</div>
${foe && !m.fleet ? '<p class="re-odds"></p>' : ''}
${sail && !m.fleet ? '<p class="re-note re-boats" style="margin-top: 10px"></p>' : ''}
${parts.length ? `<ul class="re-note" style="margin-top: 8px">${parts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : foe && !m.fleet ? '<p class="re-note" style="margin-top: 8px">Robot against robot: nothing here helps either side.</p>' : ''}
<p class="re-note" style="margin-top: 10px">${foe && !m.fleet ? 'These are the chances as things stand: every empire moves at the same time, and may send robots there too — or take its own away.' : 'They leave when the season is played, and rest there until the next.'}</p>
<footer>${!foe && !m.fleet ? `<button type="button" class="re-btn" data-do="lookat">Look at ${esc(D.name)} instead</button>` : ''}<button type="button" class="re-btn" data-do="close">Not now</button><button type="button" class="re-go" data-do="go">Go</button></footer>`;
  }

  rulesHtml() {
    const rows = EMPIRES.map((E, k) => `<tr><td>${flagOf(k)}${esc(E.name)}<br><small>${esc(LANDS[HOMES[k]].city.name)}</small></td><td>${money(E.army)}</td><td>${money(E.ship)}${E.carry > 1 ? ` ·${E.carry}` : ''}</td><td>${esc(E.way)}</td></tr>`).join('');
    return `<h2>How to play ${esc(EMPIRE.name)}</h2>
<p>Seven empires of robots share the world: ${LANDS.length} lands in seven regions. <b>Hold ${EMPIRE.win} lands and the world is yours.</b></p>
<h3>A season</h3>
<ul><li><b>All the empires play at once.</b> You give your orders; nothing moves until you press <b>OK</b> — and everybody else has. Then everything happens together.</li><li><b>Tap a land of yours, then the land its robots should go to</b>: a sheet asks how many, and says your chances. A neighbour is reached by land; any other coast by galleon. Your order is an arrow on the map: open the land's card to take it back.</li><li>Robots bound for a land of their own get there before anything is fought. Two columns that march at each other <b>meet on the border</b>. Of two empires that want the same land, the stronger is there first.</li><li>What you leave behind is all that defends a land: <b>do not empty the lands an enemy stands beside</b>.</li><li>Drag the map to move it; the wheel, two fingers or the + and − buttons bring it nearer.</li></ul>
<h3>Money</h3>
<ul><li>A year is four seasons. <b>Money comes every spring</b>: what each of your lands yields, ${money(EMPIRE.city)} more for a city, and a bonus for each region you hold whole. <b>It is spent in spring</b>, too: the three other seasons are for marching and sailing.</li><li><b>Robots</b> are raised in your cities, ${EMPIRE.lot.army} at a time; they move the season after.</li><li><b>Galleons</b> are built in your cities on a coast. A galleon carries robots from a coast to any coast, and fights nobody — a landing is worth ${times(EMPIRE.landing)} a march.</li><li><b>A fort</b> (${money(EMPIRE.fort)}) makes the defenders of a land worth ${times(EMPIRE.fortified)}. It falls with the land.</li><li><b>The militia of a land that is nobody's</b>, beside one of yours, can be bought over: its robots join you and the land is yours, without a fight. Its price grows with its robots and with what it yields.</li><li><b>A spy</b> (${money(EMPIRE.spy)}, in any season) counts the robots of a land you cannot see, until spring.</li></ul>
<h3>The ground</h3>
<ul><li><b>Mountain ranges shut borders</b>: where a brown ridge runs between two lands, robots do not cross — go round, or by sea.</li><li>Defenders are worth more on rough ground: ${TERRAIN.filter((t, k) => t.def !== 1 && k !== 5).map((t) => `${t.name} ${times(t.def)}`).join(', ')}.</li><li>In <b>winter</b>, an attack on ice or on mountains is worth ${times(EMPIRE.winter)}.</li><li>In the <b>first year</b> the empires leave each other alone: take what is nobody's.</li></ul>
<h3>The seven empires</h3>
<table class="re-table"><tr><th>Empire</th><th>Robot</th><th>Galleon</th><th>Its way</th></tr>${rows}</table>
<h3>How hard</h3>
<ul>${LEVELS.map((V) => `<li><b>${esc(V.name)}</b> — ${esc(V.note)}</li>`).join('')}</ul>
<h3>With others</h3>
<p>Open a table: whoever asks at the map table may join, each takes an empire, the game plays the rest. Everybody gives their orders at the same time; a season is timed, and whoever lets two pass leaves their empire to the game.</p>
<footer><button type="button" class="re-go" data-do="close">Back to the map</button></footer>`;
  }
}
