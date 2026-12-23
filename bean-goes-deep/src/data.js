// Every number worth tuning and every dumb thing anybody says. Depth is in feet, 1 foot = 1 unit.
export const FISH = {   // at: depth range. jig: what he likes. size: how long he looks. pull: how hard he fights. v: value for an average one
  bluegill: {n: 'Bluegill', at: [7, 36], jig: 'wiggle', size: 1.35, len: [5, 10.5], lb: [.2, 1.3], pull: .35, v: 12, w: 5, tip: 'Bluegill. Quick little wiggles. Like a phone buzzing in your bibs.'},
  perch: {n: 'Yellow Perch', at: [14, 62], jig: 'wiggle', size: 1.5, len: [6, 14], lb: [.3, 1.9], pull: .42, v: 20, w: 5, tip: 'Perch. Little wiggles. Never met a snack he turned down.'},
  crappie: {n: 'Crappie', at: [24, 80], jig: 'gentle', size: 1.6, len: [8, 16], lb: [.5, 2.8], pull: .45, v: 36, w: 4, tip: 'Crappie. Barely move it. Pretend there’s a buck at forty yards.'},
  bass: {n: 'Largemouth Bass', at: [20, 70], jig: 'big', size: 2, len: [11, 21], lb: [1, 6.5], pull: .68, v: 60, w: 1.2, tip: 'Bass under there. Big yanks. Subtle isn’t his thing.'},
  walleye: {n: 'Walleye', at: [48, 140], jig: 'pause', size: 2.3, len: [13, 30], lb: [1, 10], pull: .7, v: 95, w: 4, tip: 'Walleye. Wiggle it... then hold DEAD STILL. Same as the last ten seconds before you shoot.'},
  pike: {n: 'Northern Pike', at: [60, 180], jig: 'big', size: 3.1, len: [20, 44], lb: [2, 25], pull: .95, v: 170, w: 3, tip: 'Pike! Big yanks. Pull it away from him. He can’t stand it.'},
  eelpout: {n: 'Eelpout', at: [95, 230], jig: 'still', size: 2.4, len: [16, 34], lb: [1.5, 12], pull: .6, v: 210, w: 3, tip: 'Eelpout. Don’t move a thing. Sip your beer.'},
  muskie: {n: 'Muskie', at: [135, 275], jig: 'big', size: 4.1, len: [34, 57], lb: [9, 52], pull: 1.2, v: 480, w: 2, tip: 'MUSKIE. Big yanks, and somebody get the camera.'},
  boot: {n: 'A Boot', at: [10, 200], jig: 'any', size: 1.2, len: [11, 13], lb: [2, 4], pull: .15, v: 1, w: .35, tip: 'That one’s not moving much. Might be a boot.'},
  walter: {n: 'OLD WALTER', at: [286, 288], jig: 'pause', size: 6.2, len: [94, 94], lb: [212, 212], pull: 1.45, v: 5000, w: 0, tip: 'That’s Walter. Wiggle it, then dead still. Nobody breathe.'}};
export const LOOK = {walter: 'walleye'}, HOW = {wiggle: 'quick little wiggles', gentle: 'barely moving', big: 'big yanks', pause: 'wiggle, then freeze', still: 'dead still', any: 'it’s a boot'};
export const BED = 296;
export const GEAR = {
  rope: {n: 'Longer Rope', v: [38, 66, 98, 145, 195, 240, 300], c: [60, 140, 340, 750, 1500, 2800], t: v => `Reaches ${v} feet. Bean’s fine with it.`},
  drag: {n: 'Stronger Rope', v: [1, 1.25, 1.55, 1.9, 2.3], c: [80, 260, 700, 1800], t: v => ['Whatever was in the garage.', 'Real rope. Kept the receipt in case she asks.', 'Tow strap. Smells like truck.', 'Winch cable off the four-wheeler.', 'Rated for hauling elk. Overkill. Perfect.'][[1, 1.25, 1.55, 1.9, 2.3].indexOf(v)]},
  dogs: {n: 'Hot Dogs', v: [4, 5, 6, 8, 10], c: [70, 220, 550, 1300], t: v => `${v} per trip. Two for five at the gas station.`},
  auger: {n: 'Bigger Auger', v: [6, 8, 10, 14], c: [110, 400, 1300], t: v => `${v}-inch hole. Drills faster, and big fish fit better.`},
  stink: {n: 'Hot Dog Stink', v: [1, 1.25, 1.55, 1.9], c: [90, 350, 1100], t: v => ['Fresh off the roller.', 'Left in the truck.', 'Left in the truck since July.', 'Mixed with doe scent. Don’t ask.'][[1, 1.25, 1.55, 1.9].indexOf(v)] + ' Fish decide faster.'},
  lamp: {n: 'Helmet Lamp', v: [0, 1, 2, 3], c: [100, 350, 950], t: v => ['Dome light.', 'Headlamp from the deer blind.', 'A truck headlight. From a truck.', 'Whole light bar. Neighbors complained.'][v] + ' See more down deep.'}};
export const CREW = {
  jackson: {n: 'Jackson', m: 'hold1', c: 0, p: 'It’s his hole. Brought the beer.'},
  sam: {n: 'Sam', m: 'hold2', c: 500, p: 'Can sell anything on Marketplace. +20% beers.'},
  nikki: {n: 'Nikki', m: 'w_hold1', c: 900, p: 'Outfishes Jackson and mentions it. Longer bite window.'},
  kieran: {n: 'Kieran', m: 'w_hold2', c: 1400, p: 'First-timer’s luck, four years running. Twice the golden fish.'},
  randy: {n: 'Randy', m: 'randy', c: 2200, p: 'Brought his own gas station hot dogs. +2 per trip.'},
  grandma: {n: 'Grandma', m: 'w_grandma', c: 3500, p: 'Dressed her own deer until she was 80. Rope is 30% stronger.'}};
export const pick = a => a[Math.random() * a.length | 0];
export const NAMES = ['Tag Filled', 'Dinner', 'A Real Good One', 'Fish Fry Friday', 'The Wall Hanger', 'Tell Your Dad', 'Cooler Filler', 'Shore Lunch', 'One for the Group Chat', 'Beer Batter', 'Slab City', 'The Office Screensaver', 'New Profile Picture', 'Told You So', 'That’s a Keeper', 'Worth the Speeding Ticket'];
export const JOBS = ['He fought like a wet sock, but we don’t have to say that.', 'Jackson has already texted nine people.', 'Better than anything Sam got during deer season.', 'That one’s going in beer batter by Friday.', 'The buck we saw in November was also “about this big.”', 'Took him on a gas station hot dog. Eighty dollars of lures in the truck.', 'Hold him out farther. No, farther. There you go.', 'Best thing to come through this ice since the sun went down.', 'We’re calling this scouting for next year.', 'Somebody hold my beer. Somebody else hold his beer.', 'That’s one more than Randy got all season.', 'Wife said bring home dinner. Didn’t say what time.', 'Four hours in a deer stand for nothing. Ten minutes here for this.', 'Nobody measure him. We’ll measure him at the bar.'];
export const NOTICE = {any: ['Is that a beagle?', 'Gas station hot dog. Nice.', 'Seen worse lures.', 'That’s Jackson’s rig.', 'I’ll just look at it.', 'Wife says I shouldn’t.', 'One bite, then I’m going home.', 'Any mustard on that?', 'Been a slow night.', 'Don’t tell the guys.'], boot: ['...'], walter: ['Your grandpa tried this too.', 'Been a while since anybody was worth it.']};
export const SPOOK = ['Nope.', 'Too much.', 'I’m out.', 'Amateurs.', 'Easy, Rambo.'];
export const BITE = ['SET THE HOOK!', 'HIT HIM!', 'NOW!', 'GET HIM!'];
export const LOST = ['HE STOLE YOUR BAIT', 'MISSED HIM', 'PICKED CLEAN'], SPIT = ['HE SPIT IT', 'SLACK LINE', 'HE THREW IT'], SNAP = ['SNAPPED HIM OFF', 'LINE’S GONE', 'TOO TIGHT'];
export const LOSTSUB = ['He was a giant, too. Obviously.', 'Sun was in your eyes. It’s 6 p.m.', 'Same thing happened with that ten-pointer.', 'Drink about it.', 'Should’ve been a state record. Nobody can prove otherwise.', 'Blame the rod. Everybody blames the rod.'];
export const DEPTHS = [[0, 'THE SHALLOWS', 'Panfish and lost sunglasses'], [40, 'THE DROP-OFF', 'Where phones go'], [98, 'THE GOOD WATER', 'Don’t tell anybody about this spot'], [160, 'THE DEEP HOLE', 'Sam says it’s 400 feet. It isn’t.'], [235, 'BIG FISH COUNTRY', 'Crack one before you go'], [282, 'WALTER’S HOLE', 'He got Grandpa’s good rod in ’88']];
export const FOUND = [[31, 'sled', 'RANDY’S SLED', '“Ice was fine when I parked it.”', 40], [84, 'truck', 'SOMEBODY’S F-150', 'He said it’d hold. It held for a bit.', 90], [176, 'sled', 'RANDY’S OTHER SLED', 'Still listed. “Ran when parked.”', 200], [262, 'truck', 'RANDY’S TRUCK', 'There was half a case in the bed', 500]];
export const BOOM = ['That’s just the lake making ice. Probably.', 'She’s talking tonight. Finish your beer.', 'Good ice does that. Bad ice does that too.'];
export const IDLE = ['Told the wife two hours. That was this morning.', 'Fat lines on the flasher are fat fish.', 'Deer season’s over. This is all I’ve got.', 'Should be a good bite. Should always be a good bite.', 'Beer’s staying cold. That’s the whole system.', 'Drag down and hold to drop. Drag up and hold to come up.', 'If anybody asks, it’s slow out here.', 'I marked one. Might be a stick. Might be a big stick.'];
export const REVIEW = {bluegill: 'Four more of those and you’ve got a sandwich.', perch: 'Best eating in the lake. Fight me.', crappie: 'It’s pronounced “croppie.” Every single time.', bass: 'Out of season. You never saw this.', walleye: 'That’s what the good beer was for.', pike: 'All teeth and slime. Reminds me of Sam’s truck.', eelpout: 'Ugly as a Monday. Tastes like lobster.', muskie: 'Ten thousand casts, or one beagle.', boot: 'Size 11. Bean’s favorite so far.', walter: 'Grandpa was telling the truth.'};
