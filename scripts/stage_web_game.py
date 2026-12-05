"""Stage the upstream coin collector and add the Showcase's browser adapter."""
import argparse
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile

COMMIT = "4c6d6fc9447a1f6ce6e521c7dbc4da237a17fc2f"
SAMPLE = "Godot/example/teste-pingodot"
TOUCH = '''
var showcase_touch := -1
var showcase_target := Vector2.ZERO

func _input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		if event.pressed and showcase_touch == -1:
			if game_finished:
				restart_game()
			showcase_touch = event.index
			showcase_target = event.position
		elif not event.pressed and event.index == showcase_touch:
			showcase_touch = -1
	elif event is InputEventScreenDrag and event.index == showcase_touch:
		showcase_target = event.position


'''
BRIDGE = '''
	elif OS.has_feature("web"):
		var window = JavaScriptBridge.get_interface("window")
		window.parent.postMessage(
			"pingodot-export:" + FileAccess.get_file_as_string(PROVENANCE_FILE),
			str(window.location.origin)
		)
'''
PRESET = '''[preset.0]

name="Web"
platform="Web"
runnable=true
dedicated_server=false
export_filter="all_resources"
include_filter=""
exclude_filter=""
export_path=""
[preset.0.options]

variant/extensions_support=false
variant/thread_support=false
vram_texture_compression/for_desktop=true
vram_texture_compression/for_mobile=false
html/canvas_resize_policy=2
progressive_web_app/enabled=false
'''

def replace_once(text, original, replacement):
    if text.count(original) != 1:
        raise ValueError("Upstream anchor changed: " + original[:40])
    return text.replace(original, replacement)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("upstream", type=Path)
    parser.add_argument("project", type=Path)
    args = parser.parse_args()
    project = args.project.resolve()
    if project.exists():
        raise SystemExit("Provide a fresh output directory")
    with tempfile.TemporaryDirectory(dir=project.parent) as scratch:
        archive = Path(scratch) / "example.tar"
        with archive.open("wb") as handle:
            subprocess.run(
                ["git", "-C", str(args.upstream), "archive", COMMIT, SAMPLE],
                stdout=handle, check=True,
            )
        with tarfile.open(archive) as handle:
            handle.extractall(scratch, filter="data")
        shutil.copytree(Path(scratch) / SAMPLE, project)
    path = project / "Main.gd"
    script = path.read_text(encoding="utf-8")
    script = replace_once(script, "func _ready() -> void:", TOUCH + "func _ready() -> void:")
    target = "\tvar current_speed := BOOST_SPEED if boost_active else NORMAL_SPEED"
    script = replace_once(script, target,
        "\tif showcase_touch != -1 and player.position.distance_to(showcase_target) > 8.0:\n"
        "\t\tdirection = player.position.direction_to(showcase_target)\n\n" + target)
    export = '\t\tpush_error("Nao foi possivel exportar a coleta do Manager")'
    script = replace_once(script, export, export + BRIDGE.rstrip())
    path.write_text(script, encoding="utf-8", newline="\n")
    (project / "export_presets.cfg").write_text(PRESET, encoding="utf-8", newline="\n")

if __name__ == "__main__":
    main()
