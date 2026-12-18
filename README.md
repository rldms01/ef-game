# Orbit Crew

A whole-class, cooperative "talk-it-out" space station game for **one projected iPad**, built for a 6th grade executive functioning class.

The class sees Aurora Station on the projector. One student, **Mission Control**, sits facing the back wall with the printed **Flight Manual** and can't see the screen. Only the **Comms Officer** talks to Mission Control, and only the **Astronaut** touches the iPad. Every round has a Briefing (plan and predict), a Repair (fix the station before the power runs out) and a Debrief (reflect and pick a strategy).

- Game plan and classroom design: [docs/GAME_PLAN.md](docs/GAME_PLAN.md)

## What's in this version (Phase 1: playable core)

- Round flow: Crew roles → Pre-Flight Briefing → Repair → Debrief
- Two station systems: **Power Cells** (Plan It) and **Docking Clamp** (Stop & Think)
- Teacher Settings (optional PIN): round length 5–10 minutes, stage, systems, spark cost, Holds, hints, spoken power, bright/dark room display, Crew Roster with role rotation, Mission Codes to replay a station
- Call a Hold: a whole-class breathing pause
- Print Materials: Flight Manual v1, role cards, crew signal cards, strategy cards
- Everything is stored on the iPad only. No accounts, no data leaves the device.

## Using it in class

1. Open the game's web address in Safari on the iPad, then **Share ➜ Add to Home Screen**.
2. Mirror the iPad to the projector (AirPlay to an Apple TV, or a USB-C/Lightning-to-HDMI adapter). Turn on speakers so Mission Control hears the power announcements.
3. On a laptop, open **Print Materials** from the title screen and print the Flight Manual (black and white is fine).
4. In **Teacher Settings**, type your class list into the Crew Roster and turn on "Show each round's crew".

**Teacher pause:** during a round, press and hold Pip (the robot, top left) for one second.

## For developers

```bash
npm install
npm run dev      # local server (add the shown network address on the iPad)
npm test         # rule and roster tests
npm run build    # production build in dist/
```

The rules of each system live in one place (`src/systems/*.ts`) and are used by both the game and the printed Flight Manual, so the two never disagree.

Hosting: `.github/workflows/deploy.yml` publishes to GitHub Pages on every push to `main` (turn it on once in Settings ➜ Pages ➜ Source: GitHub Actions).
