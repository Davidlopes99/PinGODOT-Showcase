extends SceneTree

func _initialize() -> void:
	call_deferred("_check_demo")

func _check_demo() -> void:
	var demo: Node = load("res://main.tscn").instantiate()
	root.add_child(demo)
	await process_frame
	demo.collect_coin()
	await process_frame
	var path := "user://manager_test_collection.json"
	var graph = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not graph is Dictionary or not graph.has("vertices") or not graph.has("edges"):
		push_error("Missing exported provenance graph")
		quit(1)
		return
	var ids := {}
	var exported_coin_event := false
	for vertex in graph.vertices:
		ids[vertex.id] = true
		if "collect_coin" in str(vertex.label) or "coin_collected" in str(vertex.label):
			exported_coin_event = true
	if not exported_coin_event or graph.edges.is_empty():
		push_error("Coin collection did not produce a connected provenance trace")
		quit(1)
		return
	for edge in graph.edges:
		if not ids.has(edge.source) or not ids.has(edge.target):
			push_error("Exported edge references an unknown vertex")
			quit(1)
			return
	print("PinGODOT smoke test passed: %d vertices, %d edges" % [graph.vertices.size(), graph.edges.size()])
	quit()
