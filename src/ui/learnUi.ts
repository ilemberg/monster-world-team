// Screens for the learning side: who's playing, the duel card (question, number pad,
// picture choices, letter tiles, help), the pie splat, and the hidden parent peek.
// Everything works with the mouse, the keyboard, or a gamepad (stick + one button).
import { home } from '../net/home';
import { LOOKS, itemOf, keyOf, type CarLook, type LookSlot } from '../world/carLook';
import { NAMES, readSave } from '../learn/save';
import { say as speak, stopVoice } from '../audio/voice';
import type { Actions } from '../engine/input';
import type { Asked, Kid } from '../learn/engine';
import { BIG_XP, GROW_XP, MORE, players, progressOf, type Learner } from '../learn/engine';
import { topicName } from '../learn/skills';
import { shuffle } from '../learn/topics';
import { asBody, CATALOG, COLOR_SLOTS, EMPTY_SLOTS, SLOT_ICON, SLOT_NAME, isFree, item, type ShopItem, type Slot } from '../actors/outfit';
import type { Wear } from '../actors/look';
import type { DressingRoom } from './dressing';
import { STARTERS, type PetName } from '../actors/pet';
import { sfx } from '../audio/sfx';

const css = `
.mw-ov { position: fixed; inset: 0; display: none; place-items: center; font-family: Fredoka, system-ui, sans-serif; color: #23305a; z-index: 20; }
.mw-ov.on { display: grid; }
.mw-b { font: 600 24px Fredoka, system-ui, sans-serif; color: #23305a; background: #fffbef; border: 0; border-radius: 18px; padding: 12px 20px; cursor: pointer;
  box-shadow: 0 5px 0 #0002, inset 0 0 0 3px #e9e2cc; min-width: 64px; transition: transform .08s; }
.mw-b:hover { background: #fff3c4; }
.mw-b:active { transform: translateY(3px); box-shadow: 0 2px 0 #0002; }
.mw-b.f { box-shadow: 0 5px 0 #0002, inset 0 0 0 4px #ffc928, 0 0 0 4px #ffc92877; }
.mw-b.go { background: #7bdc6a; color: #fff; text-shadow: 0 2px 0 #0003; }
.mw-b.no { background: #e9e6f2; }
/* who's playing */
#mw-who { background: radial-gradient(circle at 50% 30%, #2b3d7a, #0b1020); }
#mw-who h1 { color: #fff; font-size: 54px; margin: 0 0 30px; text-align: center; text-shadow: 0 4px 0 #0005; }
#mw-who .row { display: flex; gap: 40px; justify-content: center; }
#mw-who .mw-b { width: 260px; height: 268px; font-size: 46px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; }
#mw-who .mw-b small { font-size: 24px; font-weight: 500; color: #fff; padding: 4px 16px; border-radius: 99px; }
#mw-who .mw-b.quit { width: auto; height: auto; font-size: 22px; flex-direction: row; margin: 26px auto 0; padding: 10px 22px; }
#mw-who .face { font-size: 70px; line-height: 1; }
#mw-who .nm { line-height: 1.05; } #mw-who .nm.long { font-size: .68em; }
#mw-who:has(.many) { overflow: auto; align-items: safe center; } #mw-who .many { max-width: 1120px; padding: 20px; } #mw-who .many h1 { margin-bottom: 20px; } #mw-who .many .row { flex-wrap: wrap; gap: 20px; } #mw-who .many .mw-b { width: 200px; height: 212px; font-size: 36px; gap: 7px; } #mw-who .many .face { font-size: 50px; } #mw-who .many .mw-b small { font-size: 19px; } #mw-who .many .mw-b em { font-size: 18px; } #mw-who .many .code { margin-top: 6px; }
#mw-who .mw-b em { font-style: normal; font-size: 22px; opacity: .75; }
.mw-form { max-width: 640px; margin: 0 auto; } .mw-form p { font-size: 22px; line-height: 1.35; margin: 8px 0; } .mw-form p.big { font-size: 34px; font-weight: 700; } .mw-form p.bad { color: #d3345a; font-weight: 600; min-height: 30px; }
.mw-form .row2 { flex-wrap: wrap; } .mw-form input { font: 600 28px Fredoka, system-ui, sans-serif; color: #23305a; width: 100%; box-sizing: border-box; padding: 12px 18px; border-radius: 16px; border: 4px solid #ffc928; background: #fff; text-align: center; outline: none; }
.mw-form .hold { background: linear-gradient(90deg, #ff8ba0 var(--h, 0%), #ffdbe1 var(--h, 0%)); touch-action: none; user-select: none; }
/* badge with name and coins */
#mw-badge { position: fixed; top: 14px; left: 14px; z-index: 10; font: 600 20px Fredoka, system-ui, sans-serif; color: #23305a; background: #fffbef;
  border-radius: 99px; padding: 6px 16px 6px 8px; box-shadow: 0 4px 0 #0003; cursor: pointer; display: none; align-items: center; gap: 10px; border: 0; }
#mw-badge .dot { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-size: 16px; }
/* duel */
#mw-duel { place-items: center end; padding-right: 4vw; pointer-events: none; }
#mw-duel > * { pointer-events: auto; }
#mw-top:empty { display: none !important; }
#mw-top { position: fixed; top: 16px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 14px; background: #fffbef; border-radius: 99px; padding: 8px 18px; box-shadow: 0 4px 0 #0003; font-size: 22px; font-weight: 600; }
#mw-top .quit { font-size: 18px; padding: 6px 14px; background: #e9e6f2; margin-left: 6px; }
#mw-meter { width: 260px; height: 22px; border-radius: 99px; background: #e9e6f2; overflow: hidden; box-shadow: inset 0 2px 0 #0002; }
#mw-meter i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #ff9ecb, #ff5d9e); border-radius: 99px; transition: width .5s; }
#mw-card { background: #fffbef; border-radius: 30px; padding: 22px 30px 24px; box-shadow: 0 8px 0 #0003, 0 0 0 5px #ffc928; min-width: 460px; max-width: 46vw; max-height: 86vh; overflow: auto; box-sizing: border-box; text-align: center; position: relative; }
/* a smaller window (a laptop, or the browser's bars showing): the whole card shrinks so nothing is cut off */
@media (max-height: 1010px) { #mw-card { zoom: .84; max-height: calc(86vh / .84); } }
@media (max-height: 840px) { #mw-card { zoom: .68; max-height: calc(86vh / .68); } }
#mw-card:has(> .tag) { padding-top: 50px; } #mw-card .tag { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); background: #ff5d73; color: #fff; padding: 4px 18px; border-radius: 99px; font-weight: 700; font-size: 20px; }
#mw-card .q { font-size: 72px; font-weight: 700; letter-spacing: 2px; margin: 6px 0; }
#mw-card .q.small { font-size: 46px; }
#mw-card .pic { font-size: 110px; line-height: 1.1; }
#mw-card .say { margin-left: 10px; font-size: 30px; padding: 6px 14px; vertical-align: middle; }
#mw-card .pad { display: grid; grid-template-columns: repeat(3, 84px); gap: 10px; justify-content: center; margin-top: 10px; }
#mw-card .pad .mw-b { font-size: 34px; height: 70px; }
#mw-card .shown { font-size: 54px; font-weight: 700; min-height: 70px; min-width: 200px; display: inline-block; border-bottom: 5px solid #23305a33; margin: 4px 0 8px; }
#mw-card .ch { display: flex; gap: 18px; justify-content: center; margin-top: 12px; }
#mw-card .ch .mw-b { font-size: 54px; min-width: 120px; height: 120px; }
#mw-card .ch .mw-b.picb { font-size: 80px; }
#mw-card .ch .mw-b.picb.two { font-size: 54px; white-space: nowrap; letter-spacing: -4px; }
#mw-card .ch { flex-wrap: wrap; }
#mw-card .q.mid { font-size: 33px; line-height: 1.2; letter-spacing: 1px; max-width: 560px; margin: 4px auto; }
#mw-card .ch.four .mw-b { min-width: 88px; } #mw-card .ch.four.mid { gap: 12px; } #mw-card .ch.four.mid .mw-b { font-size: 28px; padding: 0 14px; height: 80px; }
#mw-card .ch.mid .mw-b { font-size: 34px; height: 92px; padding: 0 22px; }
#mw-card .ch.col { flex-direction: column; gap: 10px; align-items: stretch; max-width: 560px; margin-left: auto; margin-right: auto; }
#mw-card .ch.col .mw-b { font-size: 25px; line-height: 1.2; height: auto; min-height: 62px; padding: 10px 20px; }
#mw-card .ch .mw-b.picb.lab { font-size: 62px; line-height: 1.05; height: 128px; padding: 4px 14px; }
#mw-card .ch .mw-b.picb.lab small { display: block; font-size: 22px; }
#mw-card .ch.bal.long { gap: 12px; } #mw-card .ch.bal.long .mw-b { width: 178px; height: 172px; font-size: 21px; line-height: 1.15; padding: 8px 14px; }
#mw-card .passage { font-size: 23px; line-height: 1.42; text-align: left; background: #fff; border-radius: 16px; padding: 12px 18px; max-width: 580px; margin: 4px auto 8px; box-shadow: inset 0 0 0 2px #23305a18; }
#mw-card .line { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; min-height: 58px; padding: 6px 10px; margin: 6px auto 12px; border-radius: 16px; background: #f0ebda; max-width: 560px; font-size: 28px; font-weight: 600; }
#mw-card .line i { font-style: normal; background: #fff; border-radius: 10px; padding: 4px 12px; } #mw-card .line i.gap { background: #0000000d; min-width: 34px; min-height: 34px; }
#mw-card .tiles.words .mw-b { font-size: 28px; width: auto; height: 64px; padding: 0 18px; }
#mw-card .thing { font-size: 40px; font-weight: 700; background: #fff; border-radius: 18px; padding: 14px 26px; display: inline-block; margin: 8px 0 4px; box-shadow: 0 4px 0 #0002; animation: mwpop .25s; }
@keyframes mwpop { 0% { transform: scale(.6); } 70% { transform: scale(1.06); } }
#mw-card .bins { display: flex; gap: 14px; justify-content: center; margin-top: 10px; }
#mw-card .bins .mw-b { flex: 1; min-width: 140px; min-height: 150px; font-size: 25px; line-height: 1.15; padding: 12px 10px; display: flex; flex-direction: column; align-items: center; gap: 5px; border-radius: 16px 16px 34px 34px; }
#mw-card .bins small { font-size: 18px; font-weight: 600; background: #fff; color: #23305a; border-radius: 8px; padding: 2px 9px; } #mw-card .bins small.fix { background: #ffe2b8; }
#mw-card .bad { animation: mwshake .35s; }
#mw-card .pairs { display: grid; grid-template-columns: auto auto; gap: 10px 26px; justify-content: center; margin-top: 8px; }
#mw-card .pairs .mw-b { font-size: 25px; line-height: 1.15; min-height: 60px; min-width: 150px; max-width: 290px; padding: 8px 16px; }
#mw-card .pairs .mw-b.sel { outline: 5px solid #ff9d1c; } #mw-card .pairs .mw-b:disabled { background: #d6f5d6; color: #23305a; box-shadow: none; opacity: 1; }
#mw-card .ans.list { font-size: 25px; line-height: 1.35; } #mw-card .ans.list div { margin: 3px 0; }
#mw-card .grid { display: grid; gap: 6px; margin: 6px auto 2px; max-width: 420px; }
#mw-card .gs { display: flex; justify-content: space-between; align-items: center; padding: 6px 14px; border-radius: 12px; background: #f0ebda; font-size: 26px; font-weight: 600; opacity: .55; }
#mw-card .gs b { min-width: 90px; text-align: right; font-size: 30px; }
#mw-card .gs.cur { opacity: 1; outline: 4px solid #7fd3ff; background: #fff; }
#mw-card .gs.good { opacity: 1; background: #d6f5d6; }
#mw-card .gs.fix { opacity: 1; background: #ffe2b8; }
#mw-card .trick { font-size: 20px; background: #fff6d6; border-radius: 10px; padding: 6px 10px; }
#mw-card .letter { font-size: 150px; font-weight: 700; line-height: 1; color: #e8590c; }
#mw-card .why { font-size: 22px; font-weight: 600; color: #23305a; background: #e6f4ff; border-radius: 12px; padding: 8px 12px; }
#mw-card .q.story { font-size: 24px; line-height: 1.3; max-width: 520px; margin: 0 auto; }
#mw-card .slots { display: flex; gap: 10px; justify-content: center; margin: 8px 0; }
#mw-card .slots span { width: 70px; height: 80px; border-radius: 14px; background: #f0ebda; font-size: 54px; font-weight: 700; display: grid; place-items: center; }
#mw-card .tiles { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
#mw-card .tiles .mw-b { font-size: 46px; width: 84px; height: 84px; padding: 0; }
#mw-card .tiles .mw-b.used { opacity: .25; }
#mw-card .help { margin-top: 12px; background: #eef7ff; border-radius: 18px; padding: 10px 16px; font-size: 24px; display: none; }
#mw-card .help.on { display: block; }
#mw-card .foot { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; gap: 12px; }
#mw-card .foot .note { font-size: 20px; color: #6b6f86; }
#mw-card .row2 { display: flex; gap: 16px; justify-content: center; margin-top: 16px; }
#mw-card p { margin: 6px 0; font-size: 26px; }
#mw-card .rows div { font-size: 26px; line-height: 1.15; }
#mw-card .rows.many div { font-size: 15px; }
#mw-card .area, #mw-card .area4 { display: flex; height: 70px; margin: 8px auto; max-width: 480px; gap: 4px; }
#mw-card .area div { background: #ffd8a8; border-radius: 8px; display: grid; place-items: center; font-weight: 600; min-width: 70px; }
#mw-card .area div + div { background: #a5d8ff; }
#mw-card .area4 { display: grid; grid-template-columns: 2fr 1fr; grid-template-rows: 2fr 1fr; height: 150px; max-width: 360px; }
#mw-card .area4 div { display: grid; place-items: center; border-radius: 8px; background: #ffd8a8; font-weight: 600; }
#mw-card .area4 div:nth-child(2) { background: #a5d8ff; } #mw-card .area4 div:nth-child(3) { background: #b2f2bb; } #mw-card .area4 div:nth-child(4) { background: #eebefa; }
#mw-card .bar { display: flex; height: 34px; max-width: 420px; margin: 8px auto; border: 3px solid #23305a; border-radius: 8px; overflow: hidden; }
#mw-card .bar span { flex: 1; border-right: 2px solid #23305a; } #mw-card .bar span:last-child { border-right: 0; }
#mw-card .word { font-size: 54px; font-weight: 700; letter-spacing: 6px; }
#mw-card .hl { color: #ff5d73; }
#mw-card .ans { font-size: 64px; font-weight: 700; color: #2f9e44; }
#mw-card .ok { color: #2f9e44; font-size: 40px; font-weight: 700; }
#mw-card.shake { animation: mwshake .35s; }
@keyframes mwshake { 25% { transform: translateX(-12px); } 75% { transform: translateX(12px); } }
#mw-toast { position: fixed; top: 90px; left: 50%; transform: translateX(-50%); font: 700 38px Fredoka, system-ui, sans-serif; color: #fff; text-shadow: 0 4px 0 #0006; opacity: 0; transition: opacity .3s; pointer-events: none; z-index: 21; white-space: nowrap; }
#mw-toast.long{text-align:center;font-size:min(30px,2.6vw);line-height:1.25;white-space:pre-line;width:min(720px,58vw);text-wrap:balance}
/* pie in the face */
#mw-splat { position: fixed; inset: 0; pointer-events: none; opacity: 0; transition: opacity .6s; z-index: 19; }
#mw-splat.on { opacity: 1; transition: opacity .05s; }
#mw-splat i { position: absolute; background: radial-gradient(circle at 38% 32%, #fff 0 20%, #fff8ea 50%, #f1dfba); box-shadow: inset -6px -8px 0 #0000000d; opacity: .96; }
/* balloon pop answers */
#mw-card .ch.bal .mw-b { border-radius: 50% 50% 48% 48% / 56% 56% 44% 44%; background: radial-gradient(circle at 35% 30%, #fff8 0 12%, var(--bc) 40%); color: #fff; text-shadow: 0 3px 0 #0005; width: 120px; height: 140px; position: relative; }
#mw-card .ch.bal .mw-b::after { content: ''; position: absolute; left: 50%; bottom: -14px; width: 2px; height: 16px; background: #555; }
#mw-splat.goo i { background: radial-gradient(circle at 38% 32%, #f4ffe0 0 12%, #a8f06acc 45%, #5cc23caa); }
#mw-splat.zap i { background: radial-gradient(circle at 38% 32%, #fff 0 12%, #e0c8ffcc 45%, #a36bffaa); border-radius: 50% !important; }
#mw-splat.mud i { background: radial-gradient(circle at 38% 32%, #c9a27a 0 10%, #8a5a32ee 45%, #5e3a1ccc); }
#mw-splat.fire i { background: radial-gradient(circle at 38% 32%, #fff6c0 0 12%, #ffb02ecc 45%, #ff5a1faa); border-radius: 50% !important; }
#mw-mission { position: fixed; top: 66px; left: 14px; width: 50px; height: 50px; z-index: 12; background: #23305aee; color: #fff; font: 600 25px Fredoka, system-ui, sans-serif; padding: 0; border: 0; border-radius: 50%; box-shadow: 0 4px 14px #0004; display: none; align-items: center; justify-content: center; cursor: pointer; }
#mw-mission.waits { background: #ff5ca8; box-shadow: 0 0 0 4px #ffd23f, 0 4px 14px #0004; animation: mwcall 2.4s ease-in-out infinite; }
#mw-mission b { position: absolute; right: -10px; bottom: -8px; min-width: 24px; height: 24px; box-sizing: border-box; padding: 0 6px; background: #fff; color: #23305a; border-radius: 8px; font-size: 15px; line-height: 24px; box-shadow: 0 2px 0 #0003; }
#mw-way { position: fixed; top: 66px; left: 74px; min-height: 50px; max-width: min(330px, 30vw); z-index: 11; display: none; align-items: center; gap: 10px; padding: 6px 16px 6px 12px; border: 0; border-radius: 18px; background: #23305ad9; color: #fff; font: 500 17px/1.2 Fredoka, system-ui, sans-serif; text-align: left; box-shadow: 0 4px 14px #0004; cursor: pointer; }
#mw-way i { flex: none; width: 34px; height: 34px; } #mw-way i svg { width: 100%; height: 100%; display: block; } #mw-way b { font-weight: 600; } #mw-way em { font-style: normal; color: #ffd23f; font-weight: 700; margin-right: 8px; white-space: nowrap; } #mw-way small { display: block; font-size: 15px; color: #ffe9a8; margin-top: 2px; }
@keyframes mwcall { 0%, 60%, 100% { transform: none; } 70% { transform: translateY(-7px) rotate(-8deg); } 80% { transform: none; } 88% { transform: translateY(-4px) rotate(8deg); } }
.mw-story .pic { font-size: 84px; }
.mw-story .news { background: #c92a2a; color: #fff; font-weight: 700; letter-spacing: 2px; display: inline-block; padding: 3px 12px; border-radius: 6px; font-size: 16px; }
#mw-card .row2.lines { display: grid; grid-template-columns: 1fr; gap: 8px; } #mw-card .row2.lines .mw-b { width: 100%; text-align: left; line-height: 1.25; padding: 10px 18px; }
#mw-card .row2.four { display: grid; grid-template-columns: 1fr 1fr; } .mw-story .row2 .mw-b { min-width: 130px; } #mw-card .row2.four .mw-b:last-child:nth-child(odd) { grid-column: 1 / -1; display: flex; align-items: center; justify-content: center; gap: 14px; } #mw-card .row2.four .mw-b:last-child:nth-child(odd) .face { width: 52px; height: 52px; font-size: 26px; margin: 0; } #mw-card .row2.four:has(:nth-child(5)) .mw-b:not(:last-child) .face { width: 72px; height: 72px; font-size: 36px; margin-bottom: 3px; }
#mw-card .row2.four.many { grid-template-columns: 1fr 1fr 1fr; gap: 12px; } #mw-card .row2.four.many .mw-b { min-width: 0; padding-left: 6px; padding-right: 6px; font-size: 21px; } #mw-card .row2.four.many .mw-b:last-child:nth-child(odd) { grid-column: auto; display: block; }
.mw-story .row2 .mw-b .face { display: grid; place-items: center; width: 90px; height: 90px; border-radius: 50%; font-size: 44px; margin: 0 auto 6px; }
#mw-splat.water i { background: radial-gradient(circle at 38% 32%, #fff 0 10%, #9fe2ffcc 45%, #3d9be9aa); }
/* shop */
#mw-shop { background: #0b1020aa; }
#mw-shop .box { background: #fffbef; border-radius: 30px; padding: 20px 26px; box-shadow: 0 8px 0 #0003, 0 0 0 5px #ffc928; max-width: 1000px; max-height: 88vh; overflow: auto; }
#mw-shop .head { display: flex; align-items: center; gap: 20px; font-size: 34px; font-weight: 700; }
#mw-shop .head .coins { margin-left: auto; }
#mw-shop .msg { min-height: 30px; font-size: 22px; color: #ff5d73; font-weight: 600; margin: 6px 0; }
#mw-shop .grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; }
#mw-shop .it { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 6px; font-size: 16px; }
#mw-shop .it .ic { font-size: 46px; position: relative; }
#mw-shop .it .sw { position: absolute; right: -6px; bottom: 2px; width: 20px; height: 20px; border-radius: 50%; border: 3px solid #fff; }
#mw-shop .it .pr { font-size: 18px; color: #6b6f86; }
#mw-shop .it.on { background: #d9f7d0; } #mw-shop .it.on .pr { color: #2f9e44; }
#mw-shop .it.poor { opacity: .55; }
/* the dressing room: the child on the left, everything to wear on the right */
#mw-shop.look { background: none; display: block; } body:has(#mw-shop.look) :is(#mw-badge, #mw-mission, #mw-way) { display: none !important; }
#mw-shop.look .mir { position: absolute; inset: 0 52% 0 0; cursor: grab; } #mw-shop.look .mir:active { cursor: grabbing; }
#mw-shop.look .box { position: absolute; right: 2vw; top: 3vh; bottom: 3vh; width: 50vw; box-sizing: border-box; max-width: none; max-height: none; overflow: hidden; display: flex; flex-direction: column; padding: 16px 18px 12px; }
#mw-shop.look .head { font-size: 28px; gap: 14px; } #mw-shop.look .head .mw-b { font-size: 20px; padding: 8px 16px; }
#mw-shop.look .tabs { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px; margin: 10px 0 8px; }
#mw-shop.look .tab { font-size: 12px; line-height: 1.05; padding: 5px 2px 6px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; gap: 1px; } #mw-shop.look .tab i { font-style: normal; font-size: 25px; line-height: 1.15; } #mw-shop .tab.on { background: #ffc928; }
#mw-shop.look .grid { flex: 1; overflow: auto; grid-template-columns: repeat(5, minmax(0, 1fr)); grid-auto-rows: max-content; gap: 10px; align-content: start; padding: 6px 8px 8px 6px; scrollbar-width: thin; } #mw-shop.look .grid.cols { grid-template-columns: repeat(6, 1fr); }
#mw-shop.look .it { padding: 6px 4px 7px; font-size: 15px; line-height: 1.1; gap: 3px; min-height: 0; border-radius: 18px; } #mw-shop.look .it canvas { width: 100%; aspect-ratio: 1; border-radius: 13px; background: #cfe4ff; }
#mw-shop.look .it .sw { position: static; width: 62px; height: 62px; border: 5px solid #fff; box-shadow: 0 2px 0 #0002; } #mw-shop.look .it .pr { font-size: 15px; min-height: 17px; }
#mw-shop.look .it.try { background: #ffe9a8; } #mw-shop.look .it.try .pr { color: #b35c00; font-weight: 700; }
#mw-shop.look .low { display: flex; align-items: center; gap: 12px; min-height: 48px; } #mw-shop.look .msg { flex: 1; font-size: 19px; margin: 0; min-height: 0; } #mw-shop.look .buy { font-size: 21px; padding: 9px 18px; background: #ffc928; }
#mw-shop.look .low .x { margin-top: 8px; font-size: min(34px, 4.6vh); padding: 1.3vh 34px; border-radius: 22px; white-space: nowrap; animation: mw-go 1.1s ease-in-out infinite; } @keyframes mw-go { 50% { transform: scale(1.035); filter: brightness(1.12); } }
/* half a screen wide (both children side by side on one computer): cards go to the bottom, lines get a place of their own */
body:has(#mw-shop.look.on) #mw-toast { display: none; }
@media (max-aspect-ratio: 5/4) {
  #mw-toast { top: 150px; font-size: 28px; white-space: normal; width: 88vw; text-align: center; text-wrap: balance; } #mw-toast.long { font-size: 22px; width: 88vw; }
  #mw-duel { place-items: end center; padding: 0 0 2.5vh; } #mw-card { max-width: 94vw; max-height: 60vh; }
  #mw-shop.look .mir { right: 60%; } #mw-shop.look .box { width: 58vw; right: 1vw; } #mw-shop.look .tabs { grid-template-columns: repeat(5, minmax(0, 1fr)); } #mw-shop.look .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
/* the backpack */
#mw-shop.bag .box { width: 860px; max-width: 94vw; box-sizing: border-box; } #mw-shop.bag .head .x { margin-left: auto; font-size: 22px; padding: 8px 18px; }
#mw-shop.bag .tabs { display: flex; align-items: stretch; gap: 10px; margin: 12px 0 16px; } #mw-shop.bag .tab { flex: 1; font-size: 20px; padding: 8px 6px; line-height: 1.15; } #mw-shop.bag .tab i { display: block; font-style: normal; font-size: 34px; }
#mw-shop.bag .lr { align-self: center; background: #23305a; color: #fff; border-radius: 10px; padding: 4px 9px; font-size: 16px; }
#mw-shop.bag .grid { grid-template-columns: repeat(4, 1fr); min-height: 270px; align-content: start; } #mw-shop.bag .it { font-size: 20px; padding: min(14px, 1.2vh) 6px; } #mw-shop.bag .it .ic { font-size: min(54px, 6.4vh); line-height: 1.15; }
/* parent peek */
#mw-peek { background: #0b1020ee; color: #fff; place-items: start center; overflow: auto; padding: 30px; }
#mw-peek .wrap { max-width: 980px; width: 100%; }
#mw-peek h1 { margin: 0 0 4px; } #mw-peek h2 { margin: 26px 0 8px; }
#mw-peek .note { color: #aab; font-size: 15px; }
#mw-peek .kid { background: #1a2347; border-radius: 18px; padding: 16px 20px; margin-top: 18px; }
#mw-peek table { border-collapse: collapse; font-size: 16px; width: 100%; }
#mw-peek td, #mw-peek th { padding: 5px 8px; text-align: left; border-bottom: 1px solid #ffffff14; }
#mw-peek .st { display: flex; height: 14px; border-radius: 99px; overflow: hidden; background: #ffffff1a; min-width: 240px; }
#mw-peek .st b { background: #7bdc6a; } #mw-peek .st s { background: #ffc928; }
`;

/** The reading track's voice: a little slower, so every sound is clear. */
export function say(text: string) { return speak(text, { rate: 0.85, pitch: 1.1 }); }
const plain = (html: string) => { const d = document.createElement('div'); d.innerHTML = html.replace(/<\/(p|div)>/g, '. </$1>'); return (d.textContent ?? '').replace(/\p{Extended_Pictographic}|\uFE0F|…/gu, ' ').replace(/\s+/g, ' ').trim(); };

export type SplatKind = 'pie' | 'water' | 'race' | 'zap' | 'sneeze' | 'goo' | 'mud' | 'fire';
const SPLAT_TITLE: Record<SplatKind, string> = { pie: 'Splat! 🥧', water: 'Splash! 💦', race: '# zooms ahead! 💨', zap: 'Zap! You went tiny! ✨', sneeze: 'Ah-CHOO! 🤧', goo: 'Gloop! Slime! 🟢', mud: 'Splodge! Mud! 🟤', fire: 'Whoosh! Tickly fire breath! 🔥' };
export const BALLOON_CSS = ['#ff4d6d', '#3d8bff', '#ffb000'];
export const BALLOON_HEX = [0xff4d6d, 0x3d8bff, 0xffb000];
export interface Answer { right: boolean; helped: boolean; ms: number; /** until the first key, click or move of the stick: typing is not thinking */ think: number; given: string }

export class LearnUi {
  private who: HTMLDivElement; private duel: HTMLDivElement; private peek: HTMLDivElement; private shop: HTMLDivElement;
  private top: HTMLDivElement; private card: HTMLDivElement; private toastEl: HTMLDivElement; private splatEl: HTMLDivElement;
  badge: HTMLButtonElement;
  private focusI = 0;
  private navPrev = { x: 0, y: 0 };
  private onKey: ((e: KeyboardEvent) => void) | null = null;
  private onHelp: (() => void) | null = null;
  /** when the child began to answer the question on the card */ private began = 0; private begin: (() => void) | null = null;
  private onRepeat: (() => void) | null = null;
  private toastT = 0; /** is a line of text up there now */ get toasting() { return this.toastT > 0; }
  /** true while a screen wants the controls (the world ignores them) */
  get open() { return this.who.classList.contains('on') || this.duel.classList.contains('on') || this.peek.classList.contains('on') || this.shop.classList.contains('on') || !!this.other; }
  /** true while the duel card waits for the child */
  /** half a screen: the cards sit at the bottom, not on the right */
  get half() { return innerWidth < innerHeight * 1.25; }
  get carding() { return this.card.style.display !== 'none' && this.duel.classList.contains('on'); }

  constructor() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const mk = (id: string, cls = 'mw-ov') => { const d = document.createElement('div'); d.id = id; d.className = cls; document.body.appendChild(d); return d; };
    this.who = mk('mw-who'); this.duel = mk('mw-duel'); this.peek = mk('mw-peek'); this.shop = mk('mw-shop');
    this.toastEl = mk('mw-toast', ''); this.splatEl = mk('mw-splat', '');
    this.top = document.createElement('div'); this.top.id = 'mw-top'; this.duel.appendChild(this.top);
    this.card = document.createElement('div'); this.card.id = 'mw-card'; this.duel.appendChild(this.card);
    this.badge = document.createElement('button'); this.badge.id = 'mw-badge'; document.body.appendChild(this.badge);
    const letGo = () => { if (this.held) this.held.key = false; }; addEventListener('keyup', letGo); addEventListener('blur', () => { letGo(); if (this.held) this.held.mouse = null; });
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' && e.shiftKey) { this.togglePeek(); return; }
      if (this.peek.classList.contains('on')) { if (e.code === 'Escape') { this.togglePeek(); this.escUsed = true; } return; }
      if (!this.open) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code) && !e.repeat) {
        this.move(e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0, e.code === 'ArrowUp' ? -1 : e.code === 'ArrowDown' ? 1 : 0);
        e.preventDefault(); return;
      }
      if (e.code === 'KeyH' && this.onHelp) { this.onHelp(); return; }
      this.onKey?.(e);
      if (e.code === 'Escape' && !this.open) this.escUsed = true;
    });
  }
  /** This Esc press already closed a screen, so the game must not also leave the room or open the pet screen with it. */
  escUsed = false;

  // ---------- focus moving with a stick or the arrow keys ----------
  // ---------- a screen of its own (the story book): it gets the keys, the pad and the focus until it lets go ----------
  private other: HTMLElement | null = null;
  claim(el: HTMLElement, key: (e: KeyboardEvent) => void, again?: () => void) { this.other = el; this.onKey = key; this.onRepeat = again ?? null; this.setFocus(0); }
  release() { this.other = null; this.onKey = null; this.onRepeat = null; }
  refocus(i: number) { this.setFocus(i); }
  press() { this.buttons()[this.focusI]?.click(); }
  private buttons() { return [...(this.other ? this.other : this.who.classList.contains('on') ? this.who : this.shop.classList.contains('on') ? this.shop : this.card).querySelectorAll<HTMLButtonElement>('.mw-b:not([disabled])')].filter((b) => b.offsetParent); }
  private setFocus(i: number) {
    const bs = this.buttons(); if (!bs.length) return;
    this.focusI = Math.max(0, Math.min(bs.length - 1, i));
    bs.forEach((b, k) => b.classList.toggle('f', k === this.focusI));
    if (this.shop.classList.contains('look') || this.shop.classList.contains('bag') || this.who.classList.contains('on')) bs[this.focusI].scrollIntoView({ block: 'nearest' });
  }
  private focusOn(b: HTMLButtonElement | null) { const i = this.buttons().indexOf(b as HTMLButtonElement); if (i >= 0) this.setFocus(i); }
  private move(dx: number, dy: number) {
    const bs = this.buttons(); if (!bs.length) return; this.begin?.();
    const cur = bs[this.focusI]?.getBoundingClientRect() ?? bs[0].getBoundingClientRect();
    const cx = cur.left + cur.width / 2, cy = cur.top + cur.height / 2;
    let best = -1, bd = Infinity;
    bs.forEach((b, i) => {
      if (i === this.focusI) return;
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2 - cx, y = r.top + r.height / 2 - cy;
      const along = x * dx + y * dy; if (along <= 4) return;
      const d = along + Math.abs(x * dy - y * dx) * 2.5;
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0) this.setFocus(best);
  }
  /** Gamepad: the stick moves the focus, the action button presses, help asks for help, jump repeats the voice. */
  nav(a: Actions, usualPad = true) {
    const x = Math.abs(a.moveX) > 0.55 ? Math.sign(a.moveX) : 0, y = Math.abs(a.moveY) > 0.55 ? -Math.sign(a.moveY) : 0;
    if ((x && x !== this.navPrev.x) || (y && y !== this.navPrev.y)) this.move(x !== this.navPrev.x ? x : 0, y !== this.navPrev.y ? y : 0);
    this.navPrev = { x, y };
    if (a.tool) this.move(a.tool === 3 ? -1 : a.tool === 4 ? 1 : 0, a.tool === 1 ? -1 : a.tool === 2 ? 1 : 0);
    // ✕ (A) chooses; □ (X) says it again. A pad set up by hand uses its own action and jump buttons.
    const choose = usualPad ? a.jump : a.action, again = usualPad ? a.action : a.jump;
    if (choose || (again && !this.onRepeat)) this.buttons()[this.focusI]?.click();
    else if (again) this.onRepeat?.();
    { const z = Math.sign(a.zoom); if (z && z !== this.tabHeld) this.onTab?.(z); this.tabHeld = z; }
    if (a.help) this.onHelp?.();
    this.padHeld = a.hold;
  }

  /** ○ (B) or Options: leave the game or close the screen, like Esc. */
  back() { if (this.onQuit) this.onQuit(); else this.onKey?.({ code: 'Escape' } as KeyboardEvent); }

  // ---------- who's playing ----------
  /** '#new' = a new player (src/ui/newPlayer.ts), '#quit' = another family */
  pickKid(): Promise<Kid | '#new' | '#quit'> {
    const all = players(), coins = (n: Kid) => { const p = readSave(n); return p?.lastActive ? `🪙 ${p.coins}` : 'New game'; };
    this.who.innerHTML = `<div class="${all.length > 2 ? 'many' : ''}"><h1>Who's playing?</h1><div class="row">${all.map((k) => `<button class="mw-b" data-k="${k.name}"><span class="face">${k.face}</span><span class="nm${k.name.length > 7 ? ' long' : ''}">${k.name}</span><small style="background:${k.color}">${k.blurb}</small><em>${coins(k.name)}</em></button>`).join('')}${MORE ? '<button class="mw-b" data-k="#new"><span class="face">➕</span><span class="nm">New player</span></button>' : ''}</div>${home() ? '<button class="mw-b quit" data-k="#quit">🚪 Quit our family</button>' : ''}</div>`;
    this.who.classList.add('on'); this.setFocus(0);
    return new Promise((res) => {
      this.who.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => { this.who.classList.remove('on'); this.onKey = null; res(b.dataset.k!); }));
      this.onKey = (e) => { if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); this.buttons()[this.focusI]?.click(); return; } const d = /^Digit([1-9])$/.exec(e.code); if (d && Number(d[1]) <= all.length) this.buttons()[Number(d[1]) - 1]?.click(); };
    });
  }
  /** Choose your starter monster (plan: Caleb, Logan or Emma). */
  pickPet(kid: string): Promise<PetName> {
    this.who.innerHTML = `<div><h1>Choose your monster, ${kid}!</h1><div class="row">${STARTERS.map((p) => `<button class="mw-b" data-k="${p.name}"><span class="face" style="display:grid;place-items:center;width:110px;height:110px;border-radius:50%;background:${p.color};font-size:56px">${p.name === 'Caleb' ? '👁️' : p.name === 'Logan' ? '🤘' : '🎀'}</span>${p.name}<small style="background:${p.color}">${p.blurb}</small></button>`).join('')}</div></div>`;
    this.who.classList.add('on'); this.setFocus(1);
    return new Promise((res) => {
      this.who.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => { this.who.classList.remove('on'); this.onKey = null; res(b.dataset.k as PetName); }));
      this.onKey = (e) => { if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.buttons()[this.focusI]?.click(); const d = /^Digit([1-3])$/.exec(e.code); if (d) this.buttons()[Number(d[1]) - 1]?.click(); };
    });
  }

  /** The pet care card: feed, wash, nap. act() runs the little scene and returns a line to show. */
  petCard(L: Learner, act: (k: 'feed' | 'wash' | 'nap') => Promise<string>): Promise<void> {
    this.duel.classList.add('on'); this.top.innerHTML = '';
    let msg = '', busy = false;
    return new Promise((res) => {
      const close = () => { if (busy) return; this.hideCard(); this.duel.classList.remove('on'); res(); };
      const draw = (focus = 0) => {
        const pet = L.p.pet!, from = pet.stage === 'baby' ? 0 : GROW_XP, to = pet.stage === 'baby' ? GROW_XP : BIG_XP, have = Math.min(pet.xp, to) - from;
        const mood = L.petMood === 'sleepy' ? 'is sleepy' : L.petMood === 'grumpy' ? 'is grumpy' : 'is happy';
        const done = (k: string) => (pet.cared[k] ? ' ✔' : '');
        this.showCard(`<p style="font-size:32px;font-weight:700;margin-top:0">${pet.name} ${mood}</p>
          <div style="display:flex;align-items:center;gap:10px;justify-content:center;font-size:20px">${pet.stage === 'big' ? '⭐ Big enough to ride!' : `${pet.stage === 'baby' ? 'Growing' : 'Big enough to ride'}: <div id="mw-meter" style="width:220px"><i style="width:${(have / (to - from)) * 100}%"></i></div> ${have}/${to - from}`}</div>
          <p class="note" style="min-height:30px;color:#ff5d73;font-weight:600">${msg}</p>
          <div class="row2"><button class="mw-b" data-k="feed">🍪 Feed (${pet.food})${done('feed')}</button><button class="mw-b" data-k="wash">🛁 Wash${done('wash')}</button><button class="mw-b" data-k="nap">😴 Nap${done('nap')}</button></div>
          <p class="note">Caring for ${pet.name} gives a super move in your next game.</p>
          <div class="row2"><button class="mw-b go" data-k="close">Done</button></div>`);
        this.card.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', async () => {
          if (busy) return;
          const k = b.dataset.k!;
          if (k === 'close') { close(); return; }
          busy = true; this.card.style.opacity = '0.6';
          msg = await act(k as any);
          busy = false; this.card.style.opacity = '1';
          draw(this.buttons().indexOf(b));
        }));
        this.setFocus(focus);
      };
      draw();
      this.onKey = (e) => { if (e.code === 'Escape' || e.code === 'KeyP') close(); else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.buttons()[this.focusI]?.click(); };
    });
  }

  private lv = { n: 1, k: 0 };
  /** the level on the badge, and how far it is to the next (0 to 1) */
  setLevel(n: number, k: number) { this.lv = { n, k }; const r = this.badge.querySelector<HTMLElement>('.ring'); if (r) { r.style.setProperty('--k', String(k)); r.querySelector('b')!.textContent = String(n); } }
  setBadge(name: string, coins: number) {
    const k = players().find((x) => x.name === name)!;
    this.badge.style.display = 'flex';
    this.badge.innerHTML = `<span class="ring" style="--k:${this.lv.k}"><span class="dot" style="background:${k.color}">${name[0]}</span><b>${this.lv.n}</b></span><span>🪙 ${coins}</span>`;
  }

  // ---------- duel ----------
  /** Called when the child presses Quit (or Esc, or the pad's Start) during a game. */
  onQuit: (() => void) | null = null;
  startDuel(name: string, icon = '😆') {
    this.duel.classList.add('on'); this.top.innerHTML = `<span>${name}</span><div id="mw-meter"><i></i></div><span>${icon}</span><button class="mw-b quit">✕ Quit <small>(Esc)</small></button>`; this.card.style.display = 'none';
    this.top.querySelector('.quit')!.addEventListener('click', () => this.onQuit?.());
  }
  endDuel() { this.duel.classList.remove('on'); this.top.innerHTML = ''; this.onQuit = null; this.splatEl.classList.remove('on'); this.onKey = null; this.onHelp = null; this.onRepeat = null; this.begin = null; stopVoice(); }
  meter(v: number) { const i = this.top.querySelector<HTMLElement>('#mw-meter i'); if (i) i.style.width = `${Math.round(Math.min(1, v) * 100)}%`; }
  /** when the last card went away: the key that closed it does nothing else */ closedAt = -1e9;
  hideCard() { this.closedAt = performance.now(); this.card.style.display = 'none'; this.onKey = null; this.onHelp = null; this.onRepeat = null; }

  /** a card the child may leave: another one takes its place */ private instead: (() => void) | null = null;
  private showCard(html: string) {
    const f = this.instead; this.instead = null; f?.();
    this.card.style.display = 'block'; this.card.classList.remove('shake'); this.card.innerHTML = html;
    this.focusI = 0;
  }

  /** A story card (mission news, finds, choices). Returns the button picked. Reading kids hear it. `leave`: this key, Esc or ○ closes it without a pick (-1). */
  story(pic: string, html: string, buttons: { text: string; face?: string; color?: string; /** the best ones here, in green */ good?: boolean }[], speak = '', leave = ''): Promise<number> {
    this.duel.classList.add('on'); this.top.innerHTML = '';
    this.showCard(`<div class="mw-story">${pic ? `<div class="pic">${pic}</div>` : ''}${html}<div class="row2${buttons.length >= 4 ? ' four' : ''}${buttons.length > 9 ? ' many' : ''}${buttons.length > 1 && buttons.some((b) => b.text.length > 26 && !b.text.includes('<')) ? ' lines' : ''}">${buttons.map((b, i) => `<button class="mw-b${buttons.length === 1 || b.good ? ' go' : ''}" data-i="${i}">${b.face ? `<span class="face" style="background:${b.color ?? '#ffd23f'}">${b.face}</span>` : ''}${b.text}</button>`).join('')}</div></div>`);
    this.card.classList.add('wide');
    if (speak) say(speak);
    this.onRepeat = () => { if (speak) say(speak); };
    this.setFocus(0);
    return new Promise((res) => {
      const done = (i: number) => { this.instead = null; this.card.classList.remove('wide'); this.hideCard(); this.duel.classList.remove('on'); res(i); }; if (leave) this.instead = () => res(-1);
      this.card.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => done(Number(b.dataset.i))));
      this.onKey = (e) => { if (leave && !e.repeat && (e.code === 'Escape' || e.code === leave)) { e.stopImmediatePropagation?.(); done(-1); return; } if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.buttons()[this.focusI]?.click(); const d = /^Digit([1-4])$/.exec(e.code); if (d) this.buttons()[Number(d[1]) - 1]?.click(); };
    });
  }

  /** The backpack: a few pockets, each with big pictures. The best things for this place are green. `leave`: this key, Esc or ○ closes it. L1 and R1 turn to the next pocket. */
  bag<T extends { text: string; good?: boolean }>(tabs: { icon: string; name: string; items: T[] }[], speak: string, leave: string, pad: boolean): Promise<T | null> {
    const sh = this.shop; let tab = 0; sh.classList.add('on', 'bag'); say(speak);
    return new Promise((res) => {
      const done = (it: T | null) => { sh.classList.remove('on', 'bag'); this.onKey = this.onTab = null; res(it); };
      const draw = (onTab = false) => {
        const side = (s: string) => (pad && tabs.length > 1 ? `<b class="lr">${s}</b>` : '');
        sh.innerHTML = `<div class="box"><div class="head"><span>🎒</span><button class="mw-b no x">Close</button></div>${tabs.length > 1 ? `<div class="tabs">${side('L1')}${tabs.map((t, i) => `<button class="mw-b tab${i === tab ? ' on' : ''}" data-t="${i}"><i>${t.icon}</i>${t.name}</button>`).join('')}${side('R1')}</div>` : ''}
          <div class="grid">${tabs[tab].items.map((b, i) => { const k = b.text.indexOf(' '); return `<button class="mw-b it${b.good ? ' on' : ''}" data-i="${i}"><span class="ic">${b.text.slice(0, k)}</span><span class="nm">${b.text.slice(k + 1)}</span></button>`; }).join('')}</div></div>`;
        sh.querySelector<HTMLElement>('.x')!.onclick = () => done(null);
        sh.querySelectorAll<HTMLButtonElement>('.tab').forEach((b) => { b.onclick = () => { tab = Number(b.dataset.t); draw(true); }; });
        sh.querySelectorAll<HTMLButtonElement>('.it').forEach((b) => { b.onclick = () => done(tabs[tab].items[Number(b.dataset.i)]); });
        this.focusOn(onTab ? sh.querySelector<HTMLButtonElement>('.tab.on') : sh.querySelector<HTMLButtonElement>('.it'));
      };
      draw(); this.onTab = (d) => { tab = (tab + d + tabs.length) % tabs.length; draw(); };
      this.onKey = (e) => { if (e.repeat) return; if (e.code === 'Escape' || e.code === leave) { e.stopImmediatePropagation?.(); done(null); } else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.buttons()[this.focusI]?.click(); };
    });
  }
  /** L1 (-1) or R1 (1) was pressed */ private onTab: ((d: number) => void) | null = null; private tabHeld = 0;

  /** A card with its own content: buttons with data-i, maybe a box to type in (Enter presses the green button, 0), and
   *  buttons with the class "hold" that only work when held down for 3 seconds. -1 = closed with Esc or ○. */
  form(html: string, focus = 0): Promise<{ i: number; text: string }> {
    this.duel.classList.add('on'); this.top.innerHTML = ''; this.showCard(`<div class="mw-story mw-form">${html}</div>`); this.card.classList.add('wide');
    const box = this.card.querySelector<HTMLInputElement>('input'); this.held = { mouse: null, key: false, t: 0 };
    return new Promise((res) => {
      const done = (i: number) => { const text = box?.value ?? ''; this.held = null; this.card.classList.remove('wide'); this.hideCard(); this.duel.classList.remove('on'); res({ i, text }); }; this.heldDone = (b) => done(Number(b.dataset.i));
      this.card.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
        if (!b.classList.contains('hold')) { b.addEventListener('click', () => done(Number(b.dataset.i))); return; }
        b.addEventListener('pointerdown', () => { this.focusOn(b); this.held!.mouse = b; }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, () => { if (this.held) this.held.mouse = null; });
      });
      // what is typed stays in the box: the game must not walk or change the music with it
      if (box) { for (const e of ['keydown', 'keyup', 'keypress']) box.addEventListener(e, (ev) => { ev.stopPropagation(); if (e !== 'keydown') return; const k = (ev as KeyboardEvent).code; if (k === 'Enter' || k === 'NumpadEnter') { ev.preventDefault(); done(0); } else if (k === 'Escape') done(-1); }); box.focus(); }
      this.setFocus(focus);
      this.onKey = (e) => {
        if (e.code === 'Escape') { done(-1); return; } if (e.code !== 'Enter' && e.code !== 'KeyE' && e.code !== 'Space') return; e.preventDefault();
        const b = this.buttons()[this.focusI]; if (b?.classList.contains('hold')) { if (!e.repeat) this.held!.key = true; } else if (!e.repeat) b?.click();
      };
    });
  }
  /** a button being held down: by the mouse, a key or the pad, and for how long */
  private held: { mouse: HTMLButtonElement | null; key: boolean; t: number } | null = null; private heldDone: (b: HTMLButtonElement) => void = () => {}; private padHeld = false;
  private holding(dt: number) {
    const h = this.held; if (!h) return; const f = this.buttons()[this.focusI], b = h.mouse ?? ((h.key || this.padHeld) && f?.classList.contains('hold') ? f : null); this.padHeld = false; h.t = b ? h.t + dt : 0;
    this.card.querySelectorAll<HTMLButtonElement>('.hold').forEach((q) => q.style.setProperty('--h', `${q === b ? Math.min(100, (h.t / 3) * 100) : 0}%`)); if (b && h.t >= 3) this.heldDone(b);
  }

  /** "X wants a pie duel!" Yes / No. */
  invite(name: string, icon = '🥧', text = 'wants a pie duel!'): Promise<boolean> {
    this.duel.classList.add('on'); this.top.innerHTML = '';
    this.showCard(`<div class="pic">${icon}</div><p style="font-size:34px;font-weight:700">${name} ${text}</p><div class="row2"><button class="mw-b go" data-v="1">Yes!</button><button class="mw-b no" data-v="0">No thanks</button></div>`);
    this.setFocus(0);
    return new Promise((res) => {
      const done = (v: boolean) => { this.hideCard(); if (!v) this.duel.classList.remove('on'); res(v); };
      this.card.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => done(b.dataset.v === '1')));
      this.onKey = (e) => { if (e.code === 'Enter' || e.code === 'KeyE') this.buttons()[this.focusI]?.click(); if (e.code === 'Escape' || e.code === 'KeyN') done(false); if (e.code === 'KeyY') done(true); };
    });
  }

  /** A worked example for something new: about 20 seconds, then "Got it!". */
  example(a: Asked, reading: boolean): Promise<void> {
    this.showCard(`<div class="tag">New!</div>${a.q.teach?.html ?? a.q.lesson ?? a.q.example}<div class="row2"><button class="mw-b go">Got it!</button>${reading ? '<button class="mw-b say">🔊</button>' : ''}</div>`);
    const speak = () => reading && say(a.q.teach?.say ?? plain(a.q.lesson ?? a.q.example));
    speak();
    this.onRepeat = speak;
    this.setFocus(0);
    return new Promise((res) => {
      const go = this.card.querySelector<HTMLButtonElement>('.go')!;
      go.addEventListener('click', () => { this.onKey = null; res(); });
      this.card.querySelector('.say')?.addEventListener('click', speak);
      this.onKey = (e) => { if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') go.click(); };
    });
  }

  /** Ask one question and wait for the child's answer. */
  ask(a: Asked, reading: boolean, note = '', balloons = false): Promise<Answer> {
    const q = a.q, t0 = performance.now(); this.began = 0; this.begin = () => { const t = performance.now(); if (!this.began && t - t0 > 350) this.began = t; };
    let help = a.guided ? 1 : 0, helped = false;
    const helpHtml = () => (help >= 2 ? q.example : help >= 1 ? q.hint : '');
    const sayBtn = reading && q.say ? `<button class="mw-b say">🔊</button>` : '';
    let head = q.passage ? `<div class="passage">${q.passage}</div>` : '';
    if (q.picture) head += `<div class="pic">${q.picture}</div>`;
    const long = q.prompt.replace(/<[^>]+>/g, '').length;
    if (q.prompt) head += `<div class="q${long > 64 ? ' story' : long > 22 ? ' mid' : long > 9 ? ' small' : ''}">${q.prompt}${!q.picture ? sayBtn : ''}</div>`;
    if (q.picture && sayBtn) head = head.replace(/(<div class="pic">(?:<svg.*?<\/svg>|[^<]*))/, `$1${sayBtn}`);
    if (!q.prompt && !q.picture && sayBtn) head += sayBtn;
    if (q.art) head += q.art;
    let body = '';
    const grid = q.kind === 'number' && q.steps && a.scaffold;
    if (grid) body = `<div class="grid">${q.steps!.map((st, i) => `<div class="gs${i ? '' : ' cur'}"><span>${st.label}</span><b>&nbsp;</b></div>`).join('')}</div>`;
    if (q.kind === 'number') body += `<div class="shown">&nbsp;</div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="mw-b k" data-n="${n}">${n}</button>`).join('')}<button class="mw-b k" data-n="del">⌫</button><button class="mw-b k" data-n="0">0</button><button class="mw-b k go" data-n="ok">✓</button></div>`;
    const most = Math.max(0, ...(q.choices ?? []).map((c) => (c.pic ? 0 : c.label.length))), size = most > 13 || (most > 7 && q.choices!.length > 3) ? (balloons ? ' long' : ' col') : most > 4 ? (balloons ? ' long' : ' mid') : '';
    if (q.kind === 'choice') body = `<div class="ch${balloons ? ' bal' : q.choices!.length > 3 ? ' four' : ''}${size}">${q.choices!.map((c, i) => `<button class="mw-b${c.pic ? ' picb' : ''}${c.pic && !(c as any).hideLabel ? ' lab' : ''}${c.pic && [...c.pic].filter((ch) => /\p{Extended_Pictographic}/u.test(ch)).length > 1 ? ' two' : ''}" data-i="${i}"${balloons ? ` style="--bc:${BALLOON_CSS[i % 3]}"` : ''}>${c.pic && (c as any).hideLabel ? c.pic : c.pic ? `${c.pic}<small>${c.label}</small>` : c.label}</button>`).join('')}</div>`;
    const units = q.units ?? q.answer.split('');
    if (q.kind === 'tiles' && q.words) body = `<div class="line"></div><div class="tiles words">${q.tiles!.map((t, i) => `<button class="mw-b" data-i="${i}">${t}</button>`).join('')}<button class="mw-b no" data-i="del">⌫</button></div>`;
    else if (q.kind === 'tiles') body = `<div class="slots">${units.map(() => '<span></span>').join('')}</div><div class="tiles">${q.tiles!.map((t, i) => `<button class="mw-b" data-i="${i}">${t}</button>`).join('')}<button class="mw-b no" data-i="del">⌫</button></div>`;
    if (q.kind === 'sort') body = `<div class="thing"></div><div class="bins">${q.bins!.map((b, i) => `<button class="mw-b" data-i="${i}">${b}</button>`).join('')}</div>`;
    const right = q.kind === 'match' ? shuffle(q.pairs!.map((_, i) => i)) : [];
    if (q.kind === 'match') body = `<div class="pairs">${q.pairs!.map((p, i) => `<button class="mw-b l" data-i="${i}">${p[0]}</button><button class="mw-b r" data-i="${right[i]}">${q.pairs![right[i]][1]}</button>`).join('')}</div>`;
    this.showCard(`${note ? `<p class="note" style="color:#ff5d73;font-weight:700">${note}</p>` : ''}${head}${body}<div class="help${help ? ' on' : ''}">${helpHtml()}</div><div class="foot"><span class="note">${a.guided ? 'Let’s do it together' : ''}</span><button class="mw-b no hb">💡 Help <small>(H)</small></button></div>`);
    const speak = () => { if (reading && q.say) say(q.say); };
    speak();
    this.onRepeat = speak;
    this.card.querySelector('.say')?.addEventListener('click', speak);
    const helpEl = this.card.querySelector<HTMLDivElement>('.help')!;
    this.onHelp = () => { if (help >= 2) return; help++; helped = true; helpEl.innerHTML = helpHtml(); helpEl.classList.add('on'); if (reading && q.hintSay) say(q.hintSay); };
    this.card.querySelector('.hb')!.addEventListener('click', () => this.onHelp?.());
    // start on the first answer button
    this.setFocus(this.buttons().findIndex((b) => !b.classList.contains('say')));

    return new Promise((res) => {
      const finish = (given: string) => {
        this.onKey = null; this.onHelp = null; this.begin = null; const now = performance.now();
        res({ think: (this.began || now) - t0, right: given.trim().toLowerCase() === q.answer.toLowerCase(), helped: helped && !a.guided, ms: now - t0, given });
      };
      if (q.kind === 'number') {
        let typed = '', si = 0;
        const shown = this.card.querySelector<HTMLDivElement>('.shown')!;
        const rowsEl = [...this.card.querySelectorAll<HTMLDivElement>('.grid .gs')];
        const put = (k: string) => {
          this.begin?.();
          if (k === 'del') typed = typed.slice(0, -1);
          else if (k === 'ok') {
            if (!typed) return;
            if (grid && si < q.steps!.length - 1) {
              // one box of the grid: right turns green; a slip shows the right number in orange and counts as help
              const st = q.steps![si], row = rowsEl[si], ok = typed === st.answer;
              row.classList.remove('cur'); row.classList.add(ok ? 'good' : 'fix'); row.querySelector('b')!.textContent = st.answer;
              if (!ok) helped = true;
              si++; rowsEl[si]?.classList.add('cur'); typed = ''; shown.innerHTML = '&nbsp;';
              return;
            }
            finish(typed); return;
          }
          else if (typed.length < 5) typed += k;
          shown.innerHTML = typed || '&nbsp;';
          if (grid) rowsEl[si].querySelector('b')!.textContent = typed || '\u00a0';
        };
        this.card.querySelectorAll<HTMLButtonElement>('.k').forEach((b) => b.addEventListener('click', () => { put(b.dataset.n!); this.focusOn(b); }));
        this.onKey = (e) => {
          const d = /^(Digit|Numpad)(\d)$/.exec(e.code);
          if (d) put(d[2]); else if (e.code === 'Backspace') put('del'); else if (e.code === 'Enter' || e.code === 'NumpadEnter') put('ok');
        };
      } else if (q.kind === 'choice') {
        const bs = this.card.querySelectorAll<HTMLButtonElement>('.ch .mw-b');
        bs.forEach((b) => b.addEventListener('click', () => { const c = q.choices![Number(b.dataset.i)]; if (reading && c.say) say(c.say); finish(c.label); }));
        this.onKey = (e) => {
          const d = /^Digit(\d)$/.exec(e.code); if (d && bs[Number(d[1]) - 1]) bs[Number(d[1]) - 1].click();
          if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.buttons()[this.focusI]?.click();
          // typing the letter picks it too
          const L = /^Key([A-Z])$/.exec(e.code); if (L && e.code !== 'KeyE' && e.code !== 'KeyH') { const i = q.choices!.findIndex((c) => c.label === L[1].toLowerCase()); if (i >= 0) bs[i].click(); }
        };
      } else if (q.kind === 'sort') {
        // one thing at a time; a slip goes to the right bin anyway, in orange
        const bins = [...this.card.querySelectorAll<HTMLButtonElement>('.bins .mw-b')], th = this.card.querySelector<HTMLDivElement>('.thing')!;
        let at = 0, slips = 0;
        const show = () => { const t = q.things![at]; th.remove(); th.textContent = t.label; bins[0].parentElement!.before(th); if (reading) say(at ? plain(t.label) : `${q.say} ${plain(t.label)}.`); };
        bins.forEach((b, i) => b.addEventListener('click', () => {
          const t = q.things![at]; if (!t) return;
          const ok = i === t.bin; if (!ok) { slips++; b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); }
          bins[t.bin].insertAdjacentHTML('beforeend', `<small${ok ? '' : ' class="fix"'}>${t.label}</small>`);
          this.focusOn(b);
          if (++at < q.things!.length) show(); else { th.style.visibility = 'hidden'; if (slips) helped = true; setTimeout(() => finish(slips <= 1 ? q.answer : ''), 450); }
        }));
        this.onRepeat = () => reading && say(plain(q.things![at]?.label ?? '')); show();
        this.onKey = (e) => { const d = /^Digit(\d)$/.exec(e.code); if (d) bins[Number(d[1]) - 1]?.click(); else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.buttons()[this.focusI]?.click(); };
      } else if (q.kind === 'match') {
        const L = [...this.card.querySelectorAll<HTMLButtonElement>('.pairs .l')], R = [...this.card.querySelectorAll<HTMLButtonElement>('.pairs .r')];
        let sel: HTMLButtonElement | null = null, slips = 0, left = L.length;
        const tap = (b: HTMLButtonElement) => {
          if (reading) say(plain(b.innerHTML));
          this.focusOn(b);
          if (!sel || sel.classList.contains('l') === b.classList.contains('l')) { sel?.classList.remove('sel'); sel = sel === b ? null : b; sel?.classList.add('sel'); if (sel) this.focusOn((b.classList.contains('l') ? R : L).find((x) => !x.disabled)!); return; }
          const a2 = sel; sel = null; a2.classList.remove('sel');
          if (a2.dataset.i === b.dataset.i) {
            a2.disabled = b.disabled = true; a2.classList.remove('f'); b.classList.remove('f'); left--;
            if (!left) { if (slips) helped = true; setTimeout(() => finish(slips <= 1 ? q.answer : ''), 350); } else this.focusOn(L.find((x) => !x.disabled)!);
          } else { slips++; for (const x of [a2, b]) { x.classList.remove('bad'); void x.offsetWidth; x.classList.add('bad'); } }
        };
        [...L, ...R].forEach((b) => b.addEventListener('click', () => tap(b)));
        this.onKey = (e) => { const d = /^Digit(\d)$/.exec(e.code), k = d ? Number(d[1]) - 1 : -1; if (d) { const b = (sel ? (sel.classList.contains('l') ? R : L) : L)[k]; if (b && !b.disabled) tap(b); } else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.buttons()[this.focusI]?.click(); };
      } else {
        const built: number[] = [], line = this.card.querySelector<HTMLDivElement>('.line');
        const slots = [...this.card.querySelectorAll<HTMLSpanElement>('.slots span')];
        const tiles = [...this.card.querySelectorAll<HTMLButtonElement>('.tiles .mw-b')];
        const redraw = () => { if (line) line.innerHTML = built.map((b) => `<i>${q.tiles![b]}</i>`).join('') + '<i class="gap"></i>'.repeat(units.length - built.length); slots.forEach((s, i) => (s.textContent = built[i] != null ? q.tiles![built[i]] : '')); tiles.forEach((t, i) => t.classList.toggle('used', built.includes(i))); };
        const tap = (i: string) => {
          if (i === 'del') built.pop();
          else { const n = Number(i); if (built.includes(n)) return; built.push(n); if (reading && line) say(plain(q.tiles![n])); }
          redraw();
          if (built.length === units.length) setTimeout(() => finish(built.map((b) => q.tiles![b]).join(line ? ' ' : '')), line ? 500 : 250);
        };
        redraw();
        tiles.forEach((b) => b.addEventListener('click', () => { tap(b.dataset.i!); this.focusOn(b); }));
        this.onKey = (e) => {
          if (e.code === 'Backspace') tap('del');
          else if (e.code === 'Enter' || e.code === 'Space') this.buttons()[this.focusI]?.click();
          else if (line && e.code === 'KeyE') this.buttons()[this.focusI]?.click();
          else if (line) { const d = /^Digit(\d)$/.exec(e.code); if (d) tiles[Number(d[1]) - 1]?.click(); }
          else { const L = /^Key([A-Z])$/.exec(e.code); if (L && e.code !== 'KeyH') { const i = q.tiles!.findIndex((t, k) => t[0] === L[1].toLowerCase() && !built.includes(k)); if (i >= 0) tap(String(i)); } }
        };
      }
    });
  }

  /** A right answer: a quick tick on the card. */
  right(text = 'Yes!') { this.showCard(`<div class="ok">✔ ${text}</div>`); }

  /** Pie in the face: show the right answer with its picture, then OK. */
  splat(a: Asked, given: string, reading: boolean, how: SplatKind = 'pie', who = ''): Promise<void> {
    sfx(how === 'water' || how === 'sneeze' ? 'splash3' : how === 'zap' ? 'zap' : how === 'fire' ? 'chute' : how === 'mud' ? 'mud' : how === 'race' ? 'swish' : 'splat');
    const water = how === 'water' || how === 'sneeze';
    const bl = this.splatEl; bl.innerHTML = ''; bl.classList.toggle('water', water); bl.classList.toggle('goo', how === 'goo'); bl.classList.toggle('zap', how === 'zap'); bl.classList.toggle('mud', how === 'mud'); bl.classList.toggle('fire', how === 'fire');
    // lumpy cream blobs with drips and crumbs of crust
    const r = () => 35 + Math.random() * 30;
    for (let i = 0; i < 7; i++) {
      const s = 120 + Math.random() * 220, x = 8 + Math.random() * 60, y = Math.random() * 80;
      bl.innerHTML += `<i style="width:${s}px;height:${s * (0.75 + Math.random() * 0.4)}px;left:calc(${x}% - ${s / 2}px);top:calc(${y}% - ${s / 2}px);border-radius:${r()}% ${r()}% ${r()}% ${r()}% / ${r()}% ${r()}% ${r()}% ${r()}%"></i>`;
      bl.innerHTML += `<i style="width:${s * 0.16}px;height:${s * 0.5}px;left:calc(${x}% - ${s * 0.1}px);top:calc(${y}% + ${s * 0.2}px);border-radius:40% 40% 50% 50% / 20% 20% 80% 80%"></i>`;
      bl.innerHTML += `<b style="position:absolute;width:${10 + Math.random() * 16}px;height:${8 + Math.random() * 10}px;left:calc(${x + (Math.random() - 0.5) * 14}%);top:calc(${y + (Math.random() - 0.5) * 14}%);background:#d99a4e;border-radius:40%"></b>`;
    }
    if (how !== 'race') bl.classList.add('on');
    setTimeout(() => bl.classList.remove('on'), 900);
    const q = a.q;
    const ans = q.kind === 'choice' && q.choices?.find((c) => c.label === q.answer)?.pic && (q.choices.find((c) => c.label === q.answer) as any).hideLabel
      ? q.choices.find((c) => c.label === q.answer)!.pic : q.kind === 'sort' ? q.bins!.map((b, i) => `<div><b>${b}</b>: ${q.things!.filter((t) => t.bin === i).map((t) => t.label).join(', ')}</div>`).join('') : q.kind === 'match' ? q.pairs!.map((p) => `<div>${p[0]} = <b>${p[1]}</b></div>`).join('') : q.shown ?? q.answer;
    const list = q.kind === 'sort' || q.kind === 'match' || (q.words && q.shown!.length > 22) ? ' list' : ans!.length > 14 && !ans!.includes('<') ? ' list' : '';
    this.showCard(`<p style="font-size:30px;font-weight:700">${SPLAT_TITLE[how].replace('#', who)}</p>${q.prompt ? `<div class="q small${q.prompt.length > 64 ? ' story' : q.prompt.length > 22 ? ' mid' : ''}">${q.prompt}</div>` : q.picture ? `<div class="pic" style="font-size:70px">${q.picture}</div>` : ''}<p>${q.kind === 'sort' || q.kind === 'match' || q.words ? 'Here is how it goes:' : given.length > 13 || q.answer.length > 13 ? 'The answer is' : `${given ? `Not ${given}. ` : ''}It's`}</p><div class="ans${list}">${ans}</div>${q.why?.(given) ? `<p class="why">💬 ${q.why(given)}</p>` : ''}<div class="help on">${q.lesson ? q.hint : q.example}</div><div class="row2"><button class="mw-b go">OK</button></div>`);
    this.card.classList.add('shake');
    const w = q.whySay?.(given) ?? q.why?.(given) ?? '';
    if (reading) say(`${q.kind === 'sort' || q.kind === 'match' ? 'Let us look together.' : `It's ${q.answer}.`} ${w.replace(/<[^>]+>/g, '')}`);
    this.setFocus(0);
    return new Promise((res) => {
      const go = this.card.querySelector<HTMLButtonElement>('.go')!;
      go.addEventListener('click', () => { this.onKey = null; res(); });
      this.onKey = (e) => { if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') go.click(); };
    });
  }

  win(name: string, coins: number, text = "can't stop giggling!", icon = '😂'): Promise<void> {
    sfx('win');
    this.showCard(`<div class="pic">${icon}</div><p style="font-size:34px;font-weight:700">${name} ${text}</p><p style="font-size:30px">You win 🪙 ${coins}</p><div class="row2"><button class="mw-b go">Yay!</button></div>`);
    this.setFocus(0);
    return new Promise((res) => {
      const go = this.card.querySelector<HTMLButtonElement>('.go')!;
      go.addEventListener('click', () => { this.onKey = null; res(); });
      this.onKey = (e) => { if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') go.click(); };
    });
  }

  /** how far down the words in the middle reach, 0 when there are none: prompts stay below them */
  toastEnd = 0;
  toast(text: string, secs = 1.8) { this.toastEl.textContent = text; this.toastEl.classList.toggle('long', text.length > Math.min(38, innerWidth * 0.027)); this.toastEl.style.opacity = text ? '1' : '0'; this.toastT = secs; this.toastEnd = this.toastEl.offsetTop + this.toastEl.offsetHeight; }
  update(dt: number) { this.holding(dt); if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) { this.toastEl.style.opacity = '0'; this.toastEnd = 0; } } }

  // ---------- the dressing room: closet and shops ----------
  /** Change the look: the child stands on a stage on the left (dressing.ts), everything it can wear is on
   *  the right. The first press tries something on; what is not yours yet asks for its coins on the second. */
  openShop(L: Learner, name: string, room: DressingRoom, onChange: () => void, mode: 'shop' | 'closet' = 'shop', /** only the things of this one shop, or with a + in front: those too */ only?: string, /** the very first time: the focus is on Done, so one press goes on */ first = false): Promise<void> {
    const plus = only?.startsWith('+') ? only.slice(1) : null, sh = this.shop, p = L.p, w = p.wear as Wear; if (plus) only = undefined; sh.classList.add('on', 'look');
    const tabs: Slot[] = ['suit', 'style', 'hair', 'face', 'eyes', 'skin', 'hat', 'glasses', 'shirt', 'print', 'legs', 'pants', 'shoes', 'back', 'pack']; if (only) tabs.splice(0, tabs.length, ...tabs.filter((t) => CATALOG.some((i) => i.slot === t && i.shop === only))); if (mode === 'shop' && only !== 'hero') tabs.push('food'); if (mode === 'closet') tabs.unshift('body'); // girl or boy and the five heights, on one page
    let tab: Slot = only ? tabs[0] : mode === 'shop' ? 'suit' : 'style', trying: ShopItem | null = null, msg = '';
    const has = (id: string) => isFree(id) || p.owned.includes(id), css = (c: number) => '#' + c.toString(16).padStart(6, '0'), need = (it: ShopItem) => `You need ${it.price - p.coins} more coins. Win games with monsters, or work a shift at a shop!`;
    /** what the child looks like with this on: a costume hides clothes, so those take it off; hats come off to show the hair */
    const withIt = (it: ShopItem | null, slot: Slot): Wear => { const o: Wear = slot === 'body' && it ? asBody(w, it.id) : { ...w }; if (slot !== 'suit' && !['eyes', 'skin', 'glasses', 'body', 'tall'].includes(slot)) delete o.suit; if (slot === 'style' || slot === 'hair') delete o.hat; if (it) o[slot] = it.id; return o; };
    const mirror = (pop = false) => { const o = trying ? withIt(trying, trying.slot) : { ...w }; if (tab === 'style' || tab === 'hair') { delete o.hat; delete o.suit; } room.show(o, pop); };
    room.open({ ...w }); room.part(tab);
    return new Promise((res) => {
      const close = () => { sh.classList.remove('on', 'look'); sh.onpointerdown = sh.onpointermove = sh.onpointerup = null; this.onKey = null; room.close(); onChange(); res(); };
      const $ = <T extends HTMLElement>(q: string) => sh.querySelector<T>(q)!;
      const list = () => CATALOG.filter((i) => (i.slot === tab || tab === 'body' && i.slot === 'tall') && (only && tab !== 'food' ? i.shop === only : !i.shop || i.shop === plus || has(i.id))).sort((a, b) => a.price - b.price);
      /** colours, prices and marks of the buttons, without building them again */
      const paint = () => {
        $('.coins').textContent = `🪙 ${p.coins}`; $('.msg').textContent = msg;
        for (const b of sh.querySelectorAll<HTMLButtonElement>('.it')) {
          const it = item(b.dataset.id)!, food = it.slot === 'food', own = has(it.id), on = (w[it.slot] ?? (it.slot === 'body' ? 'body-boy' : it.slot === 'tall' ? 'tall-3' : '')) === it.id, t = trying === it;
          b.classList.toggle('on', on); b.classList.toggle('try', t); b.classList.toggle('poor', (food || !own) && p.coins < it.price);
          b.querySelector('.pr')!.textContent = food ? `🪙 ${it.price}${p.pet ? ` · have ${p.pet.food}` : ''}` : on ? '✔' : own ? '' : t && p.coins >= it.price ? `Buy 🪙 ${it.price}` : `🪙 ${it.price}`;
        }
        const buy = $<HTMLButtonElement>('.buy'); buy.style.display = trying && p.coins >= trying.price ? '' : 'none'; if (trying) buy.textContent = `Buy for 🪙 ${trying.price}`;
      };
      const press = (it: ShopItem) => {
        msg = '';
        if (it.slot === 'food') msg = !p.pet ? 'Choose a pet first!' : !L.buyFood(it.price) ? need(it) : `Yum! Your pet has ${p.pet.food} snacks. Press P to feed it.`;
        else if (!has(it.id)) {
          if (trying !== it) { trying = it; msg = p.coins >= it.price ? `${it.name}: do you like it?` : `${it.name}: ${need(it)}`; mirror(true); paint(); return; }
          if (!L.buy(it.id, it.price)) { msg = need(it); paint(); return; }
          msg = `The ${it.name} is yours!`; trying = null; wear(it, true); mirror(); room.show({ ...w }, true);
        } else { trying = null; wear(it, false); mirror(true); }
        paint();
      };
      const wear = (it: ShopItem, keep: boolean) => { if (!keep && w[it.slot] === it.id && EMPTY_SLOTS.includes(it.slot)) delete w[it.slot]; else { const o = withIt(it, it.slot); if (!o.suit && it.slot !== 'suit') delete w.suit; if (it.slot === 'body') Object.assign(w, o); else w[it.slot] = it.id; } L.save(); };
      /** a new look out of everything the child has */
      const surprise = () => { trying = null; msg = ''; for (const s of tabs) { if (s === 'skin' || s === 'food' || s === 'body') continue; const own = CATALOG.filter((i) => i.slot === s && has(i.id)), odds = s === 'suit' ? 0.2 : EMPTY_SLOTS.includes(s) ? 0.5 : 1; if (own.length && Math.random() < odds) w[s] = own[(Math.random() * own.length) | 0].id; else if (EMPTY_SLOTS.includes(s)) delete w[s]; } L.save(); room.show({ ...w }, true); paint(); };
      const build = () => {
        const col = COLOR_SLOTS.includes(tab), items = list();
        sh.innerHTML = `<div class="mir"></div><div class="box"><div class="head"><span>${mode === 'shop' ? '🛍️' : '👕'} ${name}</span><span class="coins"></span><button class="mw-b rnd">🎲 Surprise!</button></div>
          <div class="tabs"${tabs.length < 8 ? ` style="grid-template-columns:repeat(${Math.max(4, tabs.length)},minmax(0,1fr))"` : ''}>${tabs.map((t) => `<button class="mw-b tab${t === tab ? ' on' : ''}" data-tab="${t}"><i>${SLOT_ICON[t]}</i>${SLOT_NAME[t]}</button>`).join('')}</div>
          <div class="grid${col ? ' cols' : ''}">${items.map((it) => `<button class="mw-b it" data-id="${it.id}">${col ? `<span class="sw" style="background:${css(it.color!)}"></span>` : tab === 'food' ? `<span class="ic">${it.icon}</span>` : '<canvas width="150" height="150"></canvas>'}<span class="nm">${it.name}</span><span class="pr"></span></button>`).join('')}</div>
          <div class="low"><span class="msg"></span><button class="mw-b buy"></button><button class="mw-b go x">✔ Done!</button></div></div>`;
        $('.x').onclick = close; $('.rnd').onclick = surprise; $('.buy').onclick = () => { if (trying) press(trying); };
        sh.querySelectorAll<HTMLButtonElement>('.tab').forEach((b) => { b.onclick = () => { tab = b.dataset.tab as Slot; trying = null; msg = ''; room.part(tab); mirror(); build(); this.focusOn($(`[data-tab="${tab}"]`)); }; });
        sh.querySelectorAll<HTMLButtonElement>('.it').forEach((b) => { const it = item(b.dataset.id)!; b.onclick = () => { this.focusOn(b); press(it); }; const c = b.querySelector('canvas'); if (c) room.picture(c, withIt(it, it.slot), it.slot); });
        paint(); this.focusOn(first ? $('.x') : sh.querySelector<HTMLButtonElement>('.it.on') ?? $('.it')); first = false;
      };
      // drag the child round with the mouse
      let from: number | null = null; sh.onpointerdown = (e) => { if ((e.target as HTMLElement).classList.contains('mir')) { from = e.clientX; (e.target as HTMLElement).setPointerCapture(e.pointerId); } }; sh.onpointermove = (e) => { if (from != null) { room.turn((e.clientX - from) * 0.012); from = e.clientX; } }; sh.onpointerup = () => { from = null; };
      build();
      this.onKey = (e) => { if (e.code === 'Escape') close(); else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.buttons()[this.focusI]?.click(); };
    });
  }

  /** The car shop: the car turns round on the left, everything it can have is on the right. A press puts it on at once;
   *  what is not the child's yet asks for its coins on the second press. Gives the new look back. */
  openCarShop(L: Learner, look: CarLook, show: (look: CarLook, pop: boolean) => void, turn: (d: number) => void): Promise<CarLook> {
    const sh = this.shop, p = L.p; let mine: CarLook = { ...look }, tab: LookSlot = 'paint', trying: string | null = null, msg = ''; sh.classList.add('on', 'look');
    const of = (s: LookSlot) => (mine[s] ?? '') as string, has = (s: LookSlot, id: string) => !itemOf(s, id)?.price || p.owned.includes(keyOf(s, id)), withIt = (s: LookSlot, id: string): CarLook => { const o = { ...mine, [s]: id || undefined }; return o; };
    return new Promise((res) => {
      const $ = <T extends HTMLElement>(q: string) => sh.querySelector<T>(q)!, slot = () => LOOKS.find((s) => s.slot === tab)!;
      const close = () => { sh.classList.remove('on', 'look'); sh.onpointerdown = sh.onpointermove = sh.onpointerup = null; this.onKey = null; res(mine); };
      const paint = () => {
        $('.coins').textContent = `🪙 ${p.coins}`; $('.msg').textContent = msg;
        for (const b of sh.querySelectorAll<HTMLButtonElement>('.it')) { const id = b.dataset.id!, it = itemOf(tab, id)!, own = has(tab, id), on = of(tab) === id && trying == null, t = trying === id; b.classList.toggle('on', on); b.classList.toggle('try', t); b.classList.toggle('poor', !own && p.coins < it.price); b.querySelector('.pr')!.textContent = on ? '✔' : own ? '' : t && p.coins >= it.price ? `Buy 🪙 ${it.price}` : `🪙 ${it.price}`; }
        const it = trying != null ? itemOf(tab, trying)! : null, buy = $<HTMLButtonElement>('.buy'); buy.style.display = it && p.coins >= it.price ? '' : 'none'; if (it) buy.textContent = `Buy for 🪙 ${it.price}`;
      };
      const press = (id: string) => {
        const it = itemOf(tab, id)!; msg = ''; if (!has(tab, id)) {
          if (trying !== id) { trying = id; msg = p.coins >= it.price ? `${it.name}: do you like it?` : `${it.name}: you need ${it.price - p.coins} more coins.`; show(withIt(tab, id), true); paint(); return; }
          if (!L.buy(keyOf(tab, id), it.price)) { msg = `You need ${it.price - p.coins} more coins.`; paint(); return; } msg = `${it.name}: it is yours! You can put it on every car.`; }
        trying = null; mine = withIt(tab, id); show(mine, true); paint();
      };
      const surprise = () => { msg = ''; trying = null; for (const s of LOOKS) { const own = s.items.filter((i) => has(s.slot, i.id)); if (own.length > 1 && Math.random() < 0.8) mine = { ...mine, [s.slot]: own[Math.floor(Math.random() * own.length)].id || undefined }; } show(mine, true); paint(); };
      const build = () => {
        const s = slot(); sh.innerHTML = `<div class="mir"></div><div class="box"><div class="head"><span>🔧 Monster Motors</span><span class="coins"></span><button class="mw-b rnd">🎲 Surprise!</button><button class="mw-b go x">Done</button></div>
          <div class="tabs">${LOOKS.map((t) => `<button class="mw-b tab${t.slot === tab ? ' on' : ''}" data-tab="${t.slot}"><i>${t.icon}</i>${t.name}</button>`).join('')}</div>
          <div class="grid">${s.items.map((it) => `<button class="mw-b it" data-id="${it.id}">${it.c != null ? `<span class="sw" style="background:#${it.c.toString(16).padStart(6, '0')}"></span>` : `<span class="ic">${it.icon}</span>`}<span class="nm">${it.name}</span><span class="pr"></span></button>`).join('')}</div>
          <div class="low"><span class="msg"></span><button class="mw-b go buy"></button></div></div>`;
        $('.x').onclick = close; $('.rnd').onclick = surprise; $('.buy').onclick = () => { if (trying != null) press(trying); };
        sh.querySelectorAll<HTMLButtonElement>('.tab').forEach((b) => { b.onclick = () => { tab = b.dataset.tab as LookSlot; if (trying != null) { trying = null; show(mine, false); } msg = ''; build(); this.focusOn($(`[data-tab="${tab}"]`)); }; });
        sh.querySelectorAll<HTMLButtonElement>('.it').forEach((b) => { b.onclick = () => { this.focusOn(b); press(b.dataset.id!); }; }); paint(); this.focusOn(sh.querySelector<HTMLButtonElement>('.it.on') ?? $('.it'));
      };
      let from: number | null = null; sh.onpointerdown = (e) => { if ((e.target as HTMLElement).classList.contains('mir')) { from = e.clientX; (e.target as HTMLElement).setPointerCapture(e.pointerId); } }; sh.onpointermove = (e) => { if (from != null) { turn((e.clientX - from) * 0.012); from = e.clientX; } }; sh.onpointerup = () => { from = null; };
      build(); this.onKey = (e) => { if (e.code === 'Escape') { if (trying != null) show(mine, false); close(); } else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.buttons()[this.focusI]?.click(); };
    });
  }

  /** A simple screen of picture buttons (the DJ's songs, the party stall). `pick` says what happened; the screen stays open. */
  pickGrid(title: string, coins: () => number | null, items: () => { icon: string; name: string; note?: string; on?: boolean; poor?: boolean }[], pick: (i: number) => string | void | false, cols = 6): Promise<void> {
    const sh = this.shop; sh.classList.add('on'); let msg = '';
    return new Promise((res) => {
      const close = () => { sh.classList.remove('on'); this.onKey = null; res(); };
      const draw = (at: number) => {
        const c = coins(), list = items();
        sh.innerHTML = `<div class="box"><div class="head"><span>${title}</span>${c == null ? '<span class="coins"></span>' : `<span class="coins">🪙 ${c}</span>`}<button class="mw-b no x">Done</button></div>${c == null ? '' : `<div class="msg">${msg}</div>`}
          <div class="grid" style="grid-template-columns:repeat(${cols},1fr);margin-top:12px">${list.map((it, i) => `<button class="mw-b it${it.on ? ' on' : ''}${it.poor ? ' poor' : ''}" data-i="${i}"><span class="ic">${it.icon}</span><span class="nm">${it.name}</span>${it.note ? `<span class="pr">${it.note}</span>` : ''}</button>`).join('')}</div></div>`;
        sh.querySelector('.x')!.addEventListener('click', close);
        sh.querySelectorAll<HTMLButtonElement>('.it').forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.i), m = pick(i); if (m === false) return close(); msg = m || ''; draw(i); }));
        const bs = this.buttons(), b = sh.querySelector<HTMLButtonElement>(`[data-i="${at}"]`); this.setFocus(Math.max(0, b ? bs.indexOf(b) : 1));
      };
      draw(Math.max(0, items().findIndex((i) => i.on)));
      this.onKey = (e) => { if (e.code === 'Escape') close(); else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.buttons()[this.focusI]?.click(); };
    });
  }

  // ---------- parent peek (Shift+P) ----------
  /** a grown-up takes a player out of the family's world */ onRemove: (n: Kid) => void = () => {};
  togglePeek() {
    if (this.peek.classList.toggle('on')) this.drawPeek();
  }
  private drawPeek() {
    const name = (id: string) => {
      const [k, r] = id.split(':');
      return ({ x: () => r.replace('x', ' × '), d: () => r.replace('/', ' ÷ '), first: () => `first letter ${r}`, last: () => `missing letter in ${r}`, read: () => `read “${r}”`, spell: () => `spell “${r}”` } as any)[k]?.() ?? topicName(id) ?? id;
    };
    const stepName: Record<string, string[]> = {
      math: ['', 'Times tables to 12 × 12', 'Division facts', 'Multiply big by one digit', 'Two digits × two digits', 'Remainders and long division', 'Fractions', 'Fractions with different bottoms, and times a whole', 'Two-step town stories'],
      reading: ['', 'First letter of a word', 'Missing letter in a short word', 'Read a short word', 'Spell a short word', 'Sounds like sh, ch and th', 'Tricky words', 'Short sentences'],
    };
    let html = `<div class="wrap"><h1>Progress</h1><div class="note">Only for grown-ups. Shift+P or Esc closes. Mastered means right without help on 3 different days.</div>`;
    for (const k of players()) {
      const pr = progressOf(k.name);
      html += `<div class="kid">${NAMES.includes(k.name) ? '' : `<button class="mw-b" data-over="${k.name}" style="float:right;font-size:18px;padding:8px 14px">🗑️ Take out of our world</button>`}<h2 style="margin-top:0">${k.name} </h2>`;
      if (!pr) { html += `<div class="note">Hasn't played yet.</div></div>`; continue; }
      
      const t = pr.days[0];
      html += `<div>🪙 ${pr.p.coins}${pr.p.placed ? '' : ' · placement not finished'}</div>`;
      html += `<h3>${pr.main} (on step ${pr.p.level})</h3><table><tr><th>Step</th><th></th><th>Mastered</th><th>Learning</th><th>Not yet</th></tr>${pr.steps.map((s) => `<tr><td>${s.step}. ${stepName[k.track][s.step]}</td><td><div class="st"><b style="flex:${s.mastered}"></b><s style="flex:${s.learning}"></s><i style="flex:${s.fresh}"></i></div></td><td>${s.mastered}</td><td>${s.learning}</td><td>${s.fresh}</td></tr>`).join('')}</table>`;
      html += `<h3>Other subjects</h3><table><tr><th>Subject</th><th></th><th>Mastered</th><th>Learning</th><th>Not yet</th></tr>${pr.subjects.map((s) => `<tr><td>${s.name} (level ${s.level})</td><td><div class="st"><b style="flex:${s.mastered}"></b><s style="flex:${s.learning}"></s><i style="flex:${s.fresh}"></i></div></td><td>${s.mastered}</td><td>${s.learning}</td><td>${s.fresh}</td></tr>`).join('')}</table>`;
      html += `<h3>Last days</h3><table><tr><th>Day</th><th>Questions</th><th>Right</th><th>Minutes answering</th></tr>${pr.days.map(([d, v]) => `<tr><td>${d}</td><td>${v.q}</td><td>${Math.round((v.right / Math.max(1, v.q)) * 100)}%</td><td>${Math.round(v.secs / 60)}</td></tr>`).join('') || '<tr><td colspan=4>none yet</td></tr>'}</table>`;
      if (pr.struggling.length) html += `<h3>Tricky right now</h3><div>${pr.struggling.map((s) => `${name(s.id)} (${s.right} right, ${s.wrong} missed)`).join(' · ')}</div>`;
      void t;
      html += `</div>`;
    }
    this.peek.innerHTML = html + '</div>';
    this.peek.querySelectorAll<HTMLButtonElement>('[data-over]').forEach((b) => b.addEventListener('click', () => { this.togglePeek(); if (!this.open) this.onRemove(b.dataset.over as Kid); }));
  }
}
