import { onMounted, onBeforeUnmount } from 'vue'
import { PIVOT, HIP_L, HIP_R, ANK_L, ANK_R, HEEL_L, HEEL_R, legD } from './rigGeometry.js'

/*
 * The splash stage: logo slam, the rocker's idle/shred loop, the exit sequence
 * (wind-up, chord strike, shades flying off, iris wipe) and the encore.
 *
 * Deliberately NOT reactive. It is a single 60fps timeline where one clock
 * (exitT) drives the scene, the logo and the iris together -- re-expressing
 * that as Vue state would mean re-deriving timings that are already tuned by
 * hand. The composable's job is to own the lifecycle and hand back controls.
 * Everything inside boot() is the original engine, with two changes only:
 * element lookups are scoped to the splash root, and the two cross-boundary
 * moments (show the round / return to the splash) are callbacks.
 *
 * @param rootRef    ref to the splash root (contains logo, stage, cta, iris)
 * @param onEnterApp the iris has filled; the round should take over
 * @param onLeaveApp "replay the intro" unwound back to the splash
 */
/* The moves, for anything that wants to offer them as controls.
 *
 * NOT EVERY MOVE GETS A BUTTON, and that is the point of the list being
 * separate. `shades` is deliberately absent: his sunglasses slipping and
 * being nodded back up is a thing that HAPPENS TO HIM, and putting it behind
 * a button turns an accident into a trick. The scheduler still fires it.
 *
 * Ids only here; the definitions live inside boot() because they close over
 * the engine's easing helpers and its clock. boot() checks in dev that every
 * id here NAMES A REAL MOVE -- one way, not equality, since moves without
 * buttons are expected. A button naming a move that does not exist would be
 * silently dead: play() refuses an unknown name and returns false, which
 * looks exactly like a control that does nothing.
 *
 * Labels are what a person would call the move, not what the code calls it:
 * "drag" is him having a cigarette, which reads as Smoke on a button. */
export const MOVE_CONTROLS = [
  { id: 'drag',     label: 'Smoke' },
  { id: 'spin',     label: 'Spin' },
  { id: 'pogo',     label: 'Pogo' },
  { id: 'duck',     label: 'Duck walk' },
  { id: 'feedback', label: 'Feedback' },
]

export function useSplashStage(rootRef, { onEnterApp, onLeaveApp }) {
  let api = null

  function boot(root) {
    let rafId = null

    const $ = id => root.querySelector("#" + id);
    const SVGNS = "http://www.w3.org/2000/svg";
    const guitar = $("guitar"), hand = $("hand");
    const top = $("top"), shoeL = $("shoeL"), shoeR = $("shoeR");
    const legL = $("legL"), legR = $("legR");
    const drop1 = $("drop1"), drop2 = $("drop2"), drop3 = $("drop3"), cig = $("cig");
    const smokeInk = $("smokeInk"), smokeFill = $("smokeFill");
    const sheen = $("sheen"), shadow = $("shadow"), sunDisc = $("sunDisc");
    const emberGlow = root.querySelector(".ember-glow"), emberCore = root.querySelector(".ember-core");
    const rays = $("rays");
    /* The fretting fingers, so they can be lifted one at a time as the hand
       travels. Queried once -- they never change -- and in document order,
       which is index, middle, ring, then the thumb bar. */
    const fngrs = [...$("hand").querySelectorAll(".fngr")];
    const sunGroup = $("sun"), smokeGroup = $("smoke");
    const logoPulse = $("logoPulse");
    const rig = $("rig"), logo = $("logo"), cta = root.querySelector(".cta");
    const stage = root.querySelector(".stage"), encore = $("encore");
    const stageHome = { parent: stage.parentNode, next: stage.nextSibling };
    /* SVG has no z-index; paint order IS document order. The guitar normally
       sits behind the cigarette and the sweat, and during a spin it needs to
       be in front of both -- so it is moved to the end of #top for the
       duration and put back after.
 
       HOME IS A MARKER WE OWN, not a reference to whatever happens to sit
       next to the guitar.

       Be accurate about why, because the first version of this comment was
       not. Holding nextSibling was NOT broken: in dev that sibling is a
       template comment, in production Vue strips comments so it is <g
       id="cig">, and neither is ever re-parented at runtime -- the only
       things that move are #shades, #stage, the smoke puffs and this guitar.
       Both builds put the guitar back in the identical place. No failure was
       reachable, and claiming one here was a story that fitted rather than a
       thing that happened.

       What it WAS is fragile. The anchor depended on #top's running order,
       and that order has changed three times this week. One element further
       along it would have been #shades, which does leave #top for
       #shadesFree during the exit, and insertBefore against a detached node
       throws. A comment node of our own making depends on nothing: it cannot
       be re-parented by anyone else and cannot differ between builds.

       The dev/production difference is real and worth knowing on its own.
       Anything reasoning about sibling nodes in a Vue template is reasoning
       about a different DOM in the two builds, and the dev one is the
       forgiving version. */
    const guitarHome = document.createComment('guitar');
    let guitarRaised = false;
    const shockInk = $("shockInk"), shockFill = $("shockFill"), iris = $("iris");
    const FEET = { x: 335, y: 736 };                 // launch pad: rig squashes/stretches from here
    const STRIKE = 0.45, LAUNCH = 0.9, IRIS_AT = 1.05, IRIS_LEN = 0.6;
    const SHADES_OFF_AT = 0.95;                      // he's high and nearly gone; iris fires at 1.05
    const SHADES_AT = { x: 265, y: 318 };
    const shadesS = { x: null, y: null, vx: 0, vy: 0, a: 0, va: 0 };
    const shades = $("shades"), shadesFree = $("shadesFree");
    const shadesHome = { parent: shades.parentNode, next: shades.nextSibling };
    let shadesOff = false, fly = null;
    let exitT = -1, struck = false, irisFrom = null, trailClock = 0;
    const ENC_DROP = 0.55;                           // how long he takes to fall back onto the stage
    let retT = -1, retLanded = false, encTimer = null;
    logoPulse.style.transformBox = "fill-box"; logoPulse.style.transformOrigin = "center";
    // same treatment, or scaling the coal pivots it about the SVG origin and
    // throws it off the top of the frame
    emberCore.style.transformBox = "fill-box"; emberCore.style.transformOrigin = "center";

    /* Rig points live in rigGeometry.js, because the reveal card's rocker
       needs the same skeleton and used to carry a stale copy of it. */
    const MOUTH = { x: 141, y: 394 };               // cigarette hangs from here
    const CIG_TIP = { x: 3, y: 392 };                // lit end
    const cigSpring = { a: -20, v: 0 };
    const puffs = [];
    let puffClock = 0;
    const STRAP = { x: 300, y: 500 };                // guitar swings around here
    /* THE GUITAR'S OWN CENTRE IS MEASURED, NOT WRITTEN DOWN. The spin turns
       about it, and since the picker landed there is no single right
       answer: every body lives in #guitar with all but one display:none.

       The set went two -> four within an hour (sg, v, glp, fb), so no
       centres are listed here: any list would be stale by the next guitar.
       Measure, do not enumerate. Note too that the newer bodies reach as
       far left as x -99.5, well past the sg's 6.8, so nothing may assume
       the guitar starts near the origin.

       A constant spins whichever instrument it was not measured from about a
       point 29 off its middle. Two constants and a lookup would go stale the
       moment a third guitar is added -- which useGuitar.js is explicitly
       built to make easy -- so this asks the DOM instead and cannot drift.

       Taken once per spin rather than per frame: getBBox forces layout, and
       the answer cannot change mid-move. Cleared whenever a move STARTS as
       well as when the twirl returns to zero -- clearing on zero alone was
       not enough, because a spin restarted before the previous one finished
       never passes through zero and silently kept the old instrument's
       pivot. That is exactly how a stale pivot would reach anyone: not from
       the picker, but from two spins in quick succession. Two properties make it correct here:
       getBBox ignores the element's OWN transform, so it is safe to call
       while the guitar is mid-rotation, and it excludes display:none
       children, so it naturally returns whichever body is showing. */
    let spinGC = null;
    const guitarCentre = () => {
      const b = guitar.getBBox();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    const NECK_DIR = { x: 0.986, y: -0.170 };        // unit vector up the neck
    const FRETS = [0, -34, -12, -50, -24, 6, -40, -8]; // hand positions along the neck (px)

    // guitar swing is a damped spring, so it trails the body like it's on a strap
    const spring = { a: 0, va: 0, y: 0, vy: 0 };
    let Ism = 1;
    // jelly: squash/stretch amount and head-lag skew, both springy
    const jelly = { s: 0, vs: 0, k: 0, vk: 0, prevAng: 0 };

    // Sunburst rays
    for (let i = 0; i < 16; i++) {
      const deg = (i / 16) * 360 + 5.7;
      if (deg > 50 && deg < 130) continue;          // keep rays off the floor
      const l = document.createElementNS(SVGNS, "line");
      l.dataset.a = (i / 16) * Math.PI * 2 + 0.1;
      rays.appendChild(l);
    }

    /* HE ANSWERS TO THE DEADLINE. Same four phases the ON AIR lamp reads, so
       the mascot is wired to real state rather than decorating around it: as
       voting closes he plays faster, and once it has closed there is nothing
       left to play for and he winds down. Set by the host; defaults to open,
       so the splash is correct before anything tells it otherwise. */
    const MOOD = {
      open:  { bpm: 120, boredFloor: 0 },
      today: { bpm: 128, boredFloor: 0 },
      final: { bpm: 148, boredFloor: 0 },      // last two hours, and he knows
      off:   { bpm: 94,  boredFloor: .85 },    // closed: playing to an empty room
    };
    let mood = "open";
    let playing = true, boost = 0;
    let beats = 0, last = performance.now();

    /* Clicking him used to set boost = 1, which decays at 0.5/sec -- about two
       seconds of slightly-more. `shred` was the sustained tier and was never
       set true anywhere in this file, so it never ran. It does now, and it is
       counted in BEATS rather than seconds so the burst ends on the music. */
    let shredUntil = -1;
    const shredding = () => beats < shredUntil;

    /* He gets bored. If nobody has touched the page for a while the whole
       performance winds down -- slower, softer, and the move weights tip
       toward the ones where he stops playing. This, not any single move, is
       what stops the splash looking identical every time you open it: you
       almost never catch the same point in the cycle. */
    let lastPoke = performance.now();
    /* 45s, not 18s. Somebody WATCHING the splash is not interacting with it,
       so at 18s the bored state began a few seconds in and never let go --
       it was the normal viewing state rather than the exception it is meant
       to be. Bored is for a tab somebody walked away from. */
    const BORED_AFTER = 45, BORED_OVER = 15;  // seconds to start, seconds to settle
    let bored = 0;

    /* ---- Moves ------------------------------------------------------------
     * A move is a short modulation layered OVER the idle loop, never a
     * replacement for it. It writes offsets into `mod` and never assigns a
     * transform itself.
     *
     * That is the whole safety property. The exit sequence can fire on any
     * frame, and `mod` is reset to MOD0 at the top of every frame, so an
     * interrupted move leaves nothing behind -- there is no pose to restore
     * and no cleanup to forget. It also means moves compose with the beat
     * rather than fighting it: the shoulders keep swaying through a drag.
     *
     * Durations are in BEATS, so a move still lands on the music when the
     * tempo changes underneath it.
     */
    const MOD0 = {
      tempo: 1,        // multiplier on bpm
      drive: 1,        // multiplier on intensity; 0 means he has stopped playing
      ang: 0,          // extra upper-body rotation, deg
      dip: 0,          // extra upper-body drop, px
      lift: 0,         // whole rig, px -- negative is off the ground
      shift: 0,        // whole rig, px sideways
      squash: 0,       // whole rig, 0..1
      guitar: 0,       // extra rotation about the strap, deg
      cig: 0,          // extra cigarette rotation, deg
      ember: 0,        // 0..1 extra coal
      puff: 1,         // multiplier on the smoke rate
      slip: 0,         // shades slide down the face, px
      ankL: 0, ankR: 0,        // ankle lift, px
      strideL: 0, strideR: 0,  // ankle reach, px
      sun: 0,          // extra backdrop swell, 0..1
      air: 0,          // 0..1 off the ground; the shadow reads this
      twirl: 0,        // deg about the guitar's OWN centre (see GC)
      twirlY: 0,       // and how far he holds it out from the body
      fret: 1,         // 0 parks the fretting hand at the nut
      hands: 1,        // opacity of the fretting hand; 0 means he has let go
      footL: 1, footR: 1,  // multipliers on the existing per-beat taps
    };
    const mod = { ...MOD0 };

    // phase helpers. w() ramps 0->1 across [a,b] and holds outside it.
    const w = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
    const sm = x => x * x * (3 - 2 * x);
    /* Smootherstep: zero velocity AND zero acceleration at both ends, where
       smoothstep only zeroes velocity. The difference does not show on a
       small change and does on a big one -- the spin's hold-out moves scale
       by 38% and it is the acceleration step you read as a snap. */
    const sm2 = x => x * x * x * (x * (x * 6 - 15) + 10);
    const pulse = (t, a, b) => Math.sin(Math.PI * w(t, a, b));

    const MOVES = [
      {
        /* The only move where he STOPS, and the reason it is first: every
           other idea here is MORE motion, and more motion is not variety.
           Nothing makes the shredding read as energy like four beats of a
           man having a cigarette. All of it already exists -- the cig is on
           a spring, the coal has a glow, the smoke has a puff rate. */
        name: "drag", beats: 8, weight: 3, calm: true,
        run(m, t) {
          m.drive = 1 - 0.9 * sm(w(t, 0, .12)) + 0.9 * sm(w(t, .82, 1));
          m.fret  = 1 - 1.0 * sm(w(t, 0, .12)) + 1.0 * sm(w(t, .82, 1));
          m.cig   = 32 * sm(w(t, .08, .3)) * (1 - sm(w(t, .52, .64)));  // up to the lip
          m.ember = pulse(t, .26, .56);                                 // and it catches
          m.puff  = t < .56 ? 0.12 : (t < .9 ? 8 : 1);                  // holds it, then exhales
          m.ang   = -4 * pulse(t, .2, .62);                             // head tips back
        },
      },
      {
        /* The shades are already modelled as a mass on a spring that lags his
           head, so letting them slide down costs almost nothing.

           Getting them back up is the interesting half. The first version had
           him nudge them with the headstock, which cannot happen: the neck
           runs RIGHT from the strap at (300,500) and the shades sit at
           (265,318), up and to the left, so there is nothing to nudge with.
           A hard nod does it instead, and that is better -- it uses the lag
           that is already modelled rather than pretending he has a spare
           hand. They overshoot past home on the way back, because that is
           what a mass on a spring does. */
        name: "shades", beats: 8, weight: 2,
        run(m, t) {
          const down = sm(w(t, .05, .45));          // slides over three beats
          const snap = sm(w(t, .62, .70));          // the nod throws them back
          /* 72 units, not the 34 this started at. Measured: 34 moved them 25px
             on a 450px head, under 6%, and the head's own sway is already
             5px of that -- it read as jitter rather than as a slip. 72 puts
             the lenses around y=400, still clear of the strap at 500. */
          m.slip  = 72 * down * (1 - snap) - 14 * pulse(t, .66, .86);
          m.ang   = 5 * pulse(t, .3, .58) - 9 * pulse(t, .6, .74);
          m.dip   = 18 * pulse(t, .6, .73);         // the nod itself
          m.drive = 1 - .4 * down * (1 - snap) + 1.1 * pulse(t, .6, .8);
        },
      },
      {
        /* One full turn on the strap, which is where a guitar actually spins.
           It rides on top of the strap spring rather than replacing it, so the
           instrument still hangs and settles through the turn.

           -360deg and 0deg are the same pose, so the ramp can run to the end
           and the move can simply stop -- no unwind, no snap.

           HANDS OFF. The fretting hand fades out before the turn starts and
           back in after it finishes: you cannot hold a guitar that is going
           round, and leaving the chord changes running through a spin looks
           frantic rather than loose. It fades rather than popping, over about
           a sixth of a beat.

           He keeps time on one foot while it goes. The right plants and the
           left taps harder -- reusing the per-beat tap that is already in the
           loop rather than inventing a second one, so it stays locked to the
           music for free. */
        name: "spin", beats: 4, weight: 2,
        run(m, t) {
          /* THE HOLD-OUT IS PART OF THE SPIN, not a thing that happens
             before it. It used to ramp over [.05, .14] -- nine percent of the
             move -- and finish before the rotation started, so it read as two
             gestures: drop away, then turn. One movement now, drawn out over
             [.02, .28] so it is still opening as the turn begins, and
             returned over [.76, .98].

             IT NO LONGER SHRINKS. The scale existed to keep the headstock off
             his sunglasses, and it cost more than it bought: a guitar that
             changes size mid-spin reads as wrong however smoothly it is eased,
             and two rounds of easing it did not fix that, because the easing
             was never the problem. A spinning guitar is a rigid object.

             What replaces it is paint order -- see the raise below. The guitar
             passes IN FRONT of the cigarette and the face instead of being
             made small enough to miss them, which is what actually happens
             when someone spins a guitar in front of themselves.

             The drop stays. It is a translation, not a size change, and it
             reads as holding the instrument away from the body. */
          const off = sm2(w(t, .02, .28)) * (1 - sm2(w(t, .76, .98)));
          m.twirl  = -360 * sm(w(t, .12, .74));
          /* HELD OUT while it goes round -- a translation, not a size
             change. It reads as holding the instrument away from the body,
             which is what you do with a guitar you are spinning.

             THE CLEARANCE RULE THAT USED TO LIVE HERE IS GONE, deliberately,
             and the whole argument with it. It said the sweep must clear his
             sunglasses, and tuned scale and drop together until it did:
             0.62/54, measured as clearing the lenses by 26 on the glp and 33
             on the V. That was a correct measurement of a constraint the
             design no longer has. The user looked at the result twice and
             called the shrink awkward both times, and they are right -- a
             spinning guitar is rigid, and no easing makes a size change read
             as anything else.

             IT CANNOT BOTH CLEAR HIM AND STAY IN FRAME, which is why the
             constraint had to go rather than be re-tuned. The guitar is about
             660 units long, so turning about its centre sweeps a circle some
             770 across inside an 860-unit scene; there is no centre you can
             put that circle on that keeps it off his face AND inside the
             frame. Dropping it far enough to miss his head (twirlY 185 at
             full size) puts the bottom of the sweep at y 1100, well off the
             stage.

             So it covers him, on purpose. Measured at full size: the ink
             reaches y 195 on the Firebird, 135 units above the lens line, at
             about -76deg. He is hidden behind his own guitar for a moment in
             the middle of the spin. */
          m.twirlY = 54 * off;
          m.drive  = 1 + 0.55 * pulse(t, .1, .85);
          m.hands  = 1 - off;
          m.fret   = 1 - off;
          m.footR  = 1 - off;            // plants
          m.footL  = 1 + 1.7 * off;      // keeps time
        },
      },
      {
        /* Two hops, one every two beats. Four was too many -- it stopped
           reading as an accent and turned into a mode he was stuck in.

           NOTHING HERE DRAWS A KNEE. leg() bows its curve by how far UNDER
           REST_LEN the hip-to-ankle distance falls, so lifting the ankles
           while the whole rig is in the air IS the tuck -- the knees come out
           of geometry that was already there for the squash.

           The cycle is crouch, leave, land, recover, and it returns to exactly
           zero at both ends of each hop. That matters: squash was a flat 0.14
           whenever he was not airborne in the first cut, which meant he
           snapped into a crouch on frame one and stayed bent between hops. */
        name: "pogo", beats: 4, weight: 2,
        run(m, t) {
          const cyc = t * 2, c = cyc - Math.floor(cyc);   // 2 hops across 4 beats
          const crouch = pulse(c, 0, .18);
          const air    = c > .16 && c < .64 ? Math.sin(Math.PI * (c - .16) / .48) : 0;
          const land   = pulse(c, .62, .80);
          m.lift   = -70 * Math.pow(air, .7);
          m.squash = .12 * crouch + .16 * land;
          m.ankL   = m.ankR = -30 * air;      // tuck
          m.air    = air;                     // the shadow draws in
          m.footL  = m.footR = 1 - air;       // no toe-tapping in mid-air
          m.drive  = 1.15 + .35 * air;
          /* Neck up off the ground, down on the landing. This is the player
             lifting it, not strap physics -- inertia would drag the neck the
             other way -- but it is what people actually do when they jump,
             and it gives the hop a shape instead of the guitar riding along
             as dead weight. mod.guitar pivots at the STRAP, and negative is
             up: the neck runs right, so counter-clockwise raises it. */
          m.guitar = -15 * air + 10 * land;
        },
      },
      {
        /* Chuck Berry. Out and back, kicking the leading leg on every beat.

           The kick is an ankle offset and nothing more: ankles are free points
           fed to leg(), so pushing one out sideways and up gives both the
           extended leading leg and the bent standing one, out of the same
           slack term the pogo uses for its tuck.

           Everything here returns to zero at both ends by construction --
           shift is a half sine over the whole move, the hop is a sine within
           each beat, and the lean is a full sine. No steps: the first cut
           flipped lean and guitar between fixed values at the halfway mark
           and popped. The lean tracks VELOCITY rather than position, which is
           why it peaks mid-leg and is level at the far point, where he has
           stopped to turn around. */
        name: "duck", beats: 6, weight: 2,
        run(m, t) {
          const beat = t * 6, f = beat - Math.floor(beat);
          const hop = Math.sin(Math.PI * f);        // one per beat
          const out = t < .5;
          m.shift = -120 * Math.sin(Math.PI * t);   // out, and back
          m.lift  = -18 * hop;
          if (out) { m.strideL = -52 * hop; m.ankL = -24 * hop; }
          else     { m.strideR =  52 * hop; m.ankR = -24 * hop; }
          m.ang    = -7 * Math.sin(2 * Math.PI * t);
          m.guitar =  9 * Math.sin(2 * Math.PI * t);   // trails the lean
          m.air    = hop * .35;
          m.drive  = 1.25;
        },
      },
      {
        /* He holds it up at the sun and lets it ring.

           The only move that touches the TEMPO, which is the point: the whole
           loop is timed off beats, so halving the clock retimes the springs,
           the foot taps and the fretting hand with it instead of just playing
           the same thing slower.

           That cuts both ways and is worth stating plainly. A move's own
           length is in beats too, so slowing the clock stretches the move.
           At the 0.38 multiplier this started on, twelve beats ran nearly
           sixteen seconds. Seven beats at a 0.58 floor measured 5.75s, still
           the longest thing here by a clear margin; six comes out near five,
           which is a held note rather than an interlude. A tempo multiplier
           of ZERO would stop the clock, and a move whose length is counted in
           beats could then never reach its own end -- do not let this floor
           go near it. */
        name: "feedback", beats: 6, weight: 1, calm: true,
        run(m, t) {
          const hold = sm(w(t, 0, .2)) * (1 - sm(w(t, .74, .92)));
          m.tempo  = 1 - .42 * hold;
          m.drive  = 1 - .5 * hold + 1.2 * pulse(t, .84, 1);
          m.ang    = -12 * hold;      // leans back
          m.dip    = -7 * hold;
          m.guitar = -44 * hold;      // neck up at the sun
          m.sun    = hold;            // and the backdrop answers
          m.fret   = 1 - hold;        // hand parks; he is not changing chords
          m.puff   = 1 + 2 * hold;
        },
      },
    ];

    if (import.meta.env.DEV) {
      const names = MOVES.map(m => m.name);
      const orphans = MOVE_CONTROLS.filter(c => !names.includes(c.id)).map(c => c.id);
      if (orphans.length) {
        console.warn(`[litl] button(s) naming no such move, so they will do nothing: ${orphans.join(", ")}. Moves are: ${names.join(", ")}`);
      }
    }

    /* Picked on a beat boundary so the move lands with the music, weighted so
       the cheap ones recur and feedback stays a surprise, and never the same
       one twice running. When he is bored the calm moves get the weight. */
    let active = null, moveStart = 0, nextMoveBeat = 12;
    function pickMove() {
      const pool = MOVES.filter(mv => mv !== active);
      /* Tip toward the calm moves when bored; do not hand them the whole
         show. At +2.5/-0.75 the sums were 10.5 against 0.5 apiece, so the
         drag took 87% of every pick and the other moves effectively never
         ran. +0.5/-0.2 puts it near half, which is a lean. */
      const wt = mv => Math.max(.05, mv.weight * (1 + bored * (mv.calm ? 0.5 : -0.2)));
      let r = Math.random() * pool.reduce((a, mv) => a + wt(mv), 0);
      for (const mv of pool) { r -= wt(mv); if (r <= 0) return mv; }
      return pool[pool.length - 1];
    }

    function poke() {
      lastPoke = performance.now();
      boost = 1;
      shredUntil = beats + 8;
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) setPlaying(false);

    const ease = p => 1 - Math.pow(1 - p, 3);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    function mat(t) { return new DOMMatrix(t); }
    function apply(m, p) { const r = m.transformPoint(new DOMPoint(p.x, p.y)); return { x: r.x, y: r.y }; }

    const leg = (path, hip, ank, side) => path.setAttribute("d", legD(hip, ank, side));

    let running = true;
    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      /* mod still holds last frame's values here, which is deliberate: the
         tempo multiplier has to be applied to the clock before the scheduler
         reads the clock back. One frame of lag on a tempo ramp is invisible. */
      if (playing) beats += dt * MOOD[mood].bpm * mod.tempo / 60;
      boost = Math.max(0, boost - dt * 0.5);

      bored = Math.max(MOOD[mood].boredFloor,
        clamp(((now - lastPoke) / 1000 - BORED_AFTER) / BORED_OVER, 0, 1));

      // Every frame starts from neutral, which is why an interrupted move
      // needs no cleanup -- there is nothing left of it next frame.
      Object.assign(mod, MOD0);
      /* retT >= 0 is the encore, and moves are allowed once he has LANDED:
         before that the drop owns the rig. The encore's own transform still
         wins, because the mod.lift branch below is an else-if behind it. */
      if (exitT < 0 && playing && (retT < 0 || retLanded)) {
        if (!active && beats >= nextMoveBeat) { active = pickMove(); moveStart = Math.ceil(beats); spinGC = null; }
        if (active) {
          const mt = (beats - moveStart) / active.beats;
          if (mt >= 1) { active = null; nextMoveBeat = beats + 6 + Math.random() * 10; }
          else if (mt >= 0) active.run(mod, mt);
        }
      }

      let rigT = "none", rayBoost = mod.sun * 0.3;
      if (exitT >= 0) {
        exitT += dt;
        if (exitT < STRIKE) boost = Math.max(boost, 1.4);            // frantic shredding while he winds up
        const easeOut = x => 1 - Math.pow(1 - x, 3);
        const aq = clamp(exitT / STRIKE, 0, 1), lq = clamp((exitT - STRIKE) / LAUNCH, 0, 1);
        // wind-up squash -> snap into a tall stretch -> rocket up and off the top
        const squat = 0.16 * easeOut(aq) * (1 - clamp(lq * 8, 0, 1));
        const stretch = 0.3 * clamp(lq * 6, 0, 1);
        const syR = 1 - squat + stretch, sxR = 1 / Math.sqrt(syR);
        const lift = -1700 * Math.pow(lq, 2.1), spinR = -16 * lq;
        rigT = `translate(0px, ${lift}px) translate(${FEET.x}px, ${FEET.y}px) rotate(${spinR}deg) scale(${sxR}, ${syR}) translate(${-FEET.x}px, ${-FEET.y}px)`;
        if (!struck && exitT >= STRIKE) {
          struck = true;
          logo.classList.remove("shiver"); logo.classList.add("blast");
        }
        // shockwave ring off the guitar
        const st = clamp((exitT - STRIKE) / 0.75, 0, 1);
        const sr = st > 0 && st < 1 ? 40 + 1200 * easeOut(st) : 0, sw = 34 * (1 - st);
        shockInk.setAttribute("r", sr.toFixed(1)); shockInk.setAttribute("stroke-width", (sw + 10).toFixed(1));
        shockFill.setAttribute("r", sr.toFixed(1)); shockFill.setAttribute("stroke-width", sw.toFixed(1));
        rayBoost = st > 0 ? Math.sin(Math.PI * Math.min(1, st * 1.4)) : 0;
        // red sun grows to fill the screen, then the logo slams back in
        if (exitT >= IRIS_AT) {
          if (!irisFrom) {
            const r = sunDisc.getBoundingClientRect();
            irisFrom = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
            iris.hidden = false;
          }
          const iq = clamp((exitT - IRIS_AT) / IRIS_LEN, 0, 1), e = iq * iq * (3 - 2 * iq);
          /* The circle starts exactly on the sun and grows out from it, so the
             sun has to go as it passes -- otherwise its outline and halftone
             ring sit on top of the orange field. Faded rather than cut,
             because the rays reach past the circle early on. */
          // Anything the circle has already passed has to be gone, or it ghosts
          // on the orange -- the sun's outline, the rays, the ground shadow.
          // The circle overtakes them within the first fifth of its growth, so
          // they clear at that rate. The smoke is his exhaust trail and reads
          // fine against the orange, so it lingers.
          const passed = (1 - clamp(iq * 6, 0, 1)).toFixed(3);
          sunGroup.style.opacity = passed;
          rays.style.opacity = passed;
          shadow.style.opacity = passed;
          smokeGroup.style.opacity = (1 - clamp(iq * 1.8, 0, 1)).toFixed(3);
          const far = Math.hypot(Math.max(irisFrom.x, innerWidth - irisFrom.x), Math.max(irisFrom.y, innerHeight - irisFrom.y));
          iris.style.clipPath = iq >= 1 ? "none" : `circle(${(irisFrom.r + (far - irisFrom.r) * e).toFixed(1)}px at ${irisFrom.x.toFixed(1)}px ${irisFrom.y.toFixed(1)}px)`;
          if (iq >= 1 && !iris.classList.contains("on")) { iris.classList.add("on"); setTimeout(showApp, 1500); }
        }
      } else if (retT >= 0) {
        // Encore: he falls back in from above, lands hard, and jellies out of the impact
        retT += dt;
        const q = clamp(retT / ENC_DROP, 0, 1);
        const drop = -1500 * (1 - Math.pow(q, 2.2));                  // accelerates into the stage
        const a = Math.max(0, retT - ENC_DROP);
        const sq = q < 1 ? 0 : 0.3 * Math.exp(-a * 8.5) * Math.cos(a * 20);
        const syR = 1 - sq, sxR = 1 / Math.sqrt(syR);
        rigT = `translate(0px, ${drop.toFixed(1)}px) translate(${FEET.x}px, ${FEET.y}px) scale(${sxR.toFixed(4)}, ${syR.toFixed(4)}) translate(${-FEET.x}px, ${-FEET.y}px)`;
        if (q >= 1 && !retLanded) {
          retLanded = true; boost = 1.9;
          /* The encore is the payoff for locking in a round, and it used to
             be the idle loop at higher intensity -- the same thing, faster.
             He lands into the guitar spin instead. (It was the windmill until
             that move was dropped; the spin is the other whole-body gesture
             and it needs no second hand.) */
          const big = MOVES.find(m => m.name === "spin");
          if (big) { active = big; moveStart = beats; nextMoveBeat = Infinity; spinGC = null; }
        }
        const st = clamp(a / 0.55, 0, 1);
        const live = retLanded && st < 1;
        const sr = live ? 40 + 820 * ease(st) : 0, sw = live ? 24 * (1 - st) : 0;
        shockInk.setAttribute("r", sr.toFixed(1)); shockInk.setAttribute("stroke-width", (live ? sw + 8 : 0).toFixed(1));
        shockFill.setAttribute("r", sr.toFixed(1)); shockFill.setAttribute("stroke-width", sw.toFixed(1));
        rayBoost = live ? Math.sin(Math.PI * Math.min(1, st * 1.5)) : 0;
      } else if (mod.lift || mod.shift || mod.squash) {
        // Idle-time whole-body displacement: hops, travel, the crouch before
        // a hop. Same FEET anchor the launch uses, so he compresses onto the
        // stage rather than about his middle.
        const syR = 1 - mod.squash, sxR = 1 / Math.sqrt(syR);
        rigT = `translate(${mod.shift.toFixed(2)}px, ${mod.lift.toFixed(2)}px) translate(${FEET.x}px, ${FEET.y}px) scale(${sxR.toFixed(4)}, ${syR.toFixed(4)}) translate(${-FEET.x}px, ${-FEET.y}px)`;
      }
      rig.style.transform = rigT;

      const Itarget = ((shredding() ? 1.55 : 1) + boost) * mod.drive * (1 - 0.5 * bored);
      Ism += (Itarget - Ism) * Math.min(1, dt * 3); // ease intensity changes
      const I = Ism;
      const b = beats, p = b % 1;
      const hit = Math.pow((1 + Math.cos(2 * Math.PI * p)) / 2, 2); // smooth swell, peaks on the beat
      const sway = Math.sin(Math.PI * b);            // alternates direction every beat

      // Upper body: dip + squash on the beat, headbang sway between
      const dip = 6 * I * hit + mod.dip;
      const ang = 2.4 * I * sway + 1.2 * I * hit + mod.ang;
      // Squash on the beat, spring back into a little stretch; head lags the sway
      const angVel = dt > 0 ? (ang - jelly.prevAng) / dt : 0;
      jelly.prevAng = ang;
      const sTarget = I * (0.015 * Math.pow(Math.sin(Math.PI * p), 2) - 0.022 * hit); // squash on the beat, stretch on the way up
      const kTarget = clamp(0.08 * angVel, -3, 3);
      for (let t = 0; t < dt; t += 1 / 240) {
        const h = Math.min(1 / 240, dt - t);
        jelly.vs += (110 * (sTarget - jelly.s) - 6 * jelly.vs) * h;   // underdamped: overshoots into stretch
        jelly.s += jelly.vs * h;
        jelly.vk += (60 * (kTarget - jelly.k) - 10 * jelly.vk) * h;
        jelly.k += jelly.vk * h;
      }
      const sy = 1 + jelly.s, sx = 1 / Math.sqrt(sy);              // keep volume roughly constant
      const topT = `translate(${PIVOT.x}px, ${PIVOT.y + dip}px) rotate(${ang}deg) skewX(${jelly.k}deg) scale(${sx}, ${sy}) translate(${-PIVOT.x}px, ${-PIVOT.y}px)`;
      top.style.transform = topT;
      // Shades have their own heft: they chase the head on a spring and settle a beat late
      if (!shadesOff) {
        const mHead = mat(topT), want = apply(mHead, SHADES_AT);
        if (shadesS.x === null) { shadesS.x = want.x; shadesS.y = want.y; shadesS.a = ang; }
        for (let t = 0; t < dt; t += 1 / 240) {
          const hh = Math.min(1 / 240, dt - t);
          shadesS.vx += (340 * (want.x - shadesS.x) - 22 * shadesS.vx) * hh;
          shadesS.vy += (340 * (want.y - shadesS.y) - 22 * shadesS.vy) * hh;
          shadesS.x += shadesS.vx * hh; shadesS.y += shadesS.vy * hh;
          shadesS.va += (200 * (ang - shadesS.a) - 16 * shadesS.va) * hh;
          shadesS.a += shadesS.va * hh;
        }
        const local = apply(mHead.inverse(), { x: shadesS.x, y: shadesS.y });
        const HEFT = 0.55;                                   // how much of the lag shows
        const ox = clamp(HEFT * (local.x - SHADES_AT.x), -5, 5), oy = clamp(HEFT * (local.y - SHADES_AT.y), -5, 5);
        const rot = clamp(HEFT * (shadesS.a - ang), -2, 2);
        shades.style.transform = `translate(${ox.toFixed(2)}px, ${(oy + mod.slip).toFixed(2)}px) translate(${SHADES_AT.x}px, ${SHADES_AT.y}px) rotate(${rot.toFixed(2)}deg) translate(${-SHADES_AT.x}px, ${-SHADES_AT.y}px)`;
        // ...and as he clears the top of the frame they finally let go
        if (exitT >= SHADES_OFF_AT) {
          // freeze where they are in scene space, dropping the rig's squash so they don't fly off dented
          const W = mat(rigT === "none" ? "" : rigT).multiply(mHead).multiply(mat(shades.style.transform));
          const p = apply(W, SHADES_AT), deg = Math.atan2(W.b, W.a) * 180 / Math.PI;
          shades.style.transform = `translate(${(p.x - SHADES_AT.x).toFixed(2)}px, ${(p.y - SHADES_AT.y).toFixed(2)}px) translate(${SHADES_AT.x}px, ${SHADES_AT.y}px) rotate(${deg.toFixed(2)}deg) translate(${-SHADES_AT.x}px, ${-SHADES_AT.y}px)`;
          shadesFree.appendChild(shades);               // out of the head's frame, into the scene
          // he is rocketing away from them, so they get left behind and drop.
          // Only a little sideways: they fall out of the bottom of the frame
          // rather than being thrown clear of it.
          fly = { x0: p.x, y0: p.y, x: p.x, y: p.y, vx: 50 + Math.random() * 40, vy: 150, r: 0, vr: -1080 - Math.random() * 90 };
          sheen.setAttribute("opacity", 0);
          shadesOff = true;
        }
      } else {
        // Loose shades: they tumble straight out of the bottom of the frame.
        // No floor any more -- they used to clatter off the stage and flop
        // lens-down, which stopped reading once the iris moved behind the
        // scene, because they then lay on top of the orange field instead of
        // on cream. Nothing catches them now.
        fly.vy += 13000 * dt;
        fly.x += fly.vx * dt; fly.y += fly.vy * dt; fly.r += fly.vr * dt;
        shadesFree.style.transform = `translate(${(fly.x - fly.x0).toFixed(1)}px, ${(fly.y - fly.y0).toFixed(1)}px) translate(${fly.x0.toFixed(1)}px, ${fly.y0.toFixed(1)}px) rotate(${fly.r.toFixed(1)}deg) translate(${(-fly.x0).toFixed(1)}px, ${(-fly.y0).toFixed(1)}px)`;
      }
      logoPulse.style.transform = `scale(${1 + 0.012 * I * hit})`;

      // Guitar: hangs from the strap, swings opposite the body and settles
      const targetA = -0.9 * ang + 1.2 * I * Math.sin(Math.PI * b - 0.8);
      const targetY = 0.6 * dip;
      for (let t = 0; t < dt; t += 1 / 240) {
        const h = Math.min(1 / 240, dt - t);
        spring.va += (40 * (targetA - spring.a) - 7 * spring.va) * h;
        spring.a += spring.va * h;
        spring.vy += (55 * (targetY - spring.y) - 9 * spring.vy) * h;
        spring.y += spring.vy * h;
      }
      // undo the tongue's squash/skew so the guitar stays rigid, then swing it
      const unSquash = `translate(${PIVOT.x}px, ${PIVOT.y}px) scale(${1 / sx}, ${1 / sy}) skewX(${-jelly.k}deg) translate(${-PIVOT.x}px, ${-PIVOT.y}px) `;
      /* Two rotations, innermost first: the instrument turns about its own
         centre, and THEN the whole thing hangs and swings from the strap. */
      if (!mod.twirl) {
        spinGC = null;
        /* Flagged rather than compared, so the node is not re-inserted every
           idle frame -- moving an element restarts CSS animations on its
           descendants, and the ember breathes inside the rig. */
        if (guitarRaised) {
          guitarHome.parentNode.insertBefore(guitar, guitarHome);
          guitarHome.remove();
          guitarRaised = false;
        }
      } else if (!spinGC) {
        spinGC = guitarCentre();
        guitar.parentNode.insertBefore(guitarHome, guitar);   // leave a bookmark
        top.appendChild(guitar);      // in front of the cigarette and the sweat
        guitarRaised = true;
      }
      const twirlT = spinGC
        ? ` translate(0px, ${mod.twirlY.toFixed(2)}px) translate(${spinGC.x.toFixed(1)}px, ${spinGC.y.toFixed(1)}px) rotate(${mod.twirl.toFixed(2)}deg) translate(${-spinGC.x.toFixed(1)}px, ${-spinGC.y.toFixed(1)}px)`
        : "";
      guitar.style.transform = unSquash + `translate(${STRAP.x}px, ${STRAP.y + spring.y}px) rotate(${(spring.a + mod.guitar).toFixed(2)}deg) translate(${-STRAP.x}px, ${-STRAP.y}px)` + twirlT;

      // Fretting hand slides between chord shapes every two beats
      const seg = b / 2, k = Math.floor(seg), f = seg - k;
      const from = FRETS[((k - 1) % FRETS.length + FRETS.length) % FRETS.length], to = FRETS[k % FRETS.length];
      const m = Math.min(1, f / 0.45), sm = m * m * (3 - 2 * m);
      const along = (from + (to - from) * sm) * mod.fret;
      const press = 1.5 * hit * mod.fret;

      /* FINGERS COME OFF THE STRINGS TO MOVE. The hand slid as one rigid
         block before, which is what made it read as a decal rather than a
         hand -- a real fretting hand lifts, travels, and plants.
         `sm` is the slide, 0 to 1 across the first 45% of each two-beat
         segment and then held, so a sine over it rises and falls exactly
         within the move and is flat while he is parked on a chord.
         Staggered so they leave and land in order rather than as a unit, and
         scaled by mod.fret so a move that takes his hand off the neck takes
         the fingers with it. The thumb is last in document order and stays
         put: it is braced behind the neck and does not fret. */
      const liftDir = { x: -NECK_DIR.y, y: NECK_DIR.x };   // away from the strings
      for (let i = 0; i < fngrs.length; i++) {
        if (i === fngrs.length - 1) { fngrs[i].style.transform = ""; continue; }

        // the big one: off the strings to travel, back down on arrival
        const travel = 7.5 * Math.sin(Math.PI * clamp((sm - i * 0.14) / 0.72, 0, 1));

        /* AND A SMALLER ONE THAT NEVER STOPS. Driven by sm alone, the fingers
           were perfectly still between moves -- correct for a hand that is
           not going anywhere, and dead, because a hand holding a chord is
           still working: re-articulating, easing off, pressing back in.
           One hump per beat per finger, a third of a beat apart so it
           ripples across them instead of pulsing as a block, and roughly a
           third the height of the travel lift. It rides the intensity, so he
           works the chord harder when he is shredding and barely at all once
           he is bored. */
        const ph = (p + i / 3) % 1;
        const idle = 2.4 * Math.pow(Math.sin(Math.PI * ph), 2) * clamp(I, 0.35, 1.7);

        const lift = (travel + idle) * mod.fret;
        fngrs[i].style.transform = lift
          ? `translate(${(-liftDir.x * lift).toFixed(2)}px, ${(-liftDir.y * lift).toFixed(2)}px)`
          : "";
      }
      hand.style.opacity = mod.hands === 1 ? "" : mod.hands.toFixed(3);
      hand.style.transform = `translate(${(NECK_DIR.x * along - NECK_DIR.y * press).toFixed(2)}px, ${(NECK_DIR.y * along + NECK_DIR.x * press).toFixed(2)}px)`;

      // Feet: left taps every beat, right stomps on the off-beat of every other beat
      const tap = Math.pow(Math.sin(Math.PI * p), 2);
      const liftL = 9 * I * tap * mod.footL;
      const odd = Math.floor(b) % 2 === 1;
      const liftR = (odd ? 6 * I * tap : 0) * mod.footR;
      // The move's ankle offsets go on in front, so they reach leg() through
      // mL/mR below and the knees bow out of the existing slack term.
      const lT = `translate(${mod.strideL.toFixed(2)}px, ${mod.ankL.toFixed(2)}px) translate(${HEEL_L.x}px, ${HEEL_L.y}px) rotate(${liftL}deg) translate(${-HEEL_L.x}px, ${-HEEL_L.y}px)`;
      const rT = `translate(${mod.strideR.toFixed(2)}px, ${mod.ankR.toFixed(2)}px) translate(${HEEL_R.x}px, ${HEEL_R.y}px) rotate(${-liftR}deg) translate(${-HEEL_R.x}px, ${-HEEL_R.y}px)`;
      shoeL.style.transform = lT;
      shoeR.style.transform = rT;

      // Legs follow both ends
      const mTop = mat(topT), mL = mat(lT), mR = mat(rT);
      leg(legL, apply(mTop, HIP_L), apply(mL, ANK_L), -1);
      leg(legR, apply(mTop, HIP_R), apply(mR, ANK_R), 1);

      // Sweat drops fling off the head, staggered
      /* A drop leaving him: thrown, then pulled down, then SHRUNK AWAY.
         It does not fade. A fading drop dissolves on the spot and reads as
         the renderer giving up; one that shrinks to nothing reads as
         distance, and keeps its ink weight to the last frame so it stays a
         drop rather than becoming a smudge.

         Horizontal and vertical ease differently ON PURPOSE, because that
         is what makes an arc. The throw decelerates hard (ease, a cubic)
         while the sideways travel barely slows (a 1.7 power, light drag) and
         gravity builds as q*q. Ease both the same way and the path is a
         straight line with a slow end. Apexes land at q 0.34-0.43, so each
         drop visibly stops rising and starts falling while it is still big
         enough to see. */
      const GRAV = 58;
      const flick = (el, phase, dx, dy, spin) => {
        const q = ((b + phase) % 2) / 2;
        const e = ease(q);                                  // the throw, decelerating
        const side = 1 - Math.pow(1 - q, 1.7);              // sideways, light drag
        /* Size does ALL the appearing and disappearing; opacity is never
           touched. It grew from 0.7 behind an opacity fade before, which
           meant a drop arrived at seven-tenths of full size and ghosted in
           -- half one idea and half the other. Now it beads up out of
           nothing and shrinks back into it. */
        const grow = ease(clamp(q * 5, 0, 1));              // beads up
        const away = 1 - ease(clamp((q - 0.3) / 0.7, 0, 1)); // and away
        el.style.transformBox = "fill-box";
        el.style.transformOrigin = "center";
        el.style.transform = `translate(${(dx * side * I).toFixed(2)}px, ${(dy * e * I + GRAV * q * q).toFixed(2)}px) rotate(${(spin * e).toFixed(1)}deg) scale(${(grow * away).toFixed(3)})`;
        el.style.opacity = "";
      };
      /* dx/dy are an initial impulse, NOT the direction anyone sees: gravity
         turns each one over partway through, which is the whole point of the
         arc. Measure the rendered travel before trusting these numbers.

         Phases stagger the three across the two-beat window rather than
         firing them together -- 0, 2/3, 4/3 -- so they leave him in sequence.
         The teardrop's own rotation in the markup is travel-angle minus 90,
         which is what points its tail back along the flight. */
      flick(drop1, 0,     -22, -46, -25);   // left of his head, up and out
      flick(drop3, 2 / 3,  10, -50, -14);   // straight off the top of the tongue
      flick(drop2, 4 / 3,  42, -30,  30);   // right, the flattest of the three

      // Cigarette droops from his lip and flops around behind the head movement
      const cigTarget = -22 - 1.4 * ang - 7 * I * hit + mod.cig;
      for (let t = 0; t < dt; t += 1 / 240) {
        const h = Math.min(1 / 240, dt - t);
        cigSpring.v += (28 * (cigTarget - cigSpring.a) - 3.2 * cigSpring.v) * h;
        cigSpring.a += cigSpring.v * h;
      }
      const cigT = `translate(${MOUTH.x}px, ${MOUTH.y}px) rotate(${cigSpring.a}deg) translate(${-MOUTH.x}px, ${-MOUTH.y}px)`;
      cig.style.transform = cigT;

      // Smoke curls up off the tip
      const mRig = mat(rigT === "none" ? "" : rigT);
      const tip = apply(mRig.multiply(mTop).multiply(mat(cigT)), CIG_TIP);
      // rocket trail from the sneakers during blast-off
      if (exitT > STRIKE && exitT < STRIKE + LAUNCH) {
        trailClock += dt;
        while (trailClock > 0.014) {
          trailClock -= 0.014;
          for (const [m, pt] of [[mL, { x: 200, y: 718 }], [mR, { x: 470, y: 718 }]]) {
            const w = apply(mRig.multiply(m), pt);
            const ink = document.createElementNS(SVGNS, "circle"), fill = document.createElementNS(SVGNS, "circle");
            smokeInk.appendChild(ink); smokeFill.appendChild(fill);
            puffs.push({ ink, fill, x: w.x + (Math.random() - 0.5) * 30, y: w.y, age: 0, life: 1.4 + Math.random() * 0.6,
              size: 44 + Math.random() * 30, seed: Math.random() * 6.28, drift: (Math.random() - 0.5) * 50, rise: -25 });
          }
        }
      }
      if (playing) {
        puffClock += dt;
        const every = 0.075 / Math.max(0.02, mod.puff);
        while (puffClock > every) {
          puffClock -= every;
          const ink = document.createElementNS(SVGNS, "circle");
          const fill = document.createElementNS(SVGNS, "circle");
          smokeInk.appendChild(ink); smokeFill.appendChild(fill);
          puffs.push({ ink, fill, x: tip.x, y: tip.y, age: 0, life: 2.4 + Math.random() * 0.8,
            size: 18 + Math.random() * 12, seed: Math.random() * 6.28, drift: -14 - Math.random() * 16 });
        }
      }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const s = puffs[i];
        if (playing || exitT >= 0) s.age += dt;
        const q = s.age / s.life;
        if (q >= 1) { s.ink.remove(); s.fill.remove(); puffs.splice(i, 1); continue; }
        const x = s.x + s.drift * s.age + Math.sin(s.seed + s.age * 2.6) * 14 * Math.min(1, s.age);
        const y = s.y - (s.rise ?? 55) * s.age - 5 * s.age * s.age;
        const r = s.rise != null
          ? s.size * (0.55 + 0.7 * Math.sqrt(q)) * (1 - q * q * q)                // rocket exhaust: big right away
          : s.size * Math.sin(Math.PI * Math.pow(q, 0.6)) * (0.35 + q);           // cigarette: swell, then shrink away
        for (const [el, rr] of [[s.ink, r + 4.5], [s.fill, r]]) {
          el.setAttribute("cx", x.toFixed(1)); el.setAttribute("cy", y.toFixed(1));
          el.setAttribute("r", Math.max(0, rr).toFixed(1));
        }
      }

      /* The coal. .ember-glow and .ember-core both run the emberBreathe
         keyframes on OPACITY, and a running animation outranks an inline
         style, so brightness has to come from somewhere else: the glow's
         radius, which is an SVG attribute and nothing else touches. */
      emberGlow.setAttribute("r", (34 * (1 + 0.95 * mod.ember)).toFixed(1));
      emberCore.style.transform = mod.ember > .01 ? `scale(${(1 + 0.3 * mod.ember).toFixed(3)})` : "";

      // Shades glint every 4 beats
      if (!shadesOff) {
        const g = (b % 4) / 0.7;
        if (g <= 1) {
          sheen.setAttribute("opacity", Math.sin(Math.PI * g).toFixed(2));
          sheen.setAttribute("transform", `translate(${200 + 420 * g} 0)`);
        } else sheen.setAttribute("opacity", 0);
      }

      // Backdrop pulse + rays
      sunDisc.setAttribute("r", (285 * (1 + 0.015 * I * hit + 0.045 * mod.sun)).toFixed(1));
      const spin = b * 4;
      [...rays.children].forEach((l, i) => {
        const a = +l.dataset.a + spin * Math.PI / 180;
        const r0 = 352 + 6 * hit + 60 * rayBoost, r1 = r0 + (i % 2 ? 28 : 52) * (0.7 + 0.5 * I * hit + 7 * rayBoost);
        l.setAttribute("x1", (327 + Math.cos(a) * r0).toFixed(1));
        l.setAttribute("y1", (360 + Math.sin(a) * r0).toFixed(1));
        l.setAttribute("x2", (327 + Math.cos(a) * r1).toFixed(1));
        l.setAttribute("y2", (360 + Math.sin(a) * r1).toFixed(1));
      });

      // Shadow squashes with the bounce, and draws in under him when he is
      // off the ground. Without this a hop reads as the whole scene sliding up.
      // ...and it has to go WITH him when he travels: the shadow is a sibling
      // of #rig, so without this he walks out from under his own shadow.
      shadow.setAttribute("cx", (335 + mod.shift).toFixed(1));
      shadow.setAttribute("rx", ((250 + 9 * I * hit) * (1 - 0.34 * mod.air)).toFixed(1));
      shadow.setAttribute("opacity", ((0.2 + 0.06 * hit) * (1 - 0.55 * mod.air)).toFixed(3));


      rafId = requestAnimationFrame(frame);
    }

    // Controls
    function setPlaying(v) { playing = v; }
    $("scene").addEventListener("click", () => { if (exitT < 0) { poke(); if (!playing) setPlaying(true); } });

    function restartAnim(el) { el.style.animation = "none"; void el.getBoundingClientRect(); el.style.animation = ""; }

    $("enter").addEventListener("click", () => {
      if (exitT >= 0) return;
      $("enter").disabled = true;
      exitT = 0; struck = false; irisFrom = null;

      /*
       * Reduced motion: hand over with a short fade instead of the launch.
       *
       * The CSS kill-switch only reaches CSS, so none of this sequence --
       * wind-up, chord strike, shades flying off, shockwave, iris wipe -- was
       * suppressed by it: the engine drives all of that as inline transforms
       * from the rAF loop. Worse, the old code called setPlaying(true) here,
       * re-starting the idle motion that line 87 had just switched off for
       * exactly this person.
       *
       * The fade runs through the Web Animations API rather than a CSS
       * transition, because base.css would suppress the transition too.
       */
      if (reduce) {
        // The timer drives the hand-over, not the animation's onfinish: the
        // fade is cosmetic and must never be load-bearing. If the Web
        // Animations API is unavailable, throttled or the animation is
        // cancelled, onfinish may never fire -- and Enter is already disabled
        // by then, which would strand you on the splash with no way forward.
        let fade = null;
        try {
          fade = root.animate(
            [{ opacity: 1 }, { opacity: 0 }],
            { duration: 280, easing: "ease-out", fill: "forwards" },
          );
        } catch (e) { /* no WAAPI: hand over without the fade */ }
        setTimeout(() => {
          if (fade) fade.cancel();   // drop the forwards fill before .in-app takes over
          showApp();
        }, 300);
        return;
      }

      if (!playing) setPlaying(true);
      logo.classList.add("shiver");
      cta.classList.add("gone");
      // In the real app, navigate once the iris has filled the screen, e.g. location.href = "/home"
    });

    // Hand-off: stop the splash loop and open the voting page
    function showApp() {
      if (exitT < 0) return;
      running = false;
      onEnterApp();                                    // the component swaps in the voting round
      window.scrollTo(0, 0);
      iris.classList.add("out");
      setTimeout(() => { iris.hidden = true; iris.classList.remove("out", "on"); }, 500);
    }

    function restoreShades() {
      if (!shadesOff) return;
      shadesFree.style.transform = "";
      shades.style.transform = "";
      shadesHome.parent.insertBefore(shades, shadesHome.next);      // back on his face
      shadesS.x = null; shadesS.y = null; shadesS.vx = 0; shadesS.vy = 0; shadesS.va = 0;
      shadesOff = false; fly = null;
    }

    function closeEncore() {
      clearTimeout(encTimer); encTimer = null;
      if (encore.hidden) return;
      encore.classList.remove("on");
      encore.hidden = true;
      if (stage.parentNode === encore) stageHome.parent.insertBefore(stage, stageHome.next);
      retT = -1; retLanded = false;
      rig.style.transform = "none";
      shockInk.setAttribute("r", 0); shockFill.setAttribute("r", 0);
    }

    // Locking your votes in brings him back: the stage lifts out of the page, over the app.
    const encore_ = () => {
      clearTimeout(encTimer);
      restoreShades();                                 // he finds his shades on the way down
      exitT = -1; struck = false; irisFrom = null;
      shockInk.setAttribute("r", 0); shockFill.setAttribute("r", 0);
      encore.hidden = false;
      encore.appendChild(stage);
      void encore.offsetWidth;
      encore.classList.add("on");
      retT = reduce ? ENC_DROP + 2 : 0;                // reduced motion: he is simply standing there
      retLanded = reduce;
      playing = true;
      if (!running) { running = true; last = performance.now(); rafId = requestAnimationFrame(frame); }
      encTimer = setTimeout(() => {
        encore.classList.remove("on");
        encTimer = setTimeout(() => { closeEncore(); running = false; }, 420);
      }, 2500);
    };

    function resetIntro() {
      closeEncore();
      onLeaveApp();                                    // back to the splash
      exitT = -1; struck = false; irisFrom = null;
      iris.classList.remove("on"); iris.hidden = true; iris.style.clipPath = "";
      restoreShades();
      for (const el of [sunGroup, rays, shadow, smokeGroup]) el.style.opacity = "";
      logo.classList.remove("blast", "shiver");
      cta.classList.remove("gone");
      $("enter").disabled = false;
      shockInk.setAttribute("r", 0); shockFill.setAttribute("r", 0);
      root.querySelectorAll("#logo .line").forEach(restartAnim);
      restartAnim(stage); restartAnim(cta);
      if (!running) { running = true; last = performance.now(); rafId = requestAnimationFrame(frame); }
    }
    const onKey = e => {
      if (e.code === "Space" && e.target === document.body) { e.preventDefault(); setPlaying(!playing); }
    };
    window.addEventListener("keydown", onKey);

    rafId = requestAnimationFrame(frame);

    /* Fire a named move on the next beat, for checking one in isolation.
       Returns false for an unknown name rather than silently doing nothing. */
    function playMove(name) {
      const mv = MOVES.find(m => m.name === name);
      if (!mv || exitT >= 0 || retT >= 0) return false;
      if (!playing) setPlaying(true);
      active = mv; moveStart = Math.ceil(beats); nextMoveBeat = Infinity; spinGC = null;
      return true;
    }
    if (import.meta.env.DEV) {
      window.__lick = {
        play: playMove,
        moves: () => MOVES.map(m => m.name),
        mood: m => { if (MOOD[m]) mood = m; return mood; },
        state: () => ({ mood, bpm: MOOD[mood].bpm, bored: +bored.toFixed(2), shredding: shredding(), active: active && active.name,
                        beats: +beats.toFixed(1), nextMoveBeat: +nextMoveBeat.toFixed(1) }),
        /* Roll the real picker n times at a given boredom and report the
           split. The weighting was badly wrong and I had no way to see it
           without watching the splash for a minute, which is how it shipped. */
        sample: (n = 2000, at = bored) => {
          const was = bored, keep = active;
          bored = at; active = null;
          const out = {};
          for (let i = 0; i < n; i++) { const m = pickMove(); out[m.name] = (out[m.name] || 0) + 1; }
          bored = was; active = keep;
          return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, +(100 * v / n).toFixed(1) + "%"]));
        },
      };
    }

    return {
      replay: resetIntro,
      encore: encore_,
      play: playMove,
      setMood: m => { if (MOOD[m]) mood = m; },
      destroy() {
        running = false
        if (rafId) cancelAnimationFrame(rafId)
        clearTimeout(encTimer)
        window.removeEventListener("keydown", onKey)
      },
    }
  }

  onMounted(() => { api = boot(rootRef.value) })
  onBeforeUnmount(() => { api && api.destroy(); api = null })

  // stable handles the component can call before/after boot without guarding
  return {
    replay: () => api && api.replay(),
    encore: () => api && api.encore(),
    play: name => !!api && api.play(name),
    setMood: m => { api && api.setMood(m) },
  }
}
