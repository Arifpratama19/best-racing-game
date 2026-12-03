# Coral Coast Grand Prix

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/b/b/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Arifpratama19/best-racing-game/rank.svg)](https://make.fun/b/b/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Arifpratama19/best-racing-game/reward.svg)](https://make.fun/b/b/best-racing-game-20261202-2000)

A 2D top-down arcade racer on a coastal island circuit. Race 3 laps against
three AI rivals — Marina, Kai and Sable — around a track with a tight
hairpin, fast S-curves and cyan boost pads. Brake early for the corners,
drift with SPACE to hold your line, and beat the field to the checkered flag.

## How to play

- **Goal:** finish 3 laps first. Your lap, speed, position and lap times are
  always on screen, with a live minimap showing every car.
- **Corners reward braking early:** grip falls off at high speed in a turn,
  so lift or brake before the hairpin and the S-curves.
- **Drift:** hold SPACE while steering at speed to slide through corners —
  you leave skid marks and smoke, and keep more speed than braking.
- **Boost pads:** cyan chevrons on the road give a 1.6 s surge. There are
  three per lap — after the hairpin, on the north straight, and on the run
  home.
- **AI rivals** each drive with different top speed, acceleration and grip,
  and rubber-band to keep the pack close for the whole race.

## Controls

- **Arrows / WASD** — drive (up accelerate, down brake/reverse, left/right steer)
- **SPACE** — drift
- **Enter** — start the race
- **P** — pause · **R** — restart · **M** — mute

All art is drawn in code and all sounds (engine, skid, countdown, finish
fanfare) are synthesized with WebAudio. No libraries, no network.

## Play locally

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` via any static
server. Staged screenshots are reproducible with `?shot=start|race|drift|finish`.

Bounty: https://make.fun/bounty/best-racing-game-20261202-2000
