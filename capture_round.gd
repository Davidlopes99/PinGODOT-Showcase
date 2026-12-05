extends SceneTree

func _initialize() -> void:
	call_deferred("_capture")

func _capture() -> void:
	var demo: Node = load("res://main.tscn").instantiate()
	root.add_child(demo)
	await process_frame
	demo.collect_coin()
	demo.take_damage(demo.get_node("ObstacleA"))
	demo.collect_powerup()
	for i in range(6):
		demo.collect_coin()
	await process_frame
	demo._export_collection()
	var source := "user://manager_test_collection.json"
	var graph = JSON.parse_string(FileAccess.get_file_as_string(source))
	if not graph is Dictionary or not graph.has("vertices") or not graph.has("edges"):
		quit(1)
		return
	var ids := {}
	for vertex in graph.vertices:
		ids[vertex.id] = true
	for edge in graph.edges:
		if not ids.has(edge.source) or not ids.has(edge.target):
			quit(2)
			return
	var file := FileAccess.open("res://round-trace.json", FileAccess.WRITE)
	file.store_string(JSON.stringify(graph, "\t", true, true))
	print("Round trace: %d vertices, %d edges" % [graph.vertices.size(), graph.edges.size()])
	quit()
