# Rift Kingdom

[**Play Rift Kingdom in your browser**](https://davidhu.io/rift-kingdom/) · [Cloudflare mirror](https://rift-kingdom.davidhu.workers.dev/) · [Local network setup](#play-on-a-trusted-local-network)

Shen Zhao built orbital colonies for the Meridian Combine until it cut power to a town that missed a payment. Now he runs Shanhe Works out of a borrowed tug. His first call comes from Yunxi. Meridian has turned the orbital mirrors away from the sun, frost is forming on the clinic windows, and Zhao still knows how to catch the light.

**Rift Kingdom** is an original real-time strategy game inspired by the Three Kingdoms. Rebuild power grids, escort convoys across an ice moon and defend communities from the Combine, the independent Nine Banners raiders and a steward selling his own people’s water.

![Shen Zhao above the river terraces on the title screen](docs/rift-kingdom.jpg)

**To play offline**, open [index.html](index.html) directly from a checkout. For a single portable file, run `node export.mjs` and open `dist/RiftKingdom.html`.

## Choose your first battle

- **Training** walks you through eight steps, from moving a scout to funding and commanding a small army.
- **The Nine Provinces** puts Jiang Heng in command of a construction ship. Answer distress calls, rebuild worlds and negotiate with three rival powers on a persistent star chart.
- **Story campaign** follows Shen Zhao through eight operations in *The Jade Mandate*. Start with **Act I → The Dying Sun**. Choose which of Yunxi’s three districts to heat first. Act II opens with a defecting Meridian fleet. Complete each operation to unlock the next in its act. Each has a bonus objective.
- **Skirmish** lets you choose one of ten battlefields, starting forces, credits and rules. Try *Yunxi* on Standard for a ground battle. Open **Army setup** to move starting positions and set each computer commander's difficulty and strategy.
- **Multiplayer** supports two to four people. Host a 1v1, 2v2, free-for-all or two-player cooperative operation. Computer players fill open army slots.
- **War room** holds local saves, the last four replays, your service record, twelve commendations and campaign bests.

![Shen Zhao briefs the crew before the first operation of The River Oath](docs/river-oath.jpg)

### Competitive openings

Try **Skirmish → Ember Vein → Base → 2,000 credits** with the computer set to **Adaptive**. These rules apply to new Conquest, Grid control and Annihilation matches, including multiplayer. Saved starting-credit choices still apply.

- **Expand or attack early.** A home field holds 3,840 credits, enough for 12 standard loads. Gold rings on the minimap mark rich fields worth 14,400 credits. They pay 480 per trip instead of 320. Deep extraction raises those loads to 720 and 480. Both fields yield the same credits you already spend.
- **Escort an engineer** to a rich field. Select Refinery and place it where the engineer's circle and the gold ring overlap. The 850-credit building comes with a harvester, and the engineer stays on duty. Hover over a visible field to see what remains.
- **Scout before committing.** Adaptive commanders may rush, expand, launch aircraft or send spies. They change production after scouting your forces and can raid an undefended refinery. Click a recon report to jump to the sighting. Select an enemy to see a suggested counter.
- **Mix your army.** Striders and Scorpions beat tanks. Rangers and Wardens punish those walkers. Light vehicles can break up infantry or rush artillery, which deals half damage at close range. Keep Skyguards or Cloudbreakers nearby if you spot aircraft.
- **Play again** changes the Adaptive opening after a finished solo battle. **Restart** repeats the same start. Pick a fixed strategy in **Army setup** to practice against one opponent.

### Single-tunnel skirmishes

In **Skirmish**, look for the two maps marked **Tunnel**. Ground and hover units share one passage. Aircraft can fly over the ridges to scout, flank or ferry troops. Guard your base with anti-air units that can track planes above the rock. To break a barricade, press **Shift + A** and click beyond it.

- **Sword Gate** has one straight corridor. Take the fuel pump at your entrance, then escort an engineer to the central uplink. Long-range units can cover the approach from either end.
- **Ember Vein** bends twice around a furnace. Rock blocks sight and direct fire. Scout the next turn before moving siege units up, and fall back to a captured depot for repairs.

### The Nine Provinces

Choose **The Nine Provinces → Begin campaign**. Start with **Yunxi** for a ground defense, **Canglan** for an island rescue or **Longmen** for an industrial rebuild. Select a world or use the arrow keys. The right panel shows the council’s request, the cost of each order and the field officer who can join your crew.

On Yunxi, build a second Sunwell and defend the HQ through three waves. After victory, return to the star chart and restore the clinic. Recruit Lin Yue under **Province**, then switch field commanders under **Officers**. Your choice determines the faction, units and skills available in battle.

- **Trade** connects adjacent restored provinces automatically. Each link adds one supply per turn and 300 starting credits in battle. Rebuilt colonies can send relief aircraft when another world needs help.
- **Escorts** fight alongside you. Expand to three ships to reach every system. A lost battle costs an escort if you have one.
- **Invasions** follow the red route. Defend the province, negotiate a truce or cede it. Up to twelve completed defenses retain their health and positions for future sieges. Losing a province costs its project and garrison.
- **Diplomacy** lets you offer a truce and turn it into an alliance. Each ally grants access through its territory and 800 starting credits. Broken pacts close negotiations permanently.

Restore six worlds and secure an alliance, or take all nine. Your decisions determine the ending. The star chart saves in the current browser after each order. Tactical saves resume only the active battle. Watching a replay leaves the campaign untouched. To replace the campaign, open the star chart’s **?** menu and choose **New campaign**.

### The Dying Sun

Build a **Sunwell** near the Lantern at headquarters, then a **Sky Loom**. Press **Shift + B**, research **Silk Mirrors** and build two **Sun Kites**. Click the objective to select a spare Kite, then click a district marked **Send Kite**. Leave it there to carry power. Each district rewards you the first time it warms up.

| District | First reward |
| --- | --- |
| River Clinic | A Wisp drone to repair nearby units |
| Bell Foundry | A Qilin to defend the line |
| Peach Garden | 1,000 credits to fund more construction |

Keep two districts warm and at least one Sun Kite linked for **40 uninterrupted seconds** before the freeze. If a line breaks, bridge the gap with a Lantern or fly in a spare Kite. Finish with all three districts warm for the bonus.

![All three districts on Yunxi drawing power from Shanhe’s network, with the Sky Loom open](docs/yunxi.jpg)

## How to win

| Mode | Objective |
| --- | --- |
| Conquest | Destroy every enemy headquarters. A deployed Pioneer or Foundry gives its owner another base. |
| Grid control | Capture uplinks with engineers. The first alliance to 300 signal points wins. |
| Annihilation | Eliminate enemy production bases, economic buildings and mobile constructors. Standalone defenses and captured neutral sites do not count. |
| Last Stand | Survive endless waves until the last allied headquarters falls. Play solo or with a human or computer ally. |
| Colossus raid | Break two shield pylons, then defeat a moving boss before its core overloads. Play alone or with an ally. |

**Last Stand** gives you 46 seconds to prepare. Waves arrive every 42 seconds, even if the previous wave is still attacking. Each wave counts when you defeat its last attacker. Clear ten to earn **Unbroken** and keep fighting. From wave 11 onward, each new wave adds 8% of base health and shields and 4% of base damage. The gap between waves shrinks by one second at a time down to 24 seconds.

Try **Yunxi → Last Stand → Fortress → 16,000 credits**. Build towers on the approach and send fighters forward to intercept siege units. The objective panel shows your clears, enemies left and next wave countdown. Solo and co-op have separate personal bests on this browser. Most waves cleared wins, with longer survival breaking ties. Withdrawing locks in your own score while your partner can keep fighting.

For a quick raid, choose **Starfall Shoals → Colossus raid → Fortress → 16,000 credits**. Xuanwu appears here and at Canglan. Build Skyguards near your shore before sending the fleet out. The other six maps host Taotie. Click the objective to find your next target and move out of the marked danger zones.

In co-op, losing a headquarters leaves your remaining forces under your command while your partner still has a headquarters. If you lose every unit and building, the battle overview opens and you can follow your partner through allied vision. You still share their victory. Choosing **Withdraw army** forfeits your own result.

![Xuanwu and the two shield pylons on Starfall Shoals](docs/xuanwu.jpg)

## Build and command

- **Objectives** in the upper left check off as you play. The counter tracks required steps. Bonuses appear separately. Temporary conditions, such as keeping two districts heated, uncheck if the line goes down. Click the heading to collapse or reopen the list.
- **Move a building** by selecting it and choosing **Move** or pressing **M**. Click a green site within another structure’s or builder’s construction range. Right-click or press **Esc** to cancel. Relocation is free and keeps health, construction progress, garrisons, production queues and rally points. Mission landmarks and neutral sites stay fixed.
- **Assign group** saves the selected units under a number from **1–9**. You can also use **Ctrl + 1** to save Group 1. Press **1** or click its numbered portrait to recall it. Press the number twice to jump to the group. With nothing selected, **Ctrl + 1** clears that slot. Your groups stay private in multiplayer and are included in local saves.

### War Council

Open **Choose path** with **Shift + F** or tap your faction crest in the upper left. Use faction orders immediately or scout before you commit. You get one path per battle. On touch screens, tap an order once to read its effect and again to issue it. Aiming orders also need a target on the map.

| Faction | Try this opening with a Base start | Choose a path |
| --- | --- | --- |
| **Shanhe Works** | Route power to **Industry** for 30% faster production. Park a Sun Kite by a crossing, project a bridge and set a forward rally. Combine three parked machines for a **Jade Colossus** and keep it near the grid. | **Fortress engineering** doubles the health of light walls and sentries and extends their lifetime from 40 to 90 seconds. **Mobile warfare** extends bridges from 352 to 560 and lets armor use forward rallies. |
| **Meridian Combine** | Attach a permanent **Armor bay** or **Flight deck** to a Factory. Select nearby tanks and refit their weapons without losing rank or health percentage. Overclock doubles output. Switch it off before 100% heat or production stops for eight seconds. | **Heavy mechanized** makes refits cheaper and faster and lets Armor bays repair your chassis and fit Ironclads early. **Air supremacy** lets Flight decks launch bombers without a Lab, train aircraft faster and service a wider area. |
| **Nine Banners** | Press **V** on an idle Black Market to drive it to the front. Deploy and sign **Wind** for Windriders or **Stone** for Rockbreakers. Seize a damaged enemy vehicle with a nearby commander, engineer or freight raider. Hire copies at 80% of the original cost. | **Guerrilla warfare** supports two hideouts, cloaks ambush teams for five seconds and raises the seizure threshold from 45% to 60% health. **Mercenary empire** lets you sign both clans and cuts hiring cooldowns by 35%. |

Shanhe can switch circuits every 12 seconds. **Shields** restores 8% shield per second to units on the grid even under fire. **Weapons** gives them 15% more damage. Keep your network intact. A projected bridge collapses five seconds after losing its link.

Meridian’s Juggernauts, Cloudbreakers, Kilns and Ironclads all refit within 260 of a Factory. Select the vehicles, then open the War Council. The price includes the upgrade cost and a fitting fee. The vehicles must stop while their crews work.

Nine Banners can build a **Hideout** near a friendly ground unit. Gather up to five fighters at a deployed Black Market and send them to the exit with **Ambush**. The hideout is exposed for seven seconds. Visit enemy ruins within 45 seconds to salvage 30% of the building cost.

These orders work in new Skirmish, Last Stand, Colossus raid, multiplayer and Nine Provinces battles. Training and The Jade Mandate keep their scripted rules.

### Specialist workshops

Build a **Sky Loom** for Shanhe, a **Factory** for Meridian or a **Black Market** for Nine Banners. Then open **Construction** and place your faction’s workshop. Select it to see its three units and defense together. Each workshop adds six army slots. Open **Field manual → Specialists** to compare the factions.

| Workshop | Field tactics | Powered defense |
| --- | --- | --- |
| Shanhe’s **Jade Pavilion** | Send a cloaked Cloud Crane ahead to sweep mines. Cross water with Frostwheels to slow an enemy column, then fire a Star Bow down the line. | **Bell Spire** restores nearby shields during combat. Overlapping spires cannot recharge the same unit twice per pulse. |
| Meridian’s **Siege Arsenal** | Face the Ironclad toward incoming fire. Send an Eclipse to silence a powered defense while Cinder Rigs close in to burn clustered targets. | **Intercept Array** shoots down a heavy arcing projectile every 2.8 seconds. Saturate it with a volley or attack with direct fire. |
| Nine Banners’ **Freeport** | Park a Sand Jackal for two seconds to drop a mine. Move between drops. Catch pursuers with a Grapnel and send a Magpie to collect the wrecks. | **Deadfall** ambushes infantry. Firing briefly reveals it. Use a detector or scan to find it before it fires. |

Every army can train a **Lifekeeper** to heal infantry, a **Firepot** to break up groups at close range and a **Cloudbreaker** to protect the column from aircraft. The first two train at the Barracks and the third at the Factory. In Last Stand, watch the wave alerts from wave three for incoming specialists.

### Field commanders

Choose a commander in Skirmish or the multiplayer lobby. Campaign missions assign one for you. Press **0** or tap the portrait under Objectives to select and center them. Each brings an army bonus, an exclusive unit, an automatic specialty and three aimed abilities. The commander speaks for the squad when selected with other troops.

**Press Shift + R or tap the gold button** to aim a special attack from any selection. The dashed circle marks your reach. Move the pointer to see which visible enemies will be hit, then click to fire. A shot needs a valid target. Each ability recharges separately. Check **Field manual → Commanders** for exact stats.

| Commander | Movement | Automatic specialty | Special attack · Shift + R |
| --- | --- | --- | --- |
| Shen Zhao | Power boots | Repairs a machine or structure | Forked Arc shuts down machines and hits up to three enemies |
| Lin Yue | Lotus glider | Heals up to three allies and douses fires | Ice Lotus deals extra damage to chilled enemies |
| Shen Bo | Dragon skiff, crosses water | Pistol shots ricochet | Crossfire divides six rounds among marked enemies |
| Wei Lan | Ivory warhorse | Guards a wounded ally under fire | Moon Cleave sweeps a lane with her dao |
| Guo Min | Floating coin disk | Collects credits for nearby kills | Gilded Fan strips shields in a cone |
| Lu Yan | Phoenix wings, crosses water | Her scout reveals stealth and fires alongside her | Sunbird dives and sets targets alight |
| Meng Qi | Crawler treads | Pulls in distant scrap and repairs himself | Iron Fist hits machines harder |
| Bai Ning | Three-tailed moon fox | Fox Bite slows movement and fire | Moon Hunt sends three spirits after one target |
| Du Heng | Siege greaves | Fires an incendiary shell into groups | Sky Lance pierces a narrow line |

Try **Cold Current** followed by **Ice Lotus** as Lin Yue, or wait for Bai Ning's fox to chill a target before using **Moon Hunt**. With Shen Bo, center **Crossfire** on an isolated enemy to land all six rounds on it.

| Faction | Commander | Shift + Q | Shift + E | Exclusive unit |
| --- | --- | --- | --- | --- |
| Shanhe | Shen Zhao | Build a temporary fort | Send repair drones | Lifeline |
| Shanhe | Lin Yue | Restore health and shields | Slow enemy movement and fire | Prism |
| Shanhe | Shen Bo | Cloak troops | Drop veteran Rangers | Mirage |
| Meridian | Wei Lan | Lead a charge | Raise a shield dome | Aegir |
| Meridian | Guo Min | Disable facilities and seize credits | Heal attackers as they deal damage | Siphon |
| Meridian | Lu Yan | Mark an orbital strike | Call in two fighters | Stormray |
| Nine Banners | Meng Qi | Repair and accelerate vehicles | Blast enemies and strip scrap | Iron Ram |
| Nine Banners | Bai Ning | Steal enemy technology and credits | Hide and accelerate a squad | Mist Fox |
| Nine Banners | Du Heng | Pin enemy troops | Fire an incendiary salvo | Fire Arrow |

Direct kills earn two points. Nearby kills by your army earn one. Promotions at 3, 8 and 15 points each add 8% to skill radius and cut 10% from recharge time. A fallen commander keeps their rank and returns after 45 seconds at a deployed HQ. The Salt Road convoy has no HQ, so protect Lin Yue. Training keeps its original squad.

### Playing Nine Banners

Start a **Skirmish → Nine Banners → Meng Qi** match. Hit an enemy vehicle with **Shift + E**, then open the **Black Market** with **Shift + B**. A Chimera combines an arc cannon and anti-air missiles for 460 credits and one scrap with Meng Qi, or two scrap with the other captains.

- **Pack and move.** Select the Banner Citadel and press **V**. Drive to open ground and press **V** again. The caravan keeps its health, power and unit capacity and counts as an HQ for victory. Deploy to restore HQ income, construction and commander recovery.
- **Salvage.** Drive a surface vehicle, your commander or the caravan close to a gold-marked wreck within 45 seconds. The first crew to reach it takes the scrap.
- **Raid.** Corsairs steal cargo from loaded harvesters and credits from refineries. Bai Ning doubles their haul. Hire each captain’s exclusive unit at the Black Market.
- **Steal plans.** Infiltrate with a spy or use Bai Ning’s Inside Job. Crews copy a researched upgrade first, then try to reverse-engineer the facility. Duplicate plans yield scrap.

Zoom in to see the Manticore and Atlas shift their weight as they walk. Walkers and infantry keep their strides in both detail modes. **High** adds moving wheels, treads and suspension to ground vehicles. Turn off **Camera shake and motion** in Settings to disable the new movement cycles.

### Shanhe’s Sky Loom

Any Shanhe commander can build a Sky Loom after a Sunwell. Choose either starting project, then complete both to research Jade Resonance. Research and fabrication share the same queue at each Loom.

| Research | Unlock | Field use |
| --- | --- | --- |
| Silk Mirrors | Sun Kite | Each Sunwell gains 30 power. Park a Kite within 440 of a live node to carry power across water and build within 210. |
| Cloud Joinery | Wooden Ox | Park away from base to build within 225. Nearby structures go up 50% faster. Multiple Oxen do not stack. |
| Jade Resonance | Qilin | This hovercraft gains 50 range and hits a second target on the grid. Nearby Shanhe shields start recharging one second after a hit. |

A powered **Sunwell** starts a line. **Lanterns** and stationary **Sun Kites** pass power up to 440 units per link. Shields recover faster within 210 of a live node. Move a Kite or lose a relay and the line goes dark unless another path can carry power.

### Fieldcraft

- **Economy** starts with a Sunwell or Power Plant and a Refinery close to gold crystals. The included harvester delivers 320 credits per standard load before upgrades. Engineers can claim pumps for passive income and depots for repairs and expansion.
- **Production** runs in parallel across buildings. Select a producer to place a rally point or make it primary. Shift-click a unit card to queue up to five. Click a queued order to cancel it for a refund.
- **Terrain** matters. Garrison buildings, rebuild a broken bridge with an engineer, ferry ground troops across a strait, or send a dropship over a blocked route. Stealth units can slip past patrols. Detectors and recon sweeps reveal them.
- **Tactical pause** freezes the solo simulation while you plan. Press **K** or click the clock, give orders to several groups, undo a step or clear the plan, then press **Enter** to execute. The pause menu also offers this mode.

### Controls

| Action | Input |
| --- | --- |
| Select, add, select same type | Click or box drag, Shift, double-click |
| Select and center commander | 0 or commander portrait |
| Aim a commander skill or special attack | Shift + Q, Shift + E or Shift + R, then click the target |
| Move a building | Select it, press M, then click a green site |
| Issue a contextual order, queue a waypoint | Click or right-click a target, hold Shift to queue |
| Move, attack move, change formation | M, Shift + A, Q. After M or Shift + A, drag to set facing and match the slowest unit's pace. |
| Patrol, guard, stop, hold position, seek | R, Shift + D, Shift + S, G, E |
| Open War Council | Shift + F |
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
| Sky Loom (Shanhe) or Black Market (Nine Banners) | Shift + B |
| Pack or deploy the Banner Citadel | Select the HQ or caravan and press V |
| Recon, squad drop, field, strategic power | Z, X, C, N |
| Ping or request allied computer support | Alt + click the map |
| Tactical pause, undo, execute | K, Ctrl or ⌘ + Z, Enter |
| Quick save, quick load, hide interface | F5, F9, F8 |
| Chat, cancel, pause menu, field manual | Enter, Esc, P, ? |
| Show multiplayer roster and connection | Backtick or the signal bars |

On touchscreens, tap a unit then a target. Drag to pan, pinch to zoom, or hold briefly and drag to select a group. Tap a production tab to open its tray.

## Play online with friends

1. Open [Rift Kingdom online](https://davidhu.io/rift-kingdom/) and select **Multiplayer → Online**. Enter a commander name.
2. Choose **Host match**, set the battlefield and rules, then select **Create room**. Copy the invite link and send it to friends. They can play on a different network.
3. Each friend opens the link, enters a name and selects **Join**. They can also paste the link or type the six-character code in the Online menu.
4. Pick a seat, faction, commander and **Your color**. Locks mark colors other players have taken. Computers automatically use the remaining colors. Once everyone is ready, the host selects **Start battle**.

If a friend cannot find the room, check the label above the host's invite. **Online · Room code** works across devices. If the lobby says **Same browser** and the host is alone, select **Take room online** to keep the code and match settings. If that button is missing, open the latest web game and create a new Online room.

Duels and cooperative operations have two seats. Team battles and free-for-alls have four. Anyone with the code can join until launch, so share it privately. No accounts or public matchmaking. Room chat goes to everyone in the match.

Keep the tab open. If you see **Retrying** or **Waiting for host**, leave the game running. The browser retries for up to 28 seconds and the server holds disconnected seats for 30 seconds. Closing or reloading the tab gives up that seat. A computer takes over when a player leaves. If the host drops out, another player becomes host after the reconnect window. Press backtick or click the signal bars to see the roster and your round-trip time to the room.

The host's browser runs the clock and orders. A Cloudflare Worker routes WebSocket traffic through one Durable Object per room. Players simulate the battle locally from the same seed and commands. Play with people you trust. The host can influence the simulation.

To recover from server restarts, the room temporarily saves seat credentials and a bounded history of setup changes and orders. Chat text and routine clock updates stay out of the saved history. The room deletes its recovery data when the last seat leaves or expires. Active rooms can defer Worker updates for up to two hours.

## Play on a trusted local network

On one computer with Node.js installed, open a terminal in this checkout. Run `node export.mjs` and then `node server.mjs`.

1. Open the address printed for this computer. Choose **Multiplayer → Host match**.
2. Share the room link with players on the same network, or give them the network address and six-character room code.
3. Pick commanders and seats, then start the match. Keep the Node process running. Press Ctrl+C when everyone is done.

The relay uses HTTP and in-memory rooms. Keep it on a trusted network. It has no account system or public matchmaking. The menu leaves a live match running. After a brief connection drop, the relay sends missed orders when you reconnect. If a player leaves or stays offline, a computer takes over. If the hosting browser leaves, a remaining player can take over hosting. The Node process must stay up.

For two tabs on one device, choose **Multiplayer → Same browser**, host a match and select **Open another tab**. The offline file also connects windows where the browser allows local-file BroadcastChannel access.

## Maps, saves and replays

Open **Edit map** in Skirmish or Host match. Move starting positions, resources and neutral sites, paint groves or ridges, and use the mirror tool for symmetry. Save up to sixteen layouts in the browser or export a `.rift-kingdom.json` file to share. The workshop checks space and routes before deployment.

Version 0.14.0 supports saves and replays from 0.5 through 0.13.1. Older battles keep their original economy, combat rules and AI, including the ten-wave finish for Last Stand before 0.9 and the enclosed flight paths in 0.13.0. All multiplayer participants need the same version.

Settings, workshop layouts, campaign unlocks and honors from 0.4 carry forward. **The Dying Sun** has its own time and bonus record. Saves from **A Borrowed Grid** and 0.4 replays require the old version. Other 0.4 saves resume with Shanhe Power Plants converted to Sunwells. Finish a resumed 0.4 battle to earn progress, or restart it under the new rules to record a replay.

Three manual slots, a quick save and an optional once-a-minute autosave live in browser storage. Changing browser, profile, address or local file location may separate your saves. Replays record orders, including multiplayer host changes. Scrub the timeline, switch viewpoints or toggle the eye to reveal the entire map. The battle report lets you compare units, credits mined and losses inflicted over time.

## Source and packaging

The simulation runs at 20 ticks per second. Canvas 2D renders the map, animated effects and original 3D models for commanders, mounts, vehicles, aircraft and ships. Web Audio generates five adaptive tracks, environmental sound and effects. The game includes 273 recorded synthetic voice cues. See [art, audio and font credits](ART.md).

- [game.js](game.js), [combat.js](combat.js) and [map.js](map.js) own the deterministic simulation, orders and navigation.
- [warpaths.js](warpaths.js) routes faction orders to [Shanhe](shanhe.js), [Meridian](meridian.js) and [Nine Banners](clans.js). [council.js](council.js) presents the options and [tactics.js](tactics.js) plans computer responses.
- [legends.js](legends.js) handles commander skills and ranks. [fieldcraft.js](fieldcraft.js) defines weapons and automatic specialties, and [strikes.js](strikes.js) handles aimed attacks. [banners.js](banners.js) handles raiding, stolen plans, salvage and the mobile HQ.
- [theater.js](theater.js), [campaign.js](campaign.js), [raids.js](raids.js) and [commanders.js](commanders.js) define missions, bosses and computer players.
- [view.js](view.js) renders the battlefield with [3D models](models.js) for [walkers and infantry](walkers.js), [rovers](rovers.js), [aircraft](flight.js), [rotorcraft](rotorcraft.js), [ships](fleet.js) and [destruction effects](battlefx.js). [app.js](app.js) runs the game loop, saves and replays.
- [link.js](link.js) handles multiplayer. [online.js](online.js) connects to the [Cloudflare room server](worker/index.js), and [protocol.js](protocol.js) checks incoming game data. [server.mjs](server.mjs) serves the LAN edition.

Run `node export.mjs` from the repository root to create `dist/RiftKingdom.html`. FFmpeg is optional. If available, it compresses the artwork to WebP. Otherwise the exporter embeds the original PNGs. The game and LAN relay need no npm dependencies.

Run `node export.mjs --web` to build a static site in `dist/web/` with separately cached artwork, audio and fonts.

### Publish the game

[Build and deploy Rift Kingdom](.github/workflows/deploy.yml) builds the game and checks the Worker bundle on pull requests. Every push to `main`, including a merge, deploys the Worker and web build to Cloudflare, then publishes the same build to [GitHub Pages](https://davidhu.io/rift-kingdom/). To redeploy, choose **Actions → Build and deploy Rift Kingdom → Run workflow** on `main`.

GitHub Pages uses **GitHub Actions** as its source. The `github-pages` environment allows deployments from `main` only. Keep `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in that environment's secrets.

### Run the online edition locally

After building the web edition, run `npx wrangler@4 dev --local --assets dist/web --port 8787`. Open `http://127.0.0.1:8787/` in separate browser profiles. The local build connects to Wrangler on this computer.

For the hosted game, deploy the same build with `npx wrangler@4 deploy --assets dist/web` from an authenticated Cloudflare account. To use a different domain, update the allowed hosts in `online.js` and the origin list in `worker/index.js`. Credentials stay outside the game and repository.
