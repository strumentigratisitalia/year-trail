#!/bin/sh
# Ricrea dati/, font e mp4-muxer.js. Serve node, python3, numpy e shapely.
# Lancialo da questa cartella: sh rigenera.sh
set -e
npm install --no-audit --no-fund --ignore-scripts
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
curl -fsSL $NE/ne_10m_admin_0_boundary_lines_land.geojson -o b10.json
curl -fsSL $NE/ne_50m_admin_0_countries.geojson -o c50.json
curl -fsSL $NE/ne_10m_populated_places.geojson -o pp.json
curl -fsSL https://raw.githubusercontent.com/openpolis/geojson-italy/master/geojson/limits_IT_regions.geojson -o reg.json
mkdir -p ../dati
node citta.js
python3 terre.py
python3 luoghi.py
cp node_modules/mp4-muxer/build/mp4-muxer.js ..
cp node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2 ..
cp node_modules/@fontsource-variable/figtree/files/figtree-latin-ext-wght-normal.woff2 ..
