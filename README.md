# Google Earth Engine for Marine Science

**Exploring marine ecosystems through geospatial science and cloud computing.**

Akshay Chaitanya Talachintala  
Master of Marine Biology | James Cook University  
MB5370 — Techniques in Marine Science 1, 2026

## Overview

This repository explores Google Earth Engine (GEE) as a platform for marine ecological research, remote sensing and global-scale spatial analysis.

It brings together foundational JavaScript workflows and three scientific investigations, extending workshop concepts into interactive applications and reproducible analytical outputs.

## Scientific Projects

### 01 | Bathyscape Atlas

**Global deep-ocean ecosystem mapping and hydrothermal vent distribution**

![Bathyscape Atlas](figures/bathyscape_atlas/Figure_06_Ecosystems_and_Vents.png)

An interactive scientific atlas integrating global bathymetry, seabed slope and hydrothermal vent observations to explore the spatial structure of deep-ocean environments.

- Depth- and slope-based ecosystem classification.
- Hydrothermal vent distribution and environmental inspection.
- Ecosystem area and relative vent representation.
- Interactive mapping and scientific visualisation.

[Launch Application](https://mb5370-1.projects.earthengine.app/view/bathyscape-atlas) · [Source Code](scripts/05_bathyscape_atlas.js) · [Figures](figures/bathyscape_atlas/) · [Results](results/bathyscape_atlas/)

### 02 | Coastal Environmental Change

**Satellite-derived nightlights and population dynamics**

![Global Nightlight Change](figures/nightlights/01_global_nightlights.png)

An exploration of coastal environmental change through nighttime illumination (2000–2013) and population count differences (2000–2015), including a regional case study of Shanghai and the Yangtze River estuary.

- Temporal raster differencing.
- Coastal grid-based spatial aggregation.
- Global and regional change visualisation.

Global aggregation encountered Earth Engine computational limits. The global nightlight visualisation uses lecturer-provided precomputed results, while regional changes were calculated independently. Global population aggregation remains incomplete.

[Analysis](scripts/06_nightlights_analysis.js) · [Results Workflow](scripts/07_nightlights_results.js) · [Figures](figures/nightlights/)

### 03 | ReefStation Explorer 2.0

**Multiscale coral reef habitat and research station assessment**

An interactive application investigating shallow reef habitat availability and composition across ten marine research station locations.

- Spatial assessment at 400, 800 and 1,200 m.
- Benthic and geomorphic habitat composition.
- Habitat richness, Shannon diversity and evenness.
- Research station ranking and spatial sensitivity.

Carrie Bow Cay, Belize, ranked first in the original 800 m analysis, with approximately **39.01 ha of mapped coral/algae habitat**.

[Launch Application](https://mb5370-1.projects.earthengine.app/view/reefstation-explorer) · [Source Code](scripts/08_reefstation_explorer.js) · [Analytical Results](results/reefstation_explorer/)

## Repository Structure

    google-earth-engine-marine-science/
    ├── scripts/
    │   ├── 01–04  Foundational GEE workshops
    │   ├── 05     Bathyscape Atlas
    │   ├── 06–07  Coastal environmental change
    │   └── 08     ReefStation Explorer 2.0
    ├── figures/
    │   ├── bathyscape_atlas/
    │   └── nightlights/
    ├── results/
    │   ├── bathyscape_atlas/
    │   └── reefstation_explorer/
    └── README.md

## Data Sources

| Dataset | Scientific application |
|---|---|
| NOAA ETOPO1 | Bathymetry and seabed slope |
| InterRidge Vent Database v3.4 | Hydrothermal vent distribution |
| Natural Earth v5.1.1 | Land masking |
| NOAA DMSP-OLS | Nighttime illumination |
| CIESIN GPW v4.11 | Population change |
| Allen Coral Atlas v2.0 | Reef habitat classification |
| MB5370 teaching assets | Coastal grids and precomputed nightlight results |
| UQ Intertidal coastline asset | Coastal grid selection |

External vector datasets are kept separately. The asset IDS and analysis parameters are all logged in the source scripts.

## Reproducibility

Scripts are written for the [Google Earth Engine Code Editor](https://code.earthengine.google.com/) using the JavaScript API.

1. Open up the relevant script in Earth Engine.
2. Confirm access to external datasets and asset dependencies.
3. Set up project specific asset paths and export destinations.
4. Run the workflow and examine the resulting maps and analysis outputs.

The git history records the migration and the organisation of the scripts and outputs from the original Earth Engine repo.

## Scientific Considerations

Deep ocean ecosystem classes are environmental proxies based on depth and slope. Nighttime illumination is an indirect proxy for human activity. The Allen Coral Atlas coral/algae classifications do not represent measured live coral cover and the habitat diversity metrics do not represent species diversity.

## Acknowledgements

Developed in MB5370 - Techniques in Marine Science 1 at James Cook University, as a follow-up to the Global Scale Analysis workshops run by Dr Nicholas Murray.

---

*Marine ecology · Spatial analysis · Remote sensing · Scientific computing*
