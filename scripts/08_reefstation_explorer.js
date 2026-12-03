// ==================================================
// CORAL REEF RESEARCH STATION SUITABILITY
// MB5370 - Techniques in Marine Science 1
// Workshop 4 - Allen Coral Atlas
// ==================================================

// SECTION 1: GLOBAL VARIABLES

Map.setOptions('SATELLITE');
Map.setCenter(151.914, -23.441, 14);

// Maximum unsupported snorkelling distance (m)
var distance = 800;

// Import Allen Coral Atlas v2.0
var aca = ee.Image('ACA/reef_habitat/v2_0');

print('Allen Coral Atlas metadata:', aca);


// SECTION 2: RESEARCH STATION LOCATIONS

// Function to create a research station feature
function createStation(name, longitude, latitude) {
  return ee.Feature(
    ee.Geometry.Point([longitude, latitude]),
    {
      Station: name,
      Longitude: longitude,
      Latitude: latitude
    }
  );
}

// Five research stations provided in the workbook

var heron = createStation(
  'Heron Island', 151.91400746, -23.44100605
);

var hamilton = createStation(
  'Hamilton Island', 148.95757924, -20.34639327
);

var lizard = createStation(
  'Lizard Island', 145.44647541, -14.66767257
);

var daydream = createStation(
  'Daydream Island', 148.81555647, -20.25161732
);

var orpheus = createStation(
  'Orpheus Island', 146.49992691, -18.63411616
);

// Combine stations into a FeatureCollection
var field_stations = ee.FeatureCollection([
  heron,
  hamilton,
  lizard,
  daydream,
  orpheus
]);

print('Research stations:', field_stations);
print('Number of stations:', field_stations.size());


// SECTION 3: ALLEN CORAL ATLAS VISUALISATION

var benthic = aca.select('benthic');

Map.addLayer(
  benthic.selfMask(),
  {},
  'Benthic Habitat'
);

Map.addLayer(
  field_stations,
  {color: 'white'},
  'Research Stations'
);

// Five additional international research stations

var gump = createStation(
  'Gump Research Station', -149.82638, -17.49051
);

var palau = createStation(
  'Palau International Coral Reef Center',
  134.46630, 7.33860
);

var hoga = createStation(
  'Hoga Island', 123.76500, -5.46000
);

var marhe = createStation(
  'MaRHE Centre', 72.96528, 3.07778
);

var carrie = createStation(
  'Carrie Bow Cay', -88.08191, 16.80257
);

// Combine all ten research stations

var field_stations = ee.FeatureCollection([
  heron,
  hamilton,
  lizard,
  daydream,
  orpheus,
  gump,
  palau,
  hoga,
  marhe,
  carrie
]);

// SECTION 4: CORAL/ALGAE HABITAT EXTRACTION

// Class 15 represents coral/algae habitat
var coralBinary = benthic.eq(15);

// Mask non-coral/algae pixels
var coral = coralBinary.selfMask();

Map.addLayer(
  coral,
  {palette: ['FF6161']},
  'Coral and Algae Habitat'
);

// SECTION 5: RESEARCH STATION BUFFERS

// Test buffering on a single station
var buffered = ee.Feature(
  field_stations.first()
).buffer(distance);

// Function to buffer each station
var bufferer = function(feature) {
  return feature.buffer(distance);
};

// Apply the function to all stations
var bufferedStations = field_stations.map(bufferer);

print('Buffered stations:', bufferedStations);

// Display buffer boundaries
Map.addLayer(
  bufferedStations.style({
    color: '00FFFF',
    fillColor: '00000000',
    width: 2
  }),
  {},
  '800 m Snorkelling Buffers'
);

// SECTION 6: CORAL/ALGAE AREA CALCULATION

// Convert coral pixels into area in square metres
var coral_area = coralBinary
  .multiply(ee.Image.pixelArea())
  .rename('coral_area_m2');

// Calculate mapped benthic area for quality control
var mapped_area = benthic.gt(0)
  .multiply(ee.Image.pixelArea())
  .rename('mapped_area_m2');

// Combine area layers
var areaImage = coral_area.addBands(mapped_area);

// Sum pixel areas within each station buffer
var stationResults = areaImage.reduceRegions({
  collection: bufferedStations,
  reducer: ee.Reducer.sum(),
  scale: 5,
  crs: benthic.projection(),
  tileScale: 4
});

print('Station area results:', stationResults);

// SECTION 7: RESEARCH STATION RANKING

// Exclude stations without mapped habitat data
var validResults = stationResults
  .filter(ee.Filter.notNull([
    'coral_area_m2',
    'mapped_area_m2'
  ]))
  .filter(ee.Filter.gt('mapped_area_m2', 0));

// Convert square metres into hectares
var stationStatistics = validResults.map(function(feature) {

  var area = ee.Number(feature.get('coral_area_m2'));
  var mapped = ee.Number(feature.get('mapped_area_m2'));

  return feature.set({
    coral_area_ha: area.divide(10000),
    coral_cover_pct: area.divide(mapped).multiply(100)
  });

});

// Sort from highest to lowest coral/algae area
var rankedStations = stationStatistics
  .sort('coral_area_m2', false);

print('Ranked research stations:', rankedStations);
print('Highest ranked station:', rankedStations.first());
print('Stations with valid data:', rankedStations.size());

// SECTION 8: RESULTS VISUALISATION

var stationChart = ui.Chart.feature.byFeature(
  rankedStations,
  'Station',
  ['coral_area_ha']
)
.setChartType('BarChart')
.setSeriesNames(['Coral/algae habitat'])
.setOptions({
  title: 'Coral/Algae Habitat Within 800 m of Research Stations',
  hAxis: {
    title: 'Mapped coral/algae area (ha)',
    minValue: 0
  },
  vAxis: {
    title: 'Research station'
  },
  colors: ['#FF6161'],
  legend: {position: 'none'},
  height: 500,
  chartArea: {
    width: 1000,
height: 550,
chartArea: {
  left: 240,
  top: 60,
  width: '65%',
  height: '75%'
}
  }
});

print(stationChart);

// SECTION 9: EXPORT RESULTS

Export.table.toDrive({
  collection: rankedStations,
  description: 'ACA_Research_Station_Ranking',
  folder: 'MB5370_Allen_Coral_Atlas',
  fileNamePrefix: 'research_station_ranking',
  fileFormat: 'CSV',
  selectors: [
    'Station',
    'Longitude',
    'Latitude',
    'coral_area_m2',
    'coral_area_ha',
    'mapped_area_m2',
    'coral_cover_pct'
  ]
});

// SECTION 10: HIGHEST-RANKED RESEARCH STATION

var bestStation = ee.Feature(rankedStations.first());

Map.centerObject(bestStation, 14);

Map.addLayer(
  ee.FeatureCollection([bestStation]).style({
    color: '00FFFF',
    fillColor: '00000000',
    width: 2
  }),
  {},
  'Highest-ranked research station'
);

// =====================================================
// SECTION 10: REEFSTATION EXPLORER
// Interactive Research Station Dashboard
// =====================================================

// 10.1 Dashboard configuration

var theme = {
  background: '#F5F3EA',
  card: '#E2EBE3',
  accent: '#174C46',
  text: '#243D38',
  muted: '#527B75',
  coral: '#E97860'
};

var reefMap = ui.Map();
reefMap.setOptions('SATELLITE');
reefMap.setControlVisibility({
  all: false,
  zoomControl: true,
  fullscreenControl: true,
  mapTypeControl: true
});

// 10.2 Map layers

reefMap.addLayer(
  benthic.selfMask(),
  {},
  'Benthic habitats'
);

reefMap.addLayer(
  benthic.eq(15).selfMask(),
  {palette: [theme.coral]},
  'Coral/algae habitat',
  false
);

// 10.3 Sidebar

var sidebar = ui.Panel({
  style: {
    width: '340px',
    padding: '12px',
    backgroundColor: theme.background
  }
});

function heading(text) {
  return ui.Label(text, {
    fontSize: '12px',
    fontWeight: 'bold',
    color: theme.accent,
    backgroundColor: theme.background,
    margin: '18px 0 8px 0'
  });
}

function description(text) {
  return ui.Label(text, {
    fontSize: '12px',
    color: theme.muted,
    backgroundColor: theme.background,
    whiteSpace: 'pre-wrap'
  });
}

sidebar.add(ui.Label('REEFSTATION EXPLORER', {
  fontSize: '22px',
  fontWeight: 'bold',
  color: theme.accent,
  backgroundColor: theme.background
}));

sidebar.add(description(
  'Global Coral Reef Research Station Assessment'
));

sidebar.add(description(
  'Explore mapped coral/algae habitat within 800 m ' +
  'of ten candidate research stations.'
));

// 10.4 Research overview

sidebar.add(heading('01 / RESEARCH OVERVIEW'));

sidebar.add(description(
  '10 research stations | 800 m radius\n' +
  'Allen Coral Atlas v2.0 | Benthic habitat'
));

// 10.5 Interactive station selector

sidebar.add(heading('02 / STATION EXPLORER'));

var stationSelector = ui.Select({
  placeholder: 'Select a research station',
  style: {stretch: 'horizontal'}
});

sidebar.add(stationSelector);

// 10.6 Dynamic station statistics

sidebar.add(heading('03 / HABITAT ANALYSIS'));

var stationStats = ui.Label('Select a station...', {
  color: theme.text,
  backgroundColor: theme.card,
  padding: '12px',
  stretch: 'horizontal',
  whiteSpace: 'pre-wrap',
  fontSize: '13px'
});

sidebar.add(stationStats);

var bufferLayer = ui.Map.Layer(
  ee.Image(),
  {},
  'Selected station buffer'
);

reefMap.layers().add(bufferLayer);

stationSelector.onChange(function(name) {

  var selected = ee.Feature(
    rankedStations
      .filter(ee.Filter.eq('Station', name))
      .first()
  );

  var selectedBuffer = ee.FeatureCollection([
    selected
  ]);

  bufferLayer.setEeObject(
    selectedBuffer.style({
      color: 'FFFFFF',
      fillColor: '00000000',
      width: 2
    })
  );

  reefMap.centerObject(selected, 14);

  stationStats.setValue('Loading station statistics...');

  selected.toDictionary().evaluate(function(p) {

    if (stationSelector.getValue() !== name) return;

    if (!p) {
      stationStats.setValue('Statistics unavailable.');
      return;
    }

    stationStats.setValue(
      p.Station + '\n\n' +
      'Coral/algae area: ' +
      p.coral_area_ha.toFixed(2) + ' ha\n\n' +
      'Mapped benthic area: ' +
      (p.mapped_area_m2 / 10000).toFixed(2) +
      ' ha\n\n' +
      'Coral/algae habitat share: ' +
      p.coral_cover_pct.toFixed(2) + '%'
    );

  });

});

// Populate station names in ranked order

rankedStations.aggregate_array('Station')
  .evaluate(function(names) {
    stationSelector.items().reset(names);
    stationSelector.setValue(names[0]);
  });

// 10.7 Comparative research chart

sidebar.add(heading('04 / STATION RANKINGS'));

var dashboardChart = ui.Chart.feature.byFeature(
  rankedStations,
  'Station',
  ['coral_area_ha']
)
.setChartType('BarChart')
.setSeriesNames(['Coral/algae habitat'])
.setOptions({
  backgroundColor: theme.card,
  colors: [theme.coral],
  legend: {position: 'none'},
  hAxis: {
    title: 'Mapped habitat (ha)',
    minValue: 0,
    textStyle: {color: theme.text, fontSize: 10},
    titleTextStyle: {color: theme.text},
    gridlines: {color: '#CADBD0'}
  },
  vAxis: {
    textStyle: {color: theme.text, fontSize: 9}
  },
  chartArea: {
    left: 125,
    top: 15,
    width: '52%',
    height: '82%'
  }
});

dashboardChart.style().set({
  stretch: 'horizontal',
  height: '340px'
});

sidebar.add(dashboardChart);

// 10.8 Methodology

sidebar.add(heading('05 / ABOUT THE ANALYSIS'));

sidebar.add(description(
  'Stations are ranked by mapped coral/algae habitat ' +
  'area within an 800 m buffer. Habitat availability ' +
  'is used as a spatial indicator of potential fieldwork ' +
  'suitability, not a direct measurement of live coral ' +
  'cover or logistical feasibility.'
));

sidebar.add(heading('DEVELOPED BY'));

sidebar.add(description(
  'Akshay Chaitanya\n' +
  'Master of Marine Biology\n' +
  'James Cook University | 2026\n' +
  'MB5370 - Techniques in Marine Science 1\n\n' +
  'ReefStation Explorer | Version 1.0'
));

// 10.9 Map legend

var reefLegend = ui.Panel({
  style: {
    position: 'bottom-right',
    padding: '10px',
    backgroundColor: theme.background
  }
});

reefLegend.add(ui.Label('BENTHIC HABITATS', {
  color: theme.accent,
  fontWeight: 'bold',
  backgroundColor: theme.background
}));

function legendRow(color, name) {

  return ui.Panel([
    ui.Label('', {
      backgroundColor: color,
      padding: '8px',
      margin: '3px 8px 3px 0'
    }),
    ui.Label(name, {
      color: theme.text,
      backgroundColor: theme.background,
      fontSize: '11px'
    })
  ], ui.Panel.Layout.flow('horizontal'), {
    backgroundColor: theme.background
  });

}

reefLegend.add(legendRow('#FF6161', 'Coral/algae'));
reefLegend.add(legendRow('#FFFFBE', 'Sand'));
reefLegend.add(legendRow('#E0D05E', 'Rubble'));
reefLegend.add(legendRow('#B19C3A', 'Rock'));
reefLegend.add(legendRow('#668438', 'Seagrass'));
reefLegend.add(legendRow('#9BCC4F', 'Microalgal mats'));
reefLegend.add(legendRow('#FFFFFF', '800 m station buffer'));

reefMap.add(reefLegend);

// 10.10 Launch dashboard

ui.root.clear();

ui.root.add(ui.SplitPanel({
  firstPanel: sidebar,
  secondPanel: reefMap,
  orientation: 'horizontal',
  wipe: false,
  style: {stretch: 'both'}
}));

/************************************************************
 * REEFSTATION EXPLORER 2.0
 * Global Reef Habitat Intelligence
 *
 * MB5370 - Techniques in Marine Science 1
 *
 * Independent extension:
 * - Benthic habitat composition
 * - Geomorphic zonation
 * - Reef extent
 * - Habitat diversity and richness
 * - Sampling radius sensitivity
 * - Interactive research planning dashboard
 ************************************************************/


// ==========================================================
// 11. ADVANCED ANALYSIS SETTINGS
// ==========================================================

var v2ACA = ee.Image('ACA/reef_habitat/v2_0');

var v2Benthic = v2ACA.select('benthic');
var v2Geomorphic = v2ACA.select('geomorphic');
var v2Reef = v2ACA.select('reef_mask');

var v2Scale = 5;

var v2Radii = [400, 800, 1200];

var v2Stations = field_stations;

var v2Export = true;


// ==========================================================
// 12. HABITAT CLASSIFICATION
// ==========================================================

var v2Habitat = [
  {code: 15, key: 'coral', name: 'Coral/algae',
    color: '#FF6161'},

  {code: 14, key: 'seagrass', name: 'Seagrass',
    color: '#00E676'},

  {code: 11, key: 'sand', name: 'Sand',
    color: '#FFFFBE'},

  {code: 12, key: 'rubble', name: 'Rubble',
    color: '#E0D05E'},

  {code: 13, key: 'rock', name: 'Rock',
    color: '#B19C3A'},

  {code: 18, key: 'microalgae', name: 'Microalgal mats',
    color: '#9BCC4F'}
];

var v2Zones = [
  {code: 11, key: 'shallow_lagoon',
    name: 'Shallow lagoon', color: '#77D0FC'},

  {code: 12, key: 'deep_lagoon',
    name: 'Deep lagoon', color: '#2CA2F9'},

  {code: 13, key: 'inner_flat',
    name: 'Inner reef flat', color: '#C5A7CB'},

  {code: 14, key: 'outer_flat',
    name: 'Outer reef flat', color: '#92739D'},

  {code: 15, key: 'crest',
    name: 'Reef crest', color: '#614272'},

  {code: 16, key: 'terrestrial_flat',
    name: 'Terrestrial reef flat', color: '#FBDEFB'},

  {code: 21, key: 'sheltered_slope',
    name: 'Sheltered reef slope', color: '#10BDA6'},

  {code: 22, key: 'reef_slope',
    name: 'Reef slope', color: '#288471'},

  {code: 23, key: 'plateau',
    name: 'Plateau', color: '#CD6812'},

  {code: 24, key: 'back_slope',
    name: 'Back reef slope', color: '#BEFBFF'},

  {code: 25, key: 'patch_reef',
    name: 'Patch reef', color: '#FFBA15'}
];


// ==========================================================
// 13. MULTIBAND HABITAT AREA IMAGE
// ==========================================================

// Convert each habitat class into an area image.
// All area bands are expressed in hectares.
//
// Zero means no mapped pixels of that class.
// Unmapped areas are NOT confirmed habitat absences.

var v2PixelHa = ee.Image.pixelArea().divide(10000);

function v2AreaBand(image, code, name) {

  return image.eq(code)
    .unmask(0)
    .multiply(v2PixelHa)
    .rename(name);

}

var v2AreaBands = [];

v2Habitat.forEach(function(h) {

  v2AreaBands.push(
    v2AreaBand(
      v2Benthic,
      h.code,
      h.key + '_ha'
    )
  );

});

v2Zones.forEach(function(z) {

  v2AreaBands.push(
    v2AreaBand(
      v2Geomorphic,
      z.code,
      z.key + '_ha'
    )
  );

});

v2AreaBands.push(
  v2AreaBand(v2Reef, 1, 'reef_extent_ha')
);

var v2AreaImage = ee.Image.cat(v2AreaBands);

print('V2: Habitat area image', v2AreaImage);


// ==========================================================
// 14. MULTISCALE STATION BUFFERS
// ==========================================================

// The primary research radius remains 800 m.
// Other radii are hypothetical sensitivity scenarios.

var v2Buffers = ee.FeatureCollection([]);

v2Radii.forEach(function(radius) {

  var buffers = v2Stations.map(function(station) {

    var coords = station.geometry().coordinates();

    var buffer = station.buffer(radius, 1);

    return buffer.set({

      radius_m: radius,

      Longitude: coords.get(0),

      Latitude: coords.get(1),

      buffer_area_ha:
        buffer.geometry().area(1).divide(10000)

    });

  });

  v2Buffers = v2Buffers.merge(buffers);

});

print('V2: Number of station-radius combinations',
  v2Buffers.size());


// ==========================================================
// 15. CALCULATE ALL HABITAT AREAS
// ==========================================================

// One multiband reduction rather than separate
// reductions for every individual habitat.

var v2RawResults = v2AreaImage.reduceRegions({

  collection: v2Buffers,

  reducer: ee.Reducer.sum(),

  scale: v2Scale,

  crs: v2Benthic.projection(),

  tileScale: 4

});


// ==========================================================
// 16. ECOLOGICAL METRICS
// ==========================================================

function v2Number(feature, property) {

  var value = feature.get(property);

  return ee.Number(
    ee.Algorithms.If(value, value, 0)
  );

}

var v2Results = v2RawResults.map(function(feature) {

  var total = ee.Number(0);

  var geomorphicTotal = ee.Number(0);

  var richness = ee.Number(0);

  var diversity = ee.Number(0);

  // Total classified benthic area.

  v2Habitat.forEach(function(h) {

    total = total.add(
      v2Number(feature, h.key + '_ha')
    );

  });

  // Total classified geomorphic area.

  v2Zones.forEach(function(z) {

    geomorphicTotal = geomorphicTotal.add(
      v2Number(feature, z.key + '_ha')
    );

  });

  // Avoid division by zero.

  var safeTotal = total.max(0.000000001);

  var safeGeomorphic =
    geomorphicTotal.max(0.000000001);

  // Calculate proportional composition,
  // habitat richness and Shannon diversity.

  v2Habitat.forEach(function(h) {

    var area = v2Number(
      feature, h.key + '_ha'
    );

    var p = area.divide(safeTotal);

    richness = richness.add(area.gt(0));

    diversity = diversity.subtract(
      p.multiply(p.max(0.000000001).log())
    );

    feature = feature.set(
      h.key + '_pct',
      ee.Algorithms.If(
        total.gt(0),
        p.multiply(100),
        null
      )
    );

  });

  // Geomorphic proportional composition.

  v2Zones.forEach(function(z) {

    var area = v2Number(
      feature, z.key + '_ha'
    );

    feature = feature.set(
      z.key + '_pct',
      ee.Algorithms.If(
        geomorphicTotal.gt(0),
        area.divide(safeGeomorphic).multiply(100),
        null
      )
    );

  });

  var bufferArea = v2Number(
    feature, 'buffer_area_ha'
  );

  var evenness = ee.Algorithms.If(
    richness.gt(1),
    diversity.divide(richness.max(2).log()),
    null
  );

  return feature.set({

    mapped_benthic_ha: total,

    mapped_geomorphic_ha: geomorphicTotal,

    habitat_richness: richness,

    shannon_diversity: ee.Algorithms.If(
      total.gt(0), diversity, null
    ),

    habitat_evenness: evenness,

    benthic_mapping_pct:
      total.divide(bufferArea).multiply(100),

    reef_extent_pct:
      v2Number(feature, 'reef_extent_ha')
        .divide(bufferArea).multiply(100),

    has_benthic_data: total.gt(0)

  });

});


// ==========================================================
// 17. PRIMARY 800 M RESULTS AND RANKINGS
// ==========================================================

var v2Primary = v2Results.filter(
  ee.Filter.eq('radius_m', 800)
);

var v2ValidPrimary = v2Primary.filter(
  ee.Filter.eq('has_benthic_data', 1)
);

var v2CoralRanking = v2ValidPrimary.sort(
  'coral_ha', false
);

var v2SeagrassRanking = v2ValidPrimary.sort(
  'seagrass_ha', false
);

var v2DiversityRanking = v2ValidPrimary.sort(
  'shannon_diversity', false
);

print('V2: Primary 800 m results', v2Primary);

print('V2: Highest coral/algae area',
  v2CoralRanking.first());

print('V2: Highest seagrass area',
  v2SeagrassRanking.first());

print('V2: Highest habitat diversity',
  v2DiversityRanking.first());


// ==========================================================
// 18. COMPARATIVE RESEARCH CHARTS
// ==========================================================

var v2HabitatProperties = v2Habitat.map(
  function(h) {
    return h.key + '_ha';
  }
);

var v2HabitatNames = v2Habitat.map(
  function(h) {
    return h.name;
  }
);

var v2HabitatColors = v2Habitat.map(
  function(h) {
    return h.color;
  }
);

var v2CompositionChart =
  ui.Chart.feature.byFeature({

    features: v2CoralRanking,

    xProperty: 'Station',

    yProperties: v2HabitatProperties

  })
  .setChartType('ColumnChart')
  .setSeriesNames(v2HabitatNames)
  .setOptions({

    title: 'Benthic habitat composition - 800 m',

    isStacked: true,

    colors: v2HabitatColors,

    hAxis: {
      title: 'Research station',
      slantedText: true,
      slantedTextAngle: 45
    },

    vAxis: {title: 'Habitat area (ha)'},

    legend: {position: 'top'}

  });

print(v2CompositionChart);


var v2SeagrassChart =
  ui.Chart.feature.byFeature({

    features: v2SeagrassRanking,

    xProperty: 'Station',

    yProperties: ['seagrass_ha']

  })
  .setChartType('BarChart')
  .setOptions({

    title: 'Seagrass availability - 800 m',

    colors: ['#00E676'],

    hAxis: {title: 'Mapped seagrass area (ha)'},

    legend: {position: 'none'}

  });

print(v2SeagrassChart);


var v2DiversityChart =
  ui.Chart.feature.byFeature({

    features: v2DiversityRanking,

    xProperty: 'Station',

    yProperties: ['shannon_diversity']

  })
  .setChartType('BarChart')
  .setOptions({

    title: 'Shannon habitat diversity - 800 m',

    colors: ['#174C46'],

    hAxis: {title: "Shannon H'"},

    legend: {position: 'none'}

  });

print(v2DiversityChart);


// ==========================================================
// 19. EXPORT ADVANCED DATASET
// ==========================================================

if (v2Export) {

  var v2ExportFields = [

    'Station',
    'Longitude',
    'Latitude',
    'radius_m',
    'buffer_area_ha',

    'mapped_benthic_ha',
    'mapped_geomorphic_ha',
    'benthic_mapping_pct',

    'reef_extent_ha',
    'reef_extent_pct',

    'habitat_richness',
    'shannon_diversity',
    'habitat_evenness',
    'has_benthic_data'

  ];

  v2Habitat.forEach(function(h) {

    v2ExportFields.push(h.key + '_ha');

    v2ExportFields.push(h.key + '_pct');

  });

  v2Zones.forEach(function(z) {

    v2ExportFields.push(z.key + '_ha');

    v2ExportFields.push(z.key + '_pct');

  });

  Export.table.toDrive({

    collection: v2Results,

    description: 'ReefStation_V2_Habitat_Analysis',

    folder: 'MB5370_Allen_Coral_Atlas',

    fileNamePrefix: 'reefstation_multiscale_analysis',

    fileFormat: 'CSV',

    selectors: v2ExportFields

  });

}


// ==========================================================
// 20. GEOTIFF EXPORT - ORPHEUS ISLAND
// ==========================================================

// Completes the raster export exercise in Section 5.6.

var v2Orpheus = ee.Geometry.Point([
  146.49992691,
  -18.63411616
]).buffer(800, 1);

if (v2Export) {

  Export.image.toDrive({

    image: v2ACA
      .select(['benthic', 'geomorphic', 'reef_mask'])
      .toUint8()
      .clip(v2Orpheus),

    description: 'ACA_Orpheus_Island_GeoTIFF',

    folder: 'MB5370_Allen_Coral_Atlas',

    fileNamePrefix: 'aca_orpheus_800m',

    region: v2Orpheus.bounds(1),

    scale: 5,

    crs: 'EPSG:32755',

    maxPixels: 1e8,

    fileFormat: 'GeoTIFF'

  });

}


// ==========================================================
// 21. REEFSTATION EXPLORER 2.0 - USER INTERFACE
// ==========================================================

var v2Theme = {

  background: '#F5F3EA',

  card: '#E2EBE3',

  accent: '#174C46',

  text: '#243D38',

  muted: '#527B75',

  coral: '#FF6161',

  seagrass: '#00E676'

};

var v2Map = ui.Map();

v2Map.setOptions('SATELLITE');

v2Map.setCenter(-88.08191, 16.80257, 15);

v2Map.setControlVisibility({
  all: false,
  zoomControl: true,
  scaleControl: true,
  mapTypeControl: true
});

var v2Panel = ui.Panel({

  style: {

    width: '390px',

    padding: '16px',

    backgroundColor: v2Theme.background

  }

});

function v2Heading(text) {

  return ui.Label(text, {

    fontWeight: 'bold',

    fontSize: '15px',

    color: v2Theme.accent,

    backgroundColor: v2Theme.background,

    margin: '16px 0 6px 0'

  });

}

function v2Note(text) {

  return ui.Label(text, {

    fontSize: '11px',

    color: v2Theme.muted,

    backgroundColor: v2Theme.background,

    whiteSpace: 'pre-wrap'

  });

}

v2Panel.add(ui.Label(

  'ReefStation Explorer 2.0',

  {

    fontSize: '25px',

    fontWeight: 'bold',

    color: v2Theme.accent,

    backgroundColor: v2Theme.background

  }

));

v2Panel.add(v2Note(
  'GLOBAL REEF HABITAT INTELLIGENCE'
));

v2Panel.add(v2Note(

  'Explore mapped reef habitats and compare ' +
  'marine research stations across sampling radii.'

));


// ==========================================================
// 22. INTERACTIVE CONTROLS
// ==========================================================

v2Panel.add(v2Heading('Research station'));

var v2StationSelect = ui.Select({

  placeholder: 'Loading stations...',

  style: {stretch: 'horizontal'}

});

v2Panel.add(v2StationSelect);

v2Panel.add(v2Heading('Sampling radius'));

var v2RadiusSelect = ui.Select({

  items: ['400', '800', '1200'],

  value: '800',

  style: {stretch: 'horizontal'}

});

v2Panel.add(v2RadiusSelect);

v2Panel.add(v2Note(

  '800 m is the primary research radius. ' +
  'Other distances are analytical scenarios only.'

));

v2Panel.add(v2Heading('Map theme'));

var v2LayerSelect = ui.Select({

  items: [

    'Benthic habitat',
    'Geomorphic zones',
    'Reef extent',
    'Coral/algae only',
    'Seagrass only',
    'Sand only',
    'Rubble only',
    'Rock only',
    'Microalgal mats only'

  ],

  value: 'Benthic habitat',

  style: {stretch: 'horizontal'}

});

v2Panel.add(v2LayerSelect);

var v2Status = v2Note('Loading analysis...');

v2Panel.add(v2Status);

var v2StatsPanel = ui.Panel({

  style: {
    backgroundColor: v2Theme.background
  }

});

var v2ChartPanel = ui.Panel({

  style: {
    backgroundColor: v2Theme.background
  }

});

v2Panel.add(v2StatsPanel);

v2Panel.add(v2ChartPanel);


// ==========================================================
// 23. DYNAMIC MAP LEGEND
// ==========================================================

var v2Legend = ui.Panel({

  style: {

    position: 'bottom-right',

    padding: '10px',

    backgroundColor: v2Theme.background

  }

});

v2Map.add(v2Legend);

function v2LegendRow(color, name) {

  return ui.Panel({

    widgets: [

      ui.Label('', {

        backgroundColor: color,

        padding: '8px',

        margin: '3px 8px 3px 0'

      }),

      ui.Label(name, {

        fontSize: '11px',

        color: v2Theme.text,

        backgroundColor: v2Theme.background,

        margin: '3px 0'

      })

    ],

    layout: ui.Panel.Layout.Flow('horizontal'),

    style: {
      backgroundColor: v2Theme.background
    }

  });

}

function v2UpdateLegend(mode) {

  v2Legend.clear();

  v2Legend.add(ui.Label(mode, {

    fontWeight: 'bold',

    color: v2Theme.accent,

    backgroundColor: v2Theme.background

  }));

  if (mode === 'Benthic habitat') {

    v2Habitat.forEach(function(h) {

      v2Legend.add(
        v2LegendRow(h.color, h.name)
      );

    });

  } else if (mode === 'Geomorphic zones') {

    v2Zones.forEach(function(z) {

      v2Legend.add(
        v2LegendRow(z.color, z.name)
      );

    });

  } else if (mode === 'Reef extent') {

    v2Legend.add(
      v2LegendRow('#FFFFFF', 'Mapped reef')
    );

  } else {

    v2Habitat.forEach(function(h) {

      if (mode === h.name + ' only') {

        v2Legend.add(
          v2LegendRow(h.color, h.name)
        );

      }

    });

  }

  v2Legend.add(
    v2LegendRow('#00D9FF', 'Selected buffer')
  );

}


// ==========================================================
// 24. DYNAMIC MAP RENDERING
// ==========================================================

function v2UpdateMap() {

  var stationName = v2StationSelect.getValue();

  if (!stationName) return;

  var radius = Number(v2RadiusSelect.getValue());

  var mode = v2LayerSelect.getValue();

  var station = ee.Feature(

    v2Stations.filter(
      ee.Filter.eq('Station', stationName)
    ).first()

  );

  var buffer = station.geometry().buffer(radius, 1);

  // Local display extent reduces map workload.

  var displayRegion = buffer.buffer(1500, 1);

  v2Map.layers().reset([]);

  if (mode === 'Benthic habitat') {

    v2Map.addLayer(

      v2Benthic.remap(
  [15, 14, 11, 12, 13, 18],
  [1, 2, 3, 4, 5, 6]
).selfMask().clip(displayRegion),

      { min: 1,
  max: 6,
  palette: v2HabitatColors},

      'Benthic habitat'

    );

  } else if (mode === 'Geomorphic zones') {

    v2Map.addLayer(

      v2Geomorphic.selfMask().clip(displayRegion),

      {},

      'Geomorphic zones'

    );

  } else if (mode === 'Reef extent') {

    v2Map.addLayer(

      v2Reef.selfMask().clip(displayRegion),

      {palette: ['FFFFFF']},

      'Reef extent'

    );

  } else {

    v2Habitat.forEach(function(h) {

      if (mode === h.name + ' only') {

        v2Map.addLayer(

          v2Benthic.eq(h.code)
            .selfMask()
            .clip(displayRegion),

          {palette: [h.color.replace('#', '')]},

          h.name

        );

      }

    });

  }

  var outline = ee.Image(0).byte().paint({

    featureCollection: ee.FeatureCollection([
      ee.Feature(buffer)
    ]),

    color: 1,

    width: 2

  }).selfMask();

  v2Map.addLayer(

    outline,

    {palette: ['00D9FF']},

    radius + ' m buffer'

  );

  v2Map.addLayer(

    ee.FeatureCollection([station]).style({

      color: 'FFFFFF',

      pointSize: 7,

      fillColor: 'FF6161'

    }),

    {},

    'Research station'

  );

  v2Map.centerObject(buffer, 15);

  v2UpdateLegend(mode);

}


// ==========================================================
// 25. DYNAMIC STATION STATISTICS
// ==========================================================

var v2RequestID = 0;

function v2Metric(label, value, color) {

  return ui.Panel({

    widgets: [

      ui.Label(label, {

        fontSize: '11px',

        color: v2Theme.muted,

        backgroundColor: v2Theme.card

      }),

      ui.Label(value, {

        fontSize: '23px',

        fontWeight: 'bold',

        color: color || v2Theme.accent,

        backgroundColor: v2Theme.card

      })

    ],

    style: {

      backgroundColor: v2Theme.card,

      padding: '8px',

      margin: '3px 0',

      stretch: 'horizontal'

    }

  });

}

function v2Format(value, decimals) {

  if (value === null || value === undefined) {

    return 'N/A';

  }

  return Number(value).toFixed(decimals);

}

function v2UpdateStats() {

  var stationName = v2StationSelect.getValue();

  if (!stationName) return;

  var radius = Number(v2RadiusSelect.getValue());

  var request = ++v2RequestID;

  v2Status.setValue('Calculating habitat metrics...');

  v2StatsPanel.clear();

  v2ChartPanel.clear();

  var stationResults = v2Results.filter(
    ee.Filter.eq('Station', stationName)
  );

  var selected = ee.Feature(

    stationResults.filter(
      ee.Filter.eq('radius_m', radius)
    ).first()

  );

  selected.toDictionary().evaluate(

    function(data, error) {

      // Ignore responses from earlier selections.

      if (request !== v2RequestID) return;

      if (error || !data) {

        v2Status.setValue(
          'Unable to load metrics. Try again.'
        );

        print('V2 statistics error', error);

        return;

      }

      v2Status.setValue(
        stationName + ' | ' + radius + ' m'
      );

      v2StatsPanel.add(
        v2Heading('Habitat availability')
      );

      v2StatsPanel.add(v2Metric(

        'CORAL / ALGAE',

        v2Format(data.coral_ha, 2) + ' ha',

        v2Theme.coral

      ));

      v2StatsPanel.add(v2Metric(

        'SEAGRASS',

        v2Format(data.seagrass_ha, 2) + ' ha',

        v2Theme.seagrass

      ));

      v2StatsPanel.add(v2Metric(

        'MAPPED BENTHIC HABITAT',

        v2Format(data.mapped_benthic_ha, 2) + ' ha'

      ));

      v2StatsPanel.add(v2Metric(

        'REEF EXTENT',

        v2Format(data.reef_extent_ha, 2) + ' ha'

      ));

      v2StatsPanel.add(
        v2Heading('Habitat complexity')
      );

      v2StatsPanel.add(v2Metric(

        'HABITAT RICHNESS',

        data.habitat_richness + ' / 6 classes'

      ));

      v2StatsPanel.add(v2Metric(

        'SHANNON HABITAT DIVERSITY',

        v2Format(data.shannon_diversity, 3)

      ));

      v2StatsPanel.add(v2Metric(

        'HABITAT EVENNESS',

        v2Format(data.habitat_evenness, 3)

      ));

      v2StatsPanel.add(v2Note(

        'Benthic mapping covers ' +

        v2Format(data.benthic_mapping_pct, 1) +

        '% of the complete circular buffer.'

      ));

      if (!data.mapped_benthic_ha) {

        v2StatsPanel.add(v2Note(

          'No mapped benthic habitat. This does ' +
          'not establish habitat absence.'

        ));

      }

      // Benthic composition chart.

      if (data.mapped_benthic_ha > 0) {

        var habitatRows = [
          ['Habitat', 'Area (ha)']
        ];

        v2Habitat.forEach(function(h) {

          habitatRows.push([

            h.name,

            Number(data[h.key + '_ha'] || 0)

          ]);

        });

        var pie = ui.Chart(habitatRows)
          .setChartType('PieChart')
          .setOptions({

            title: 'Benthic composition',

            pieHole: 0.55,

            colors: v2HabitatColors,

            backgroundColor: v2Theme.background,

            legend: {position: 'bottom'},

            chartArea: {

              left: 10,

              top: 35,

              width: '90%',

              height: '65%'

            }

          });

        v2ChartPanel.add(
          pie.style().set('height', '250px') && pie
        );

      }

      // Geomorphic composition chart.

      if (data.mapped_geomorphic_ha > 0) {

        var zoneRows = [
          ['Geomorphic zone', 'Area (ha)']
        ];

        v2Zones.forEach(function(z) {

          var area = Number(
            data[z.key + '_ha'] || 0
          );

          if (area > 0) {

            zoneRows.push([z.name, area]);

          }

        });

        var zoneChart = ui.Chart(zoneRows)
          .setChartType('BarChart')
          .setOptions({

            title: 'Geomorphic habitat availability',

            colors: [v2Theme.accent],

            backgroundColor: v2Theme.background,

            hAxis: {title: 'Area (ha)'},

            legend: {position: 'none'},

            chartArea: {

              left: 115,

              top: 40,

              width: '55%',

              height: '70%'

            }

          });

        zoneChart.style().set('height', '270px');

        v2ChartPanel.add(zoneChart);

      }

      // Distance sensitivity chart.

      var distanceChart =
        ui.Chart.feature.byFeature({

          features: stationResults.sort('radius_m'),

          xProperty: 'radius_m',

          yProperties: [

            'coral_ha',

            'seagrass_ha',

            'mapped_benthic_ha'

          ]

        })
        .setChartType('LineChart')
        .setSeriesNames([

          'Coral/algae',

          'Seagrass',

          'All benthic habitat'

        ])
        .setOptions({

          title: 'Sampling radius sensitivity',

          colors: [

            v2Theme.coral,

            v2Theme.seagrass,

            v2Theme.accent

          ],

          pointSize: 5,

          lineWidth: 2,

          backgroundColor: v2Theme.background,

          hAxis: {title: 'Radius (m)'},

          vAxis: {title: 'Area (ha)'},

          legend: {position: 'bottom'}

        });

      distanceChart.style().set('height', '250px');

      v2ChartPanel.add(distanceChart);

      v2ChartPanel.add(v2Heading('Interpretation'));

      v2ChartPanel.add(v2Note(

        'Habitat diversity describes the variety ' +
        'and proportional distribution of mapped ' +
        'habitat classes, not species diversity.\n\n' +

        'Coral/algae is a combined habitat class, ' +
        'not a direct measurement of live coral cover.\n\n' +

        'Unmapped areas are not confirmed absences. ' +
        'Buffers do not account for currents, access ' +
        'routes, water depth or snorkelling safety.'

      ));

    }

  );

}


// ==========================================================
// 26. APPLICATION INITIALISATION
// ==========================================================

v2StationSelect.onChange(function() {

  v2UpdateMap();

  v2UpdateStats();

});

v2RadiusSelect.onChange(function() {

  v2UpdateMap();

  v2UpdateStats();

});

v2LayerSelect.onChange(function() {

  v2UpdateMap();

});

ui.root.widgets().reset([

  ui.SplitPanel({

    firstPanel: v2Panel,

    secondPanel: v2Map,

    orientation: 'horizontal',

    wipe: false,

    style: {stretch: 'both'}

  })

]);

v2Stations.aggregate_array('Station')
  .distinct()
  .sort()
  .evaluate(function(names, error) {

    if (error || !names || !names.length) {

      v2Status.setValue(
        'Unable to load research stations.'
      );

      return;

    }

    v2StationSelect.items().reset(names);

    var initialStation =

      names.indexOf('Carrie Bow Cay') !== -1

      ? 'Carrie Bow Cay'

      : names[0];

    v2StationSelect.setValue(
      initialStation, false
    );

    v2UpdateMap();

    v2UpdateStats();

  });

print('ReefStation Explorer 2.0 initialised');

print('Source: Allen Coral Atlas v2.0');

print('Spatial resolution: 5 metres');

print('Primary research radius: 800 metres');

// END OF REEFSTATION EXPLORER
