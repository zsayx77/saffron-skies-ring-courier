# Saffron Skies — Ring Courier of the Ember Vale

A complete, original flight game that plays offline in a desktop browser
from its own static files. You are the valley's mail pilot: take off north
on runway 36 in the little saffron courier plane SV-7, thread every brass
ring in order, mind your fuel and your airframe, and bring her home to a
gentle landing.

Entered in make.fun's **best-flight-game-20261220-1200** bounty
("Make the best flight game", $100 pot).

## Play

Serve the `game/` folder with any static file server and open it in a
desktop browser, for example:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

No network requests, no build step, no dependencies — every script and
style the game loads lives under `game/`.

## The sorties

1. **Dawn Post** — six rings on the morning round, gentle air.
2. **Lake Mail** — low over the water, through the town gate, crosswind,
   less fuel.
3. **Storm Ledger** — dusk, gusting wind, nine rings, a short tank.

Each sortie scores rings, dead-centre bonuses, landing quality, time
against par, fuel to spare and damage taken, with a courier medal at the
end. Crash, splash or belly-flop and the vale keeps the plane (the mail,
miraculously, is fine).

## Controls

| Keys | Action |
| --- | --- |
| W / S or mouse wheel | throttle up / down |
| Arrow keys or A / D | pitch and bank (hold mouse to steer) |
| Q / E | rudder |
| B or Space | brake / air brake |
| G | landing gear |
| F | flaps (slower stall, steadier landing) |
| C | chase / cockpit camera |
| P · R · M | pause · restart sortie · mute |
| 1 2 3 · Enter | pick a sortie · take off |

The HUD carries an airspeed tape, altitude tape, climb rate, heading
compass, artificial horizon, throttle/fuel/damage gauges, gear and flap
lamps, a minimap with every ring, and a bearing arrow to the next ring.
Stall, low-fuel, engine-out, gear-up and pull-up warnings flash when the
sky gets ideas.

## Source layout

- `game/index.html` + `game/css/style.css` — page shell
- `game/js/main.js` — states, sortie logic, camera, scoring
- `game/js/flight.js` — flight model: lift, stall, fuel, damage, landings
- `game/js/world.js` — the Ember Vale heightfield, runway, town, trees
- `game/js/render.js` — painter's-order terrain, rings, clouds, shadow
- `game/js/aircraft.js` — the courier plane and cockpit frame
- `game/js/hud.js` — tapes, compass, gauges, minimap, warnings
- `game/js/screens.js` — title, mission cards, pause, results, crash
- `game/js/missions.js` — the three sorties and their skies
- `game/js/input.js`, `game/js/audio.js` — controls and synthesised sound
- `main.ts` — hand-in: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`

A photo mode (`game/index.html?shot=cover|cockpit|rings|landing|menu`)
frames a frozen moment of a real sortie — that is how the entry
screenshots were taken.

## License

MIT — see `LICENSE`.
