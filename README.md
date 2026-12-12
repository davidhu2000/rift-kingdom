# Riftline

An original single-player, isometric real-time strategy game. Build a base, mine gold crystals and command a squad against a computer opponent.

## Play

[Download Riftline.html](https://github.com/davidhu2000/riftline/releases/latest/download/Riftline.html) and open it in a modern browser. Everything runs locally, including graphics and sound.

Your blue base starts on the left. Press **Start** or issue an order to begin. Destroy the red **Command HQ** to win. Select the objective to locate it. Open the pause menu to save your progress in this browser. Loading the file in another browser or from another location may use a different save slot.

![Riftline gameplay at Twin Crossing](docs/twin-crossing.jpg)

Open **Pause → New skirmish** for two battlefields and three computer opponents. Relaxed gives you time to build, Standard sends regular waves, and Veteran attacks early and often.

- **Twin Crossing** has two bridges. Each side has three crystal fields.
- **Red Basin** has an open pass. The starting fields run out sooner, leaving two deposits in the center.

## Controls

| Action | Mouse and keyboard |
| --- | --- |
| Select units | Click or drag a box. Shift adds units. Double-click selects visible units of one type. |
| Move or focus an enemy | Click terrain or an enemy with a squad selected. Right-click also works. |
| Attack while advancing | Press A, then click the ground. |
| Move, hold position, stop | M, G, S |
| Select army, center selection | F, Space |
| Assign or recall a group | Ctrl + 1–9, then 1–9 |
| Pan | Arrow keys, right or middle drag, Space + drag, or the minimap |
| Zoom, overview, base | Wheel or +/−, Tab, H |
| Open structures or units | B, T |
| Cancel, pause, help | Esc, P, ? |

On touchscreens, tap a unit and then a destination. Drag to pan, pinch to zoom and tap the squad icon to select your army. Use the tabs to open production.

## First skirmish

- Your Harvester delivers 240 credits per full load. Use another Refinery to work a second field. An idle Harvester can resume mining with **Harvest**.
- Choose a structure, then a clear spot near your base. Right-click or press Esc to cancel placement. Select a building under construction to cancel and refund it.
- Each Barracks, Factory and Relay adds unit capacity. Additional training facilities speed up their unit types. Click queued units to cancel them and recover credits.
- Build enough Power Plants. When demand exceeds supply, towers go offline and production slows. A Relay reveals enemy units and unlocks Striders and Wisps.
- Set rally points on Factories and Barracks. Keep Wisps near damaged units. Use the minimap to give orders across the battlefield.

## Development

Clone the repository or extract the source ZIP, then open [index.html](index.html) directly. Keep the assets and scripts next to the page. To package a single-file copy, run `node export.mjs` from the project root and open `dist/Riftline.html`.

The game uses plain JavaScript, Canvas 2D and Web Audio. No dependencies or build step. [map.js](map.js) owns terrain and navigation, [game.js](game.js) runs the simulation at 25 ticks per second, [view.js](view.js) renders the battlefield, and [app.js](app.js) handles input, menus, sound and local saves.

See [ART.md](ART.md) for art sources, prompts and font licenses.
