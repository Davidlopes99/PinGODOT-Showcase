# PinGODOT Showcase

**Gameplay provenance in Godot 4**  
David Lopes · PIBIC/CNPq undergraduate research in Computer Science · Universidade Federal Fluminense (UFF, Sep 2024 – Oct 2025) · First author at **SBGames 2026**

[Play Coin Rush with PinGODOT Manager](https://davidlopes99.github.io/PinGODOT-Showcase/coin-rush/) · [Trace explorer](https://davidlopes99.github.io/PinGODOT-Showcase/#explorer) · [SBGames 2026 paper (DOI)](https://doi.org/10.5753/sbgames.2026.25552) · [SBC OpenLib](https://sol.sbc.org.br/index.php/sbgames/article/view/45409) · [Merged contribution (`gems-uff/ping#6`)](https://github.com/gems-uff/ping/pull/6) · [Institutional project](https://gems-uff.github.io/ping/)

## Scientific publication & research problem

- **First-author paper (SBGames 2026, SBC, pp. 789–799):** *PinGA: Semi-Automated Provenance Instrumentation for Digital Games* — [DOI `10.5753/sbgames.2026.25552`](https://doi.org/10.5753/sbgames.2026.25552) · [SBC OpenLib](https://sol.sbc.org.br/index.php/sbgames/article/view/45409).
- **Scholarship:** PIBIC/CNPq at Universidade Federal Fluminense (UFF), September 2024 to October 2025, advised by Prof. Troy Costa Kohwalter (GEMS/UFF).

After a gameplay session, a timestamped event log can tell you that a coin was collected. Provenance connects that event to the instrumented method, the emitted signal, and the game object that took part using a directed PROV-DM graph (`Agent`, `Activity`, `Entity` and causal edges such as `WasAssociatedWith`, `WasGeneratedBy`, `Used`, and `WasInformedBy`). Researchers and developers can use the graph to investigate gameplay outcomes, debug event sequences, and inspect what their instrumentation actually captures.

## Try a real session

Open [Coin Rush](https://davidlopes99.github.io/PinGODOT-Showcase/coin-rush/) (available in Portuguese and English) and click **Launch Coin Rush** to load the real Godot 4.6 WebAssembly runtime on demand (`~9.8 MB` compressed / `~36 MiB` uncompressed, with byte-level progress bar, timeout/error retry, and automatic browser caching after the first load). Collect coins and use **PinGODOT Manager** below the game. The original Godot collector records selected gameplay signals and state changes. The **Graph** tab shows the session, with vertex inspection, activity grouping and a timeline. The **Statistics** tab reports counts from the same session. Export it as JSON or reset capture with the current settings.

If the browser does not support WebGL 2 or WebAssembly, the page automatically presents a bilingual fallback with real screenshots and a direct link to the zero-WebGL [Trace explorer](https://davidlopes99.github.io/PinGODOT-Showcase/#explorer).

![PinGODOT Manager showing events captured during a Coin Rush session](coin-rush/grafo.png)

The game runs in a SubViewport above the Manager in one Godot runtime. Manager input is isolated from gameplay controls, and capture remains active while switching tabs. Runtime bindings, the separate viewports, touch controls, on-demand launcher, WebGL 2 fallback and download support were added with AI assistance while preserving the original game, provenance core, JSON format and licenses. The desktop editor provides the Inspector and source instrumentation tools. This Web build uses local session data and requires WebGL 2 and WebAssembly.

## Reference sample and trace explorer

1. Open the [showcase](https://davidlopes99.github.io/PinGODOT-Showcase/#play) and select **Load game**.
2. Move with WASD or the arrow keys. On touch screens, touch and hold the playfield. Collect a coin, then select **Inspect live trace**.
3. Search for `coin collected`, select the matching activity, and follow its relationship to the scene agent. Step back in the timeline to see how the visible graph changes.

The Web build runs the [official coin-collector sample](https://github.com/gems-uff/ping/tree/4c6d6fc9447a1f6ce6e521c7dbc4da237a17fc2f/Godot/example/teste-pingodot) and its original GDScript capture components. A small Showcase adapter adds touch movement and passes the exact JSON written by `ProvenanceExporter` from the game iframe to the explorer. The explorer displays the latest snapshot when requested and can download it as JSON.

![The Showcase graph and inspector displaying a relationship from the real seven-coin trace](explorer-capture.png)

| Recorded scenario | Export |
| --- | --- |
| One invocation of the coin-collection handler | [3 vertices, 2 relationships](coin-collection.json) |
| Seven coin collections, damage, a power-up, and the resulting win | [21 vertices, 20 relationships](round-trace.json) |

The bundled recordings were captured through controlled handler calls in the official Godot scene. The playable sample captures events from the visitor's own gameplay. These graph sizes describe functional checks of the sample.

## Contribution and ownership

I co-initiated the Godot implementation with Prof. Troy Costa Kohwalter during undergraduate research at UFF. My [integration commit](https://github.com/gems-uff/ping/commit/4c6d6fc9447a1f6ce6e521c7dbc4da237a17fc2f), merged through [UFF pull request #6](https://github.com/gems-uff/ping/pull/6), adds the GDScript provenance core, the PinGODOT Manager editor addon, and the sample project. The diff identifies the files and implementation scope. This repository is my personal research showcase and includes a separate browser explorer and Web export adapter.

The broader Provenance in Games (PinG) framework was initiated by Troy Costa Kohwalter, Leonardo Gresta Paulino Murta, and Esteban Walter Gonzalez Clua. The team credits Unity and replay work separately. See the [institutional team and contributors](https://gems-uff.github.io/ping/#team).

## Architecture

```mermaid
flowchart LR
    Scene["Godot sample scene"] --> Collector["AutoCollector<br/>Configured signals, methods and properties"]
    Collector --> Core["ProvenanceController<br/>Agents, Activities, Entities and edges"]
    Core --> Export["ProvenanceExporter<br/>PinGODOT JSON"]
    Export --> Manager["Godot Manager<br/>Native graph inspection"]
    Export --> Bridge["Web adapter<br/>Same-origin postMessage"]
    Bridge --> Explorer["Browser explorer<br/>Time, graph and selection"]
    File["Local JSON file"] --> Explorer
```

| Design choice | Why it matters |
| --- | --- |
| Configurable capture | The [Manager addon](https://github.com/gems-uff/ping/tree/master/Godot/addons/PinGODOT_manager) defines what the collector records. The trace covers that instrumentation. |
| Typed graph and JSON | The [GDScript core](https://github.com/gems-uff/ping/tree/master/Godot/PinGODOT) preserves the directed relationship endpoints and attribute data for offline investigation. |
| Browser inspection | The Showcase validates IDs and endpoints, groups connected components for display, and highlights selected relations. The timeline orders elapsed timestamps and preserves export order when timestamps tie. |

## Verification and limits

- **Automated CI (`main` run [`#52650633958`](https://github.com/Davidlopes99/PinGODOT-Showcase/actions/runs/52650633958)):** `4` parser/layout unit tests (covering real exports, invalid input, timestamp ties, and a **5,000-vertex / 20,000-relationship** synthetic graph) + `19` Playwright browser tests (covering real Coin Rush gameplay, JSON export, reset, on-demand launcher with zero `.wasm` before click, WebGL 2 fallback, load failure/retry recovery, PT/EN bilingual toggle, pan/zoom preservation across window resizes, and zero horizontal overflow across `320`–`1920 px`). Cross-browser validation additionally passed across **Chromium, Firefox, and WebKit**, with `0` `axe-core` violations.
- **Live GitHub Pages measurements (Dec 30, 2026):**
  - Root (`/`): `71.2 KB` initial (`0 B` cached), Lighthouse **`100 / 100 / 100 / 100`** (mobile & desktop), `CLS 0` mobile, `TBT 0 ms`.
  - Coin Rush (`/coin-rush/`): initial on-demand landing reduced from **`9.83 MB → 140.7 KB` (-98.6%, `0 B` WASM)**; Lighthouse Mobile **`64 → 97`** (`CLS 0`, `TBT 8,630 ms → 200 ms`), Desktop **`66 → 99`** (`CLS 0`, `TBT 2,070 ms → 100 ms`). Clicking **Launch Coin Rush** downloads the real Godot runtime (`9.82 MB` compressed) in `3.28 s` cold / `2.38 s` warm with live byte-level progress.
- The viewer handles JSON locally, with an **8 MiB** file limit and up to **5,000 vertices and 20,000 relationships**. If a vertex has no valid elapsed timestamp, it remains visible as the timeline moves. The graph can be explored through its text lists as well as the canvas.
- The Web build needs WebAssembly and WebGL 2. The engine downloads only when the visitor launches the game, and a bilingual fallback directs browsers without WebGL 2 to the zero-WebGL Trace Explorer. The browser retains the live trace in memory during the page session; download the JSON to keep it.
- The [PinG MIT license](play/LICENSE-PinG.txt), [Godot license](play/LICENSE-Godot.txt), and [Godot third-party notices](play/COPYRIGHT-Godot.txt) accompany the generated Web files, and original Godot `.pck`/`.wasm` binaries are verified unchanged by SHA-256.

## Reproduce locally

To serve the static explorer and run its checks:

```sh
npm ci
npm test
npx playwright install chromium
npm run test:browser
node scripts/serve.mjs
```

Open `http://127.0.0.1:4182` for the local site. On Linux, add `--with-deps` when installing Chromium if system dependencies are missing.

To reproduce the Web build, use Python 3.12 and Godot 4.6 with its official export templates. The staging script checks out the sample files from the exact upstream commit into a fresh local directory and applies only the browser adapter. Use an absolute path for the export destination.

```sh
git clone https://github.com/gems-uff/ping.git ../ping-upstream
python scripts/stage_web_game.py ../ping-upstream ../ping-web
godot --headless --path ../ping-web --editor --import --quit
godot --headless --path ../ping-web --export-release Web "$PWD/play/index.html"
```

For native captures, copy [smoke_test.gd](smoke_test.gd) or [capture_round.gd](capture_round.gd) into the official sample project after importing it. Run the chosen script with `godot --headless --script res://<script>` from that project. The sample also exports `user://manager_test_collection.json` when running interactively.

## Related research

These publications document earlier work in the PinG research program.

- Kohwalter, Clua, and Murta. [Provenance in Games](https://profs.ic.uff.br/~troy/papers/2012_SBGames_PinG.pdf), SBGames, 2012. Introduces the PinG framework.
- [Capturing Game Telemetry with Provenance](https://ieeexplore.ieee.org/abstract/document/8400319), IEEE. Describes automated provenance capture in earlier PinG work.
- [Understanding game sessions through provenance](https://www.sciencedirect.com/science/article/pii/S1875952118300132), *Entertainment Computing*. Explores provenance-based gameplay analysis.
