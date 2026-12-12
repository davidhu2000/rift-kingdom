# Riftline · The Fracture War

An original browser RTS about two armies fighting over the memories of a drowned city. Build an industrial base, keep its power grid online, and coordinate ground, air and naval forces in real time.

[**Play Riftline in your browser**](https://davidhu.io/riftline/) · [Download the offline game](https://github.com/davidhu2000/riftline/releases/latest/download/Riftline.html) · [Download the LAN edition](https://github.com/davidhu2000/riftline/releases/latest/download/Riftline-LAN.zip)

**From a checkout, open [index.html](index.html) directly.** No build, account or network connection is required for solo play. The [Releases page](https://github.com/davidhu2000/riftline/releases) has packaged builds. Download `Riftline.html` and open the downloaded file in a desktop browser.

![Aster cruisers and aircraft under fire at Azure Strait](docs/azure-strait.jpg)

## Choose your first battle

- **Training** walks you through eight steps, from moving a scout to funding and commanding a small army.
- **Campaign** opens with *Dead Air* for the Aster Union or *Ash Dividend* for the Ember Directorate. Each story has four operations. Completing one unlocks the next in that story. Every mission has a bonus objective.
- **Skirmish** lets you choose one of eight battlefields, starting forces, credits and rules. Try *Twin Crossing* on Standard for a ground battle. Open **Army setup** to move starting positions and set each computer commander's difficulty and strategy.
- **Multiplayer** supports two to four people. Host a 1v1, 2v2, free-for-all or two-player cooperative operation. Computer players fill open army slots.
- **War room** holds local saves, the last four replays, your service record, twelve commendations and campaign bests.

![Second Sunrise, the fourth Aster operation](docs/second-sunrise.jpg)

## How to win

| Mode | Objective |
| --- | --- |
| Conquest | Destroy every enemy headquarters. A deployed Pioneer or Foundry gives its owner another base. |
| Grid control | Capture uplinks with engineers. The first alliance to 300 signal points wins. |
| Annihilation | Eliminate enemy production bases, economic buildings and mobile constructors. Standalone defenses and captured neutral sites do not count. |
| Last stand | Keep an allied headquarters alive through ten waves. Play alone or with a human or computer ally. |
| Colossus raid | Break two shield pylons, then defeat a moving boss before its core overloads. Play alone or with an ally. |

For a quick raid, choose **Beacon Atoll → Colossus raid → Fortress → 16,000 credits**. The Tidemother appears here and at Azure Strait. Build Skyguards near your shore before sending the fleet out. The other six maps host the Hollow Crown. Click the objective to find your next target and move out of the marked danger zones.

In co-op, losing a headquarters leaves your remaining forces under your command while your partner still has a headquarters. If you lose every unit and building, the battle overview opens and you can follow your partner through allied vision. You still share their victory. Choosing **Withdraw army** forfeits your own result.

![The Tidemother and its two connected shield pylons on Beacon Atoll](docs/tidemother.jpg)

## Build and command

The **Aster Union** favors speed, regenerating shields and paired Slipgates. The **Ember Directorate** favors armor, damage and recycling wrecks at a Scrapworks. Each faction has three commanders with a passive advantage and an exclusive unit. The **Field manual** explains all 24 unit types, 15 constructible structures and six research projects.

- **Economy** starts with a Power Plant and a Refinery close to gold crystals. The included harvester delivers 320 credits per full load before upgrades. Engineers can claim pumps for passive income and depots for repairs and expansion.
- **Production** runs in parallel across buildings. Select a producer to place a rally point or make it primary. Shift-click a unit card to queue up to five. Click a queued order to cancel it for a refund.
- **Terrain** matters. Garrison buildings, rebuild a broken bridge with an engineer, ferry ground troops across a strait, or send a dropship over a blocked route. Stealth units can slip past patrols. Detectors and recon sweeps reveal them.
- **Tactical pause** freezes the solo simulation while you plan. Press **K** or click the clock, give orders to several groups, undo a step or clear the plan, then press **Enter** to execute. The pause menu also offers this mode.

![The Aster base and production queues at Twin Crossing](docs/twin-crossing.jpg)

### Controls

| Action | Input |
| --- | --- |
| Select, add, select same type | Click or box drag, Shift, double-click |
| Issue a contextual order, queue a waypoint | Click or right-click a target, hold Shift to queue |
| Move, attack move, change formation | M, Shift + A, Q. After M or Shift + A, drag to set facing and match the slowest unit's pace. |
| Patrol, guard, stop, hold position, seek | R, Shift + D, Shift + S, G, E |
| Deploy, unload | V, U |
| Select army, next idle unit, next harvester | F, I, J |
| Select matching types map-wide, cycle idle producers | Shift + W, O |
| Set, recall, center a group | Ctrl + 1–9, 1–9, press the number twice |
| Add selection to group, add group to selection | Ctrl + Shift + 1–9, Shift + 1–9 |
| Set camera bookmark, recall view, last alert | Shift + F1–F4, F1–F4, L |
| Pan | WASD, arrows, right or middle drag, Space + drag, minimap |
| Command from the minimap | Right-click a target, or press Shift + A then click for attack move |
| Zoom, overview, focus selection, home | Wheel or + / −, Tab, Space, H |
| Construction, personnel, research | B, T, Y |
| Recon, squad drop, field, strategic power | Z, X, C, N |
| Ping or request allied computer support | Alt + click the map |
| Tactical pause, undo, execute | K, Ctrl or ⌘ + Z, Enter |
| Quick save, quick load, hide interface | F5, F9, F8 |
| Chat, cancel, pause menu, field manual | Enter, Esc, P, ? |
| Show multiplayer roster and connection | Backtick or the signal bars |

On touchscreens, tap a unit then a target. Drag to pan, pinch to zoom, or hold briefly and drag to select a group. Tap a production tab to open its tray.

## Play online with friends

1. Open [Riftline online](https://riftline-rooms.davidhu.workers.dev/) and select **Multiplayer → Online**. Enter a commander name.
2. Choose **Host match**, set the battlefield and rules, then select **Create room**. Copy the invite link and send it to friends. They can play on a different network.
3. Each friend opens the link, enters a name and selects **Join**. They can also paste the link or type the six-character code in the Online menu.
4. Pick a seat, faction, commander and **Your color**. Locks mark colors other players have taken. Computers automatically use the remaining colors. Once everyone is ready, the host selects **Start battle**.

If a friend cannot find the room, check the label above the host's invite. **Online · Room code** works across devices. If the lobby says **Same browser** and the host is alone, select **Take room online** to keep the code and match settings. If that button is missing, open the latest web game and create a new Online room.

Duels and cooperative operations have two seats. Team battles and free-for-alls have four. Anyone with the code can join until launch, so share it privately. No accounts or public matchmaking. Room chat goes to everyone in the match.

Keep the tab open. If you see **Retrying** or **Waiting for host**, leave the game running. The browser retries for up to 28 seconds and the server holds disconnected seats for 30 seconds. Closing or reloading the tab gives up that seat. A computer takes over when a player leaves. If the host drops out, another player becomes host after the reconnect window. Press backtick or click the signal bars to see the roster and your round-trip time to the room.

The host's browser runs the clock and orders. A Cloudflare Worker routes WebSocket traffic through one Durable Object per room. Players simulate the battle locally from the same seed and commands. Play with people you trust. The host can influence the simulation.

To recover from server restarts, the room temporarily saves seat credentials and a bounded history of setup changes and orders. Chat text and routine clock updates stay out of the saved history. The room deletes its recovery data when the last seat leaves or expires. Active rooms can defer Worker updates for up to two hours.

## Play on a trusted local network

Download and extract `Riftline-LAN.zip` from [Releases](https://github.com/davidhu2000/riftline/releases). On one computer with Node.js installed, run `node server.mjs` in the extracted folder. Alternatively, from a source checkout run `node export.mjs` and then `node server.mjs`.

1. Open the address printed for this computer. Choose **Multiplayer → Host match**.
2. Share the room link with players on the same network, or give them the network address and six-character room code.
3. Pick commanders and seats, then start the match. Keep the Node process running. Press Ctrl+C when everyone is done.

The relay uses HTTP and in-memory rooms. Keep it on a trusted network. It has no account system or public matchmaking. The menu leaves a live match running. After a brief connection drop, the relay sends missed orders when you reconnect. If a player leaves or stays offline, a computer takes over. If the hosting browser leaves, a remaining player can take over hosting. The Node process must stay up.

For two tabs on one device, choose **Multiplayer → Same browser**, host a match and select **Open another tab**. The offline file also connects windows where the browser allows local-file BroadcastChannel access.

## Maps, saves and replays

Open **Edit map** in Skirmish or Host match. Move starting positions, resources and neutral sites, paint groves or ridges, and use the mirror tool for symmetry. Save up to sixteen layouts in the browser or export a `.riftline.json` file to share. The workshop checks space and routes before deployment.

Three manual slots, a quick save and an optional once-a-minute autosave live in browser storage. Changing browser, profile, address or local file location may separate your saves. Replays record orders, including multiplayer host changes. Scrub the timeline, switch viewpoints or toggle the eye to reveal the entire map. The battle report lets you compare units, credits mined and losses inflicted over time.

## Source and packaging

The simulation runs at 20 ticks per second. Canvas 2D renders the map, animated effects and original 3D models for vehicles, aircraft and ships. Web Audio generates four adaptive tracks, environmental sound and effects. The game includes 165 recorded synthetic voice cues. See [art, audio and font credits](ART.md).

- [game.js](game.js), [combat.js](combat.js) and [map.js](map.js) own the deterministic simulation, orders and navigation.
- [theater.js](theater.js), [campaign.js](campaign.js), [raids.js](raids.js) and [commanders.js](commanders.js) define missions, bosses and computer players.
- [view.js](view.js) renders the battlefield with [3D models](models.js) for [rovers](rovers.js), [aircraft](flight.js), [rotorcraft](rotorcraft.js), [ships](fleet.js) and [destruction effects](battlefx.js). [app.js](app.js) runs the game loop, saves and replays.
- [link.js](link.js) handles multiplayer. [online.js](online.js) connects to the [Cloudflare room server](worker/index.js), and [protocol.js](protocol.js) checks incoming game data. [server.mjs](server.mjs) serves the LAN edition.

Run `node export.mjs` from the repository root to create `dist/Riftline.html`. FFmpeg is optional. If available, it compresses the artwork to WebP. Otherwise the exporter embeds the original PNGs. The game and LAN relay need no npm dependencies.

Run `node export.mjs --web` to build a static site in `dist/web/` with separately cached artwork, audio and fonts.

### Publish the game

[Build and deploy Riftline](.github/workflows/deploy.yml) builds the game and checks the Worker bundle on pull requests. Every push to `main`, including a merge, deploys the Worker and web build to Cloudflare, then publishes the same build to [GitHub Pages](https://davidhu.io/riftline/). To redeploy, choose **Actions → Build and deploy Riftline → Run workflow** on `main`.

GitHub Pages uses **GitHub Actions** as its source. The `github-pages` environment allows deployments from `main` only. Keep `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in that environment's secrets.

### Run the online edition locally

After building the web edition, run `npx wrangler@4 dev --local --assets dist/web --port 8787`. Open `http://127.0.0.1:8787/` in separate browser profiles. The local build connects to Wrangler on this computer.

For the hosted game, deploy the same build with `npx wrangler@4 deploy --assets dist/web` from an authenticated Cloudflare account. To use a different domain, update the allowed hosts in `online.js` and the origin list in `worker/index.js`. Credentials stay outside the game and repository.
