import { onMounted, onBeforeUnmount } from 'vue'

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
export function useSplashStage(rootRef, { onEnterApp, onLeaveApp }) {
  let api = null

  function boot(root) {
    let rafId = null

    const $ = id => root.querySelector("#" + id);
    const SVGNS = "http://www.w3.org/2000/svg";
    const guitar = $("guitar"), hand = $("hand");
    const top = $("top"), shoeL = $("shoeL"), shoeR = $("shoeR");
    const legL = $("legL"), legR = $("legR");
    const drop1 = $("drop1"), drop2 = $("drop2"), cig = $("cig");
    const smokeInk = $("smokeInk"), smokeFill = $("smokeFill");
    const sheen = $("sheen"), shadow = $("shadow"), sunDisc = $("sunDisc");
    const rays = $("rays"), notesLayer = $("notes");
    const sunGroup = $("sun"), smokeGroup = $("smoke");
    const logoPulse = $("logoPulse");
    const rig = $("rig"), logo = $("logo"), cta = root.querySelector(".cta");
    const stage = root.querySelector(".stage"), encore = $("encore");
    const stageHome = { parent: stage.parentNode, next: stage.nextSibling };
    const shockInk = $("shockInk"), shockFill = $("shockFill"), iris = $("iris");
    const FEET = { x: 335, y: 736 };                 // launch pad: rig squashes/stretches from here
    const STRIKE = 0.45, LAUNCH = 0.9, IRIS_AT = 1.05, IRIS_LEN = 0.6;
    const SHADES_OFF_AT = 0.95;                      // he's high and nearly gone; iris fires at 1.05
    const SHADES_AT = { x: 265, y: 318 };
    const shadesS = { x: null, y: null, vx: 0, vy: 0, a: 0, va: 0 };
    const shades = $("shades"), shadesFree = $("shadesFree");
    const shadesHome = { parent: shades.parentNode, next: shades.nextSibling };
    const SHADES_FLOOR = 688;                        // stage level, for the shades' centre
    let shadesOff = false, fly = null;
    let exitT = -1, struck = false, irisFrom = null, trailClock = 0;
    const ENC_DROP = 0.55;                           // how long he takes to fall back onto the stage
    let retT = -1, retLanded = false, encTimer = null;
    logoPulse.style.transformBox = "fill-box"; logoPulse.style.transformOrigin = "center";

    // Rig points (source-art pixel space)
    const PIVOT = { x: 310, y: 622 };               // waist: upper body rocks around this
    const HIP_L = { x: 246, y: 606 }, HIP_R = { x: 371, y: 606 };
    const ANK_L = { x: 245, y: 652 }, ANK_R = { x: 372, y: 652 };
    const HEEL_L = { x: 282, y: 728 }, HEEL_R = { x: 348, y: 728 };
    const MOUTH = { x: 141, y: 394 };               // cigarette hangs from here
    const CIG_TIP = { x: 3, y: 392 };                // lit end
    const cigSpring = { a: -20, v: 0 };
    const puffs = [];
    let puffClock = 0;
    const REST_LEN = 46;
    const STRAP = { x: 300, y: 500 };                // guitar swings around here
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

    let bpm = 120, playing = true, shred = false, boost = 0;
    let beats = 0, last = performance.now();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) setPlaying(false);

    const ease = p => 1 - Math.pow(1 - p, 3);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    function mat(t) { return new DOMMatrix(t); }
    function apply(m, p) { const r = m.transformPoint(new DOMPoint(p.x, p.y)); return { x: r.x, y: r.y }; }

    function leg(path, hip, ank, side) {
      const dx = ank.x - hip.x, dy = ank.y - hip.y;
      const len = Math.hypot(dx, dy);
      const slack = Math.max(0, REST_LEN - len) * 1.6 + 2;   // squashed legs bow out (knees!)
      const mx = (hip.x + ank.x) / 2 + side * slack;
      const my = (hip.y + ank.y) / 2;
      path.setAttribute("d", `M${hip.x.toFixed(1)} ${hip.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ank.x.toFixed(1)} ${ank.y.toFixed(1)}`);
    }

    // Music notes pool
    const notes = [];
    let lastNoteBeat = -1;
    function spawnNote(b) {
      const g = document.createElementNS(SVGNS, "use");
      g.setAttribute("href", Math.random() < 0.5 ? "#note1" : "#note2");
      g.setAttribute("width", "70"); g.setAttribute("height", "90");
      notesLayer.appendChild(g);
      const left = Math.random() < 0.6;
      notes.push({
        el: g, born: b,
        x: left ? 40 + Math.random() * 60 : 560 + Math.random() * 60,
        y: left ? 470 + Math.random() * 40 : 380 + Math.random() * 30,
        vx: left ? -40 - Math.random() * 50 : 30 + Math.random() * 50,
        rot: (Math.random() - 0.5) * 30,
        life: 3 + Math.random()
      });
    }

    let running = true;
    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (playing) beats += dt * bpm / 60;
      boost = Math.max(0, boost - dt * 0.5);

      let rigT = "none", rayBoost = 0;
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
        if (q >= 1 && !retLanded) { retLanded = true; boost = 1.9; }
        const st = clamp(a / 0.55, 0, 1);
        const live = retLanded && st < 1;
        const sr = live ? 40 + 820 * ease(st) : 0, sw = live ? 24 * (1 - st) : 0;
        shockInk.setAttribute("r", sr.toFixed(1)); shockInk.setAttribute("stroke-width", (live ? sw + 8 : 0).toFixed(1));
        shockFill.setAttribute("r", sr.toFixed(1)); shockFill.setAttribute("stroke-width", sw.toFixed(1));
        rayBoost = live ? Math.sin(Math.PI * Math.min(1, st * 1.5)) : 0;
      }
      rig.style.transform = rigT;

      const Itarget = (shred ? 1.6 : 1) + boost;
      Ism += (Itarget - Ism) * Math.min(1, dt * 3); // ease intensity changes
      const I = Ism;
      const b = beats, p = b % 1;
      const hit = Math.pow((1 + Math.cos(2 * Math.PI * p)) / 2, 2); // smooth swell, peaks on the beat
      const sway = Math.sin(Math.PI * b);            // alternates direction every beat

      // Upper body: dip + squash on the beat, headbang sway between
      const dip = 6 * I * hit;
      const ang = 2.4 * I * sway + 1.2 * I * hit;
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
        shades.style.transform = `translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px) translate(${SHADES_AT.x}px, ${SHADES_AT.y}px) rotate(${rot.toFixed(2)}deg) translate(${-SHADES_AT.x}px, ${-SHADES_AT.y}px)`;
        // ...and as he clears the top of the frame they finally let go
        if (exitT >= SHADES_OFF_AT) {
          // freeze where they are in scene space, dropping the rig's squash so they don't fly off dented
          const W = mat(rigT === "none" ? "" : rigT).multiply(mHead).multiply(mat(shades.style.transform));
          const p = apply(W, SHADES_AT), deg = Math.atan2(W.b, W.a) * 180 / Math.PI;
          shades.style.transform = `translate(${(p.x - SHADES_AT.x).toFixed(2)}px, ${(p.y - SHADES_AT.y).toFixed(2)}px) translate(${SHADES_AT.x}px, ${SHADES_AT.y}px) rotate(${deg.toFixed(2)}deg) translate(${-SHADES_AT.x}px, ${-SHADES_AT.y}px)`;
          shadesFree.appendChild(shades);               // out of the head's frame, into the scene
          // he is rocketing away from them, so they get left behind and whip straight back down
          fly = { x0: p.x, y0: p.y, x: p.x, y: p.y, vx: 180 + Math.random() * 70, vy: 150, r: 0, vr: -1080 - Math.random() * 90 };
          sheen.setAttribute("opacity", 0);
          shadesOff = true;
        }
      } else {
        // Loose shades: tumble through the air, clatter off the stage, flop onto one lens
        fly.vy += 13000 * dt;
        fly.x += fly.vx * dt; fly.y += fly.vy * dt; fly.r += fly.vr * dt;
        if (fly.y >= SHADES_FLOOR) {
          fly.y = SHADES_FLOOR;
          if (fly.vy > 150) { fly.vy *= -0.15; fly.vx *= 0.55; fly.vr *= 0.3; }   // one scrappy bounce
          else {
            fly.vy = 0; fly.vr = 0; fly.vx *= Math.pow(0.015, dt);                // scrape to a stop
            const flat = Math.round((fly.r + 9) / 360) * 360 - 9;                 // nearest lens-down
            fly.r += (flat - fly.r) * Math.min(1, dt * 14);                       // flop the last bit
          }
        }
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
      guitar.style.transform = unSquash + `translate(${STRAP.x}px, ${STRAP.y + spring.y}px) rotate(${spring.a}deg) translate(${-STRAP.x}px, ${-STRAP.y}px)`;

      // Fretting hand slides between chord shapes every two beats
      const seg = b / 2, k = Math.floor(seg), f = seg - k;
      const from = FRETS[((k - 1) % FRETS.length + FRETS.length) % FRETS.length], to = FRETS[k % FRETS.length];
      const m = Math.min(1, f / 0.45), sm = m * m * (3 - 2 * m);
      const along = from + (to - from) * sm;
      const press = 1.5 * hit;
      hand.style.transform = `translate(${(NECK_DIR.x * along - NECK_DIR.y * press).toFixed(2)}px, ${(NECK_DIR.y * along + NECK_DIR.x * press).toFixed(2)}px)`;

      // Feet: left taps every beat, right stomps on the off-beat of every other beat
      const liftL = 9 * I * Math.pow(Math.sin(Math.PI * p), 2);
      const odd = Math.floor(b) % 2 === 1;
      const liftR = odd ? 6 * I * Math.pow(Math.sin(Math.PI * p), 2) : 0;
      const lT = `translate(${HEEL_L.x}px, ${HEEL_L.y}px) rotate(${liftL}deg) translate(${-HEEL_L.x}px, ${-HEEL_L.y}px)`;
      const rT = `translate(${HEEL_R.x}px, ${HEEL_R.y}px) rotate(${-liftR}deg) translate(${-HEEL_R.x}px, ${-HEEL_R.y}px)`;
      shoeL.style.transform = lT;
      shoeR.style.transform = rT;

      // Legs follow both ends
      const mTop = mat(topT), mL = mat(lT), mR = mat(rT);
      leg(legL, apply(mTop, HIP_L), apply(mL, ANK_L), -1);
      leg(legR, apply(mTop, HIP_R), apply(mR, ANK_R), 1);

      // Sweat drops fling off the head, staggered
      const flick = (el, phase, dx, dy, spin) => {
        const q = ((b + phase) % 2) / 2;
        const e = ease(q);
        const o = q < 0.12 ? q / 0.12 : clamp(1 - (q - 0.45) / 0.55, 0, 1);
        const s = 0.7 + 0.3 * ease(clamp(q * 4, 0, 1));
        el.style.transformBox = "fill-box";
        el.style.transformOrigin = "center";
        el.style.transform = `translate(${dx * e * I}px, ${dy * e * I + 30 * q * q}px) rotate(${spin * e}deg) scale(${s})`;
        el.style.opacity = o;
      };
      flick(drop1, 0, -22, -46, -25);
      flick(drop2, 1, 42, -30, 30);

      // Cigarette droops from his lip and flops around behind the head movement
      const cigTarget = -22 - 1.4 * ang - 7 * I * hit;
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
        while (puffClock > 0.075) {
          puffClock -= 0.075;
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

      // Shades glint every 4 beats
      if (!shadesOff) {
        const g = (b % 4) / 0.7;
        if (g <= 1) {
          sheen.setAttribute("opacity", Math.sin(Math.PI * g).toFixed(2));
          sheen.setAttribute("transform", `translate(${200 + 420 * g} 0)`);
        } else sheen.setAttribute("opacity", 0);
      }

      // Backdrop pulse + rays
      sunDisc.setAttribute("r", (285 * (1 + 0.015 * I * hit)).toFixed(1));
      const spin = b * 4;
      [...rays.children].forEach((l, i) => {
        const a = +l.dataset.a + spin * Math.PI / 180;
        const r0 = 352 + 6 * hit + 60 * rayBoost, r1 = r0 + (i % 2 ? 28 : 52) * (0.7 + 0.5 * I * hit + 7 * rayBoost);
        l.setAttribute("x1", (327 + Math.cos(a) * r0).toFixed(1));
        l.setAttribute("y1", (360 + Math.sin(a) * r0).toFixed(1));
        l.setAttribute("x2", (327 + Math.cos(a) * r1).toFixed(1));
        l.setAttribute("y2", (360 + Math.sin(a) * r1).toFixed(1));
      });

      // Shadow squashes with the bounce
      shadow.setAttribute("rx", (250 + 9 * I * hit).toFixed(1));
      shadow.setAttribute("opacity", (0.2 + 0.06 * hit).toFixed(3));

      // Notes
      if (playing && Math.floor(b) !== lastNoteBeat) {
        lastNoteBeat = Math.floor(b);
      
      }
      for (let i = notes.length - 1; i >= 0; i--) {
        const n = notes[i];
        const age = (b - n.born) / n.life;
        if (age >= 1 || age < 0) { n.el.remove(); notes.splice(i, 1); continue; }
        const x = n.x + n.vx * age * 2.2 + Math.sin(age * 9) * 10;
        const y = n.y - age * 260;
        const s = 0.9 + 0.45 * ease(clamp(age * 5, 0, 1));
        const o = age < 0.1 ? age / 0.1 : 1 - Math.max(0, (age - 0.6) / 0.4);
        n.el.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(n.rot + Math.sin(age * 7) * 12).toFixed(1)}) scale(${s.toFixed(3)}) translate(-35 -45)`);
        n.el.setAttribute("opacity", o.toFixed(2));
      }

      rafId = requestAnimationFrame(frame);
    }

    // Controls
    function setPlaying(v) { playing = v; }
    $("scene").addEventListener("click", () => { if (exitT < 0) { boost = 1; if (!playing) setPlaying(true); } });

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

    return {
      replay: resetIntro,
      encore: encore_,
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
  }
}
