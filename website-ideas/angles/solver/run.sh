#!/bin/sh
# usage: ./run.sh solve.py all
exec uv run -q --with numpy --with scipy --with numba --with pillow python "$@"
