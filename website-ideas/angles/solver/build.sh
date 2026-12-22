#!/bin/sh
# rebuild everything: pictures, balance, density, grains, measurements
set -e
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
[ -f cloth.npy ] || ./run.sh cloth.py
./run.sh pictures.py; ./run.sh solve.py balance; ./run.sh solve.py mart; ./run.sh grains.py; ./run.sh grains.py measure
./run.sh pack.py
