// Nobody dies by accident any more. Somebody warns you, you get a choice, and then you do it anyway.
import * as W from './world.js'; import * as N from './night.js'; import {DEATHS, die} from './acts.js'; import {card, chat, fresh1, ME, nm} from './party.js'; import {scene, rnd, run, slam} from './ui.js'; import {fx} from './audio.js'; import {game} from './main.js'; import {book} from './store2.js'; import {wives} from './wives.js'; import {tom} from './tom.js';
// who asks ('bud' = the other player), the ask, [the dumb answer, its warning], [the smart answer, what it gets you], what they say if you get away with it. w: only when it makes sense, look: time of day
export const DARES = {
  auger: ['bud', 'I dare you to lick the auger. It’s eleven below. There’s a sign that says don’t.', ['Lick it', 'The sign has a picture'], ['Read the sign', 'You keep your tongue'], 'Huh. Tastes like pennies. I’m FINE.'],
  heater: ['bud', 'You look tired. That heater’s right there. It’s so warm. It’s basically a pillow.', ['Just five minutes', 'It’s 400 degrees'], ['Use your coat', 'Like a person'], 'Best nap of my LIFE. Do you smell bacon?', {w: p => p.drunk > 40, look: 'night'}],
  muskie: ['bud', 'There’s a muskie in the hole. He’s just staring at you. I think he said something about your mom.', ['Lean in and yell at him', 'He has 700 teeth'], ['Be the bigger man', 'He respects that'], 'He backed DOWN! He looked away FIRST!'],
  hole: ['bud', 'Hey, back up a little. I want to get you in the picture. Little more. Watch the hole.', ['Keep backing up', 'There’s a hole back there'], ['Look behind you', 'Good eyes'], 'Missed it by an INCH! Did you get the picture?'],
  can: ['bud', 'First one to shotgun a can wins. I grabbed you one. It’s blue. It says WD something.', ['Shotgun it', 'It squeaks when you shake it'], ['Read the can', 'It’s WD-40'], 'Smooth. My knees don’t CLICK anymore!', {w: p => p.drunk > 25}],
  firework: ['bud', 'That firework didn’t go off. Somebody should put his face over it and look.', ['Put your face over it', 'It’s hissing'], ['Wait it out', 'Boom. Told you'], 'It was a DUD! My eyebrows are FINE!', {look: 'night'}],
  shovel: ['duane', 'You two headed back? I know a shortcut. Ice is PLENTY thick. I’ve only gone through six times.', ['Take the shortcut', 'Six times'], ['Go the long way', 'Eleven more minutes, all of them dry'], 'It HELD! It was making NOISES, but it held!'],
  goose: ['bud', 'Aw, look at that goose. I think he likes you. Go pet him.', ['Pet the goose', 'He is hissing'], ['Leave him be', 'The goose nods'], 'He let me TOUCH him! We’re FRIENDS now!', {look: 'day'}],
  packages: ['grandma', 'One more box, honey. Just set it on top of the pile. I’ll stand right under it and guide you.', ['Put it on top', 'The pile is leaning'], ['Set it on the floor', 'She calls you no fun'], 'PERFECT! It’s a blender! I have six!'],
  vacuum: ['grandma', 'My robot vacuum says it does STAIRS. Give me a push!', ['Give her a push', 'It does not do stairs'], ['Take the batteries out', 'She’ll get over it'], 'WHEEEEE! Again! AGAIN!'],
  browwind: ['grandma', 'It’s a little breezy. Should I go outside with the BIG eyebrows on?', ['Tell her they look great', 'Gusts to fifty'], ['Hand her a hat', 'It barely fits'], 'I got a compliment from a PILOT!'],
  cannon: ['grandpa', 'It’s a cannon. It was my mother’s. Which end’s the front?', ['Point at an end and shrug', 'You have no idea either'], ['Hide the matches', 'He looks for an hour'], 'I hit the SHED! I was aiming at the shed!'],
  shack12: ['grandpa', 'I’m putting shack twelve on top of shack eleven. Hold this board. If you let go, it’s fine. Probably.', ['Let go of the board', 'It’s load bearing'], ['Keep holding it', 'Your arms hate you'], 'It’s STANDING! It’s for INDY!'],
  dolls: ['grandpa', 'Somebody keeps moving my dolls. Go on, move Linda. Let’s see what happens.', ['Move Linda', 'Linda is looking at you'], ['Don’t touch Linda', 'Linda is pleased'], 'Huh. She LIKES it there.'],
  jar: ['coat', 'This jar says DO NOT. That’s all it says. Want me to open it?', ['Open it', 'It’s humming'], ['Put it back', 'It hums a little sadder'], 'It’s PICKLES! From 1974!'],
  laugh: ['nikki', 'What did you two idiots do NOW? Start from the beginning.', ['Tell her about the porta potty', 'She just took a big drink'], ['“Nothing. We’re fishing.”', 'She doesn’t buy it'], 'I can’t BREATHE! I’m telling EVERYBODY!'],
  scroll: ['kieran', 'Hang on, this lady’s organizing her fridge. Is there anything in front of me?', ['“Nope, you’re good”', 'There’s a snowbank'], ['“Yes. A snowbank.”', 'She walks around it. Still scrolling'], 'I walked right THROUGH it. This one’s about BREAD.'],
  shame: ['nikki', 'Are you two going to dance? Please don’t dance. My friends are here.', ['Dance', 'With the thumbs'], ['Stand still', 'She mouths “thank you”'], 'Okay. That was... a little bit good. DON’T do it again.'],
  couch: ['kieran', 'I’m just going to sit down for ONE minute. Wake me up if I’m not back.', ['Let her sleep', 'That couch has taken people'], ['Wake her in one minute', 'She’s mad, but she’s here'], 'I slept for ELEVEN MINUTES. I feel like a new woman.'],
  duane: ['duane', 'See that spot out there? Think it’ll hold the truck?', ['“Oh yeah. Send it.”', 'You can see fish under it'], ['“That’s water, Duane.”', 'He writes that down'], 'See? Told ya. SOLID as a— well, it held.'],
  gary: ['gary', 'I got nineteen things on this one plug. Room for one more?', ['Hand him the toaster', 'The plug is glowing'], ['Unplug something', 'He’ll miss the fish cam'], 'TWENTY! And I got TOAST!'],
  skeeter: ['skeeter', 'I ate the jerky. There’s a tag here too. Looks chewy. Should I?', ['“It’s the best part”', 'It says DO NOT EAT'], ['Take the tag away', 'He eats the bag instead'], 'You were RIGHT! That IS the best part!'],
  wayne: ['wayne', 'She’s fully loaded, folks! Should I see how far back she GOES?', ['“All the way, Mayor!”', 'It has a rocket sticker'], ['“That’s far enough”', 'He waves. He’s fine'], 'I saw my own SHOES! From BEHIND!'],
  warden: ['warden', 'I counted my own fish. I’m one over. What do I do?', ['“Law’s the law”', 'He takes that seriously'], ['Eat the evidence', 'He helps. He cries a little'], 'I gave myself a WARNING. I was very fair.']};
const last = {};
const mine = k => DEATHS[k].who === 2;
export function pickDare() {
  const g = game, ok = Object.keys(DARES).filter(k => { const w = DEATHS[k].who; return !(tom.on && /grandpa|coat/.test(w)) && !(wives.on && /nikki|kieran/.test(w)) && !last[k] && (!DARES[k][5]?.w || g.p.some(DARES[k][5].w)); }); if (!ok.length) { for (const k in last) delete last[k]; return 'auger'; }
  const n = k => book.met['dare_' + k] || 0, m = Math.min(...ok.map(n)); return rnd(ok.filter(k => n(k) === m));
}
// yes: it kills somebody more often than not, or pays. No: nothing happens, ever.
export async function dare(id = pickDare()) {
  const [from, q, yes, no, win, o = {}] = DARES[id], p = game.p, i = o.w && !o.w(p[1]) ? 0 : o.w && !o.w(p[0]) ? 1 : Math.random() < .5 ? 0 : 1, bud = from === 'bud', who = bud ? 1 - i : N.npc(from); last[id] = 1; book.met['dare_' + id] = (book.met['dare_' + id] || 0) + 1;
  await N.set(o.look || rnd(['day', 'sunset', 'night']), bud ? [] : [[from, 1.1, .3, -.8, 'talk']], {mu: 'mus_boss'}); fx.womp(); await scene(() => slam('BAD IDEA<br>TIME', bud ? `${nm(1 - i)} has a thought.` : 'You can still say no.', 1500, {low: 1}));
  const v = await card(bud ? ME(1 - i) : who, q, [['yes', yes[0], `${yes[1]}. Could be +6. Could be the end of ${mine(id) ? 'you' : 'somebody'}.`], ['no', no[0], no[1] + '. Nobody dies.']], bud ? {i, name: nm(1 - i), face: ''} : {i});
  if (v === 'yes' && Math.random() < .6) { await die(id, {i}); W.setStage('shack'); return 'dead'; }
  if (v === 'yes') { fx.good(); await scene(() => chat(mine(id) ? i : who, [win], {ms: 1900})); N.give(i, 6, 'GOT AWAY WITH IT'); }
  else await scene(() => chat(bud ? 1 - i : i, bud ? ['Smart. Boring, but smart.', 'Fine. Live a long life. See if I care.', 'That’s fair. I wouldn’t do it either.'] : ['We’re not doing that.', 'I’ve seen how this ends.', 'Nope. Not tonight.'], {ms: 1500}));
  W.clear('ice'); W.setStage('shack'); return v;
}
