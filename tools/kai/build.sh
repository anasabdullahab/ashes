#!/bin/bash
# Rebuild Kai: bash tools/kai/build.sh
cd "$(dirname "$0")" || exit 1
N="../../../AshesOfIronvale/new_"
PY=python
$PY -c 'import numpy' 2>/dev/null || PY="/c/Program Files/Blender Foundation/Blender 5.3/5.3/python/bin/python.exe"
mkdir -p ../../public/assets/models
"$PY" build_kai.py "$N/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb" "$N/Universal Animation Library 2[Standard]/Unreal-Godot/UAL2_Standard.glb" face.png ../../public/assets/models/kai.glb
