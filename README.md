# PinGODOT

**Gameplay provenance in Godot 4**  
David Lopes · Undergraduate research in Computer Science · Universidade Federal Fluminense (UFF)

[Official Godot implementation](https://github.com/gems-uff/ping/tree/master/Godot) · [Merged contribution](https://github.com/gems-uff/ping/pull/6) · [Institutional project page](https://gems-uff.github.io/ping/)

## The research problem

A game event log records what happened. Understanding an outcome also requires tracing which game objects, actions, and state changes were related. **Provenance in Games (PinG)** models those relationships as a graph so researchers and developers can inspect a gameplay session after it ends.

## My contribution

I co-initiated the Godot implementation with Prof. Troy Costa Kohwalter as part of my undergraduate research at UFF. My [integration commit](https://github.com/gems-uff/ping/commit/4c6d6fc9447a1f6ce6e521c7dbc4da237a17fc2f), merged through [UFF pull request #6](https://github.com/gems-uff/ping/pull/6), adds the GDScript provenance core, the PinGODOT Manager editor addon, and a sample project that exercises the integration. The commit and pull request show the scope of my contribution.

The broader PinG framework was initiated by Troy Costa Kohwalter, Leonardo Gresta Paulino Murta, and Esteban Walter Gonzalez Clua. Its Unity and replay work has separately credited contributors. See the [official team and contributor list](https://gems-uff.github.io/ping/#team) and the [upstream license](https://github.com/gems-uff/ping/blob/master/LICENSE).

## How it works

```mermaid
flowchart LR
    Scene["Godot gameplay scene"] --> Collector["AutoCollector<br/>Properties, signals and instrumented methods"]
    Collector --> Graph["ProvenanceController<br/>Agents, activities, entities and relationships"]
    Graph --> JSON["ProvenanceExporter<br/>JSON serialization and import"]
    JSON --> Viewer["Manager graph visualizer<br/>Timeline and causal neighborhood"]
```

| Engineering challenge | Implementation |
| --- | --- |
| Make capture reusable across scenes | The [Manager addon](https://github.com/gems-uff/ping/tree/master/Godot/addons/PinGODOT_manager) configures which properties, signals, interactions, and instrumented methods to record. Capture coverage follows that configuration. |
| Preserve relationships for offline analysis | The [GDScript core](https://github.com/gems-uff/ping/tree/master/Godot/PinGODOT) represents typed vertices and edges and exports them as JSON. The exporter validates the graph structure when importing. |
| Make dense traces easier to inspect | The Godot editor visualizer supports temporal navigation, aggregation of repeated activities, and highlighting of a selected node's causal neighborhood. |

## Real example and validation

**[Open the interactive trace explorer](https://davidlopes99.github.io/PinGODOT-Showcase/)** to inspect the exported vertices, attributes, and relationships in your browser.

![Coin-collector sample running in Godot 4.6 after one coin collection](demo-capture.png)

This capture is from the official coin-collector sample running in Godot 4.6 on Windows after its coin-collection handler was invoked once. The accompanying [JSON export](coin-collection.json) contains the scene agent, the instrumented `collect_coin` call, and the `coin_collected` signal. The check resolved every exported edge endpoint to a vertex.

| Check | Observed result |
| --- | --- |
| Godot project import and scene execution | Completed on Godot 4.6 on Windows |
| Single coin-collection trace | 3 vertices and 2 edges |
| References from edges to vertices | All endpoints resolved |

Those counts describe one functional verification run. I have no verified PinGODOT benchmark for runtime overhead, throughput, or frame time to report here.

**Reproduce manually.** Download the [official sample](https://github.com/gems-uff/ping/tree/master/Godot/example/teste-pingodot), import its `project.godot` in Godot 4.6, and press **F5**. Move using WASD or the arrow keys and collect a coin. The sample exports to `user://manager_test_collection.json`. Load the export with PinGODOT Manager to inspect the graph. For the single-event check, use [smoke_test.gd](smoke_test.gd) from the sample project's root after importing it:

```sh
godot --headless --editor --import --quit
godot --headless --script res://smoke_test.gd
```

### Controlled gameplay scenario

The trace explorer also includes a [second JSON export](round-trace.json) with seven coin collections, one damage event, one power-up, and the resulting win. A [capture script](capture_round.gd) drove the official sample scene by calling its gameplay handlers, then checked the exported edge endpoints. The export contains 21 vertices and 20 relationships.

To reproduce it, place the capture script in the official sample project root. Import the project, then run `godot --headless --script res://capture_round.gd`. The script writes `round-trace.json` to the sample project root. The event counts describe the captured scenario.

## Related publications

These publications document earlier work in the PinG research program.

- Kohwalter, Clua, and Murta. [Provenance in Games](https://profs.ic.uff.br/~troy/papers/2012_SBGames_PinG.pdf), SBGames, 2012. Introduces the PinG framework.
- [Capturing Game Telemetry with Provenance](https://ieeexplore.ieee.org/abstract/document/8400319), IEEE. Describes earlier automated capture in the research program.
- [Understanding game sessions through provenance](https://www.sciencedirect.com/science/article/pii/S1875952118300132), *Entertainment Computing*. Explores how provenance supports gameplay analysis.

The implementation, issue tracker, and complete project history live in the [official UFF repository](https://github.com/gems-uff/ping).

