# Harada Mandala — JC Davis Planet Portfolio (planet.html preview)

Center goal (Cameron's words, Dec 9): "upgrade my portfolio site to be
something amazing like this" + "make it more uniquely me first then yes"
— drivable 3D tiny-planet portfolio for jcamd.com, preview route only,
merge/deploy only on his later word.

## Objectives → tasks

### O1. Planet world (Texas miniature, drafting-board × storybook)
- [x] Low-poly sphere planet, vertex-color land/coast, ocean cap w/ tide
- [x] Height-field bumps (Lab hill-climb hill), props oriented to normal
- [x] Day sky paper-cream / night-board dark, N toggle, stars at night
- [x] Spawn plaza: voxel JC DAVIS letters (project colors), mandala disc,
      wooden signpost with zone arrows

### O2. Vehicle + Scout + driving feel
- [x] Buggy on sphere surface: WASD/arrows, steer, boost+sparkles,
      jump, reset; chase camera; intro orbit → click-to-start dive
- [x] Scout low-poly orange tabby riding shotgun, paw-wave on zone enter
- [x] H horn = WebAudio synth meow (no audio files)

### O3. Seven real zones with cards + real links
- [x] Factory (robots stamping, gauge) → github.com/jcdavis131/dottie
- [x] Court (court lines, hoop, bumpable ball, score sparkle) → hoops.dumbmodel.com
- [x] Bay (dock, drive-in water, tide, fishing rings) → dumbmodel.com
- [x] Observatory (dome, telescope, paper stars) → eye.jcamd.com
- [x] Lab (greenhouse growing model, hill + verifier sign) → github.com/jcdavis131
- [x] Journey (7 state milestone signs, no invented years)
- [x] Firm (alamost office, contact card) → alamost.com
- [x] Info card per zone, typewriter text; bump billboard / card button opens link

### O4. HUD, mobile, fallback
- [x] 40px HUD bar: name, classic-site link, day/night, help, reset
- [x] Touch joystick + boost/jump/horn buttons on coarse pointers
- [x] No-WebGL / CDN-failure / noscript fallback panel with classic link
- [x] Identity: "JC Davis" only; bio line verbatim; no invented projects/metrics

### O5. Verify + ship preview (no merge)
- [x] Headless Chrome: spawn + zone screenshots, console clean, FPS
- [x] Drive/key/joystick/fallback checks scripted
- [x] git diff proves index.html untouched
- [x] Commit on scout/planet-portfolio, push, PR (do not merge)

## Notes / deviations
- Brief said jsdelivr; site CSP (vercel.json) allows script-src unpkg
  only, so three@0.160.0 loads from unpkg (pinned) — zero config change.
- Existing index.html untouched; planet is planet.html preview route.
