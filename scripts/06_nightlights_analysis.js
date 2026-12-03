/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry = /* color: #d63000 */ee.Geometry.MultiPoint();
/***** End of imports. If edited, may not auto-convert in the playground. *****/
/************************************************************
 * MB5370 - Techniques in Marine Science 1
 * Module 05 - Google Earth Engine
 * Workshop 3 - Nightlights in Global Coastlines
 *
 * Objective:
 * Assess coastal development using changes in human
 * population (2000-2015) and nightlights (2000-2013).
 ************************************************************/


// ==========================================================
// 1. GLOBAL SETTINGS
// ==========================================================

// true = regional testing around Shanghai
// false = global coastal analysis

var testMode = true;

var analysisScale = 1000;

// Enable only when ready for global exports.
var runExports = false;

// Lecturer-provided precomputed results.
var showPrecomputed = true;

// Enable after your own asset exports have completed.
var showOwnResults = false;

// Replace with your actual Earth Engine asset folder.
var assetFolder = 'projects/YOUR_PROJECT_ID/assets/';

var shanghai = ee.Geometry.Rectangle(
  [120, 30, 123, 32.5]
);

Map.setOptions('SATELLITE');

if (testMode) {
  Map.setCenter(121.47, 31.23, 8);
} else {
  Map.setCenter(0, 15, 2);
}


// ==========================================================
// 2. POPULATION DATA
// ==========================================================

var population = ee.ImageCollection(
  'CIESIN/GPWv411/GPW_Population_Count'
);

var population_2000 = ee.Image(
  'CIESIN/GPWv411/GPW_Population_Count/' +
  'gpw_v4_population_count_rev11_2000_30_sec'
).select('population_count');

var population_2015 = ee.Image(
  'CIESIN/GPWv411/GPW_Population_Count/' +
  'gpw_v4_population_count_rev11_2015_30_sec'
).select('population_count');

print('Population 2000', population_2000);
print('Population 2015', population_2015);

var populationVis = {
  min: 0,
  max: 1000,
  palette: [
    'ffffe7',
    '86a192',
    '509791',
    '307296',
    '2c4484',
    '000066'
  ]
};

Map.addLayer(
  population_2000,
  populationVis,
  'Population 2000',
  false
);

Map.addLayer(
  population_2015,
  populationVis,
  'Population 2015',
  false
);


// ==========================================================
// 3. NIGHTLIGHTS DATA
// ==========================================================

var nl = ee.ImageCollection(
  'NOAA/DMSP-OLS/NIGHTTIME_LIGHTS'
);

var nl_2000 = ee.Image(
  'NOAA/DMSP-OLS/NIGHTTIME_LIGHTS/F142000'
).select(['avg_vis'], ['nightlight']);

var nl_2013 = ee.Image(
  'NOAA/DMSP-OLS/NIGHTTIME_LIGHTS/F182013'
).select(['avg_vis'], ['nightlight']);

print('Nightlights 2000', nl_2000);
print('Nightlights 2013', nl_2013);

var nighttimeLightsVis = {
  min: 0,
  max: 63,
  palette: [
    '000000',
    '29295c',
    '5c3c92',
    'd66d45',
    'ffd166',
    'ffffff'
  ]
};

Map.addLayer(
  nl_2000,
  nighttimeLightsVis,
  'Nightlights 2000',
  false
);

Map.addLayer(
  nl_2013,
  nighttimeLightsVis,
  'Nightlights 2013',
  false
);


// ==========================================================
// 4. VECTOR DATA AND COASTAL GRIDS
// ==========================================================

var grid = ee.FeatureCollection(
  'users/murrnick/mb5370/worldgrid_5deg'
);

var coast = ee.FeatureCollection(
  'projects/UQ_intertidal/dataMasks/' +
  'naturalEarthCoastline_v1'
);

// Filter locally before intersecting the coastline
// when testing, reducing unnecessary computations.

var candidateGrids = testMode
  ? grid.filterBounds(shanghai)
  : grid;

var candidateCoast = testMode
  ? coast.filterBounds(shanghai)
  : coast;

var coastGrids = candidateGrids.filterBounds(
  candidateCoast
);

if (testMode) {

  print('Regional coastal grid count',
    coastGrids.size());

  Map.addLayer(
    coastGrids.style({
      color: 'FFFFFF',
      fillColor: '00000000',
      width: 1
    }),
    {},
    'Regional coastal grids',
    false
  );

}

// Avoid rendering the complete global coastline
// and grid collection interactively.


// ==========================================================
// 5. CALCULATE TEMPORAL CHANGE
// ==========================================================

// Positive values represent increases.
// Negative values represent decreases.

var pop_change = population_2015
  .subtract(population_2000)
  .rename('population_change');

var nl_change = nl_2013
  .subtract(nl_2000)
  .rename('nightlight_change');

var popChangeVis = {
  min: -500,
  max: 500,
  palette: ['red', 'black', 'lime']
};

var nlChangeVis = {
  min: -50,
  max: 50,
  palette: ['red', 'black', 'lime']
};

if (testMode) {

  Map.addLayer(
    pop_change.clip(shanghai),
    popChangeVis,
    'Shanghai Population Change 2000-2015',
    false
  );

  Map.addLayer(
    nl_change.clip(shanghai),
    nlChangeVis,
    'Shanghai Nightlights Change 2000-2013',
    true
  );

} else {

  Map.addLayer(
    pop_change,
    popChangeVis,
    'Global Population Change',
    false
  );

  Map.addLayer(
    nl_change,
    nlChangeVis,
    'Global Nightlights Change',
    false
  );

}


// ==========================================================
// 6. REGIONAL REDUCTIONS
// ==========================================================

// Calculate mean pixel-level change for each coastal
// grid cell, following the workshop methodology.
//
// No global clipping is required because reduceRegions
// performs the calculation within each grid geometry.

var pop_changePerGrid = pop_change.reduceRegions({
  collection: coastGrids,
  reducer: ee.Reducer.mean(),
  scale: analysisScale,
  tileScale: 4
});

var nl_changePerGrid = nl_change.reduceRegions({
  collection: coastGrids,
  reducer: ee.Reducer.mean(),
  scale: analysisScale,
  tileScale: 4
});

if (testMode) {

  print(
    'Test population change results',
    pop_changePerGrid
  );

  print(
    'Test nightlights change results',
    nl_changePerGrid
  );

}


// ==========================================================
// 7. EXPORT GLOBAL RESULTS
// ==========================================================

// Exports are disabled during regional testing.

if (!testMode && runExports) {

  Export.table.toDrive({
    collection: pop_changePerGrid,
    description: 'Coastal_Population_Change',
    folder: 'MB5370_Nightlights',
    fileNamePrefix: 'coastal_population_change',
    fileFormat: 'CSV'
  });

  Export.table.toDrive({
    collection: nl_changePerGrid,
    description: 'Coastal_Nightlights_Change',
    folder: 'MB5370_Nightlights',
    fileNamePrefix: 'coastal_nightlights_change',
    fileFormat: 'CSV'
  });

  // Asset exports are needed for Section 4.7.
  // Configure assetFolder before enabling these.

  if (assetFolder.indexOf('YOUR_PROJECT_ID') === -1) {

    Export.table.toAsset({
      collection: pop_changePerGrid,
      description: 'Population_Change_Asset',
      assetId: assetFolder + 'population_change_5deg'
    });

    Export.table.toAsset({
      collection: nl_changePerGrid,
      description: 'Nightlights_Change_Asset',
      assetId: assetFolder + 'nightlights_change_5deg'
    });

  }

}

print('Section 7: Export configuration complete');


// ==========================================================
// 8. REVIEW REGIONAL TEST RESULTS
// ==========================================================

if (testMode) {

  var validTestNL = nl_changePerGrid.filter(
    ee.Filter.notNull(['mean'])
  );

  var validTestPop = pop_changePerGrid.filter(
    ee.Filter.notNull(['mean'])
  );

  print(
    'Regional nightlights ranking',
    validTestNL.sort('mean', false)
  );

  print(
    'Regional population ranking',
    validTestPop.sort('mean', false)
  );

}


// ==========================================================
// 9. REVIEW GLOBAL PRECOMPUTED RESULTS
// ==========================================================

// Lecturer-provided fallback dataset from Workshop 3.
// These are NOT independently computed results.

function paintResults(collection, property) {

  var valid = collection.filter(
    ee.Filter.notNull([property])
  );

  var values = ee.Image(0).float().paint({
    featureCollection: valid,
    color: property
  });

  var coverage = ee.Image(0).byte().paint({
    featureCollection: valid,
    color: 1
  });

  return values.updateMask(coverage);

}

if (showPrecomputed) {

  var precomputedNL = ee.FeatureCollection(
    'users/murrnick/mb5370/nl_change_per_5deg_grid'
  );

  print(
    'Lecturer-provided nightlights result',
    precomputedNL.first()
  );

  var precomputedValid = precomputedNL.filter(
    ee.Filter.notNull(['mean'])
  );

  print(
    'Precomputed top 10 nightlights grids',
    precomputedValid.sort('mean', false).limit(10)
  );

  var precomputedMap = paintResults(
    precomputedNL,
    'mean'
  );

  Map.addLayer(
    precomputedMap,
    {
      min: -10,
      max: 20,
      palette: [
        '2166ac',
        'f7f7f7',
        'fdae61',
        'b2182b'
      ]
    },
    'Precomputed Global Nightlights Hotspots',
    false
  );

}


// ==========================================================
// 10. REVIEW OWN EXPORTED RESULTS
// ==========================================================

// Enable only after successful asset exports.

if (showOwnResults) {

  var pop_result = ee.FeatureCollection(
    assetFolder + 'population_change_5deg'
  );

  var nl_result = ee.FeatureCollection(
    assetFolder + 'nightlights_change_5deg'
  );

  var validPop = pop_result.filter(
    ee.Filter.notNull(['mean'])
  );

  var validNL = nl_result.filter(
    ee.Filter.notNull(['mean'])
  );

  print(
    'Top 10 population change grids',
    validPop.sort('mean', false).limit(10)
  );

  print(
    'Top 10 nightlights change grids',
    validNL.sort('mean', false).limit(10)
  );

  Map.addLayer(
    paintResults(validPop, 'mean'),
    {
      min: -50,
      max: 112,
      palette: [
        '2166ac',
        'f7f7f7',
        'fdae61',
        'b2182b'
      ]
    },
    'Population Change Hotspots',
    false
  );

  Map.addLayer(
    paintResults(validNL, 'mean'),
    {
      min: -10,
      max: 20,
      palette: [
        '2166ac',
        'f7f7f7',
        'fdae61',
        'b2182b'
      ]
    },
    'Nightlights Change Hotspots',
    false
  );

}


// ==========================================================
// 11. COMPLETION AND METHODOLOGY
// ==========================================================

print('Workshop 3 script initialised successfully');

print('Analysis settings', {
  testMode: testMode,
  analysisScale: analysisScale,
  gridResolution: '5 degrees',
  populationPeriod: '2000-2015',
  nightlightsPeriod: '2000-2013',
  reducer: 'Mean'
});

print(
  'Interpretation: Nightlight change is a proxy for ' +
  'changes in human activity and development.'
);

print(
  'Limitations: Sensor differences, saturation, ' +
  'spatial resolution and coastal grid boundaries.'
);

// END OF SCRIPT
