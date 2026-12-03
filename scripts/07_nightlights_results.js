
/************************************************************
 * MB5370 - Global Scale Analysis
 * Coastal Nightlights and Population Change
 * Workshop 3 - Results and Visualisation
 *
 * Global nightlight aggregation:
 * Lecturer-provided 5-degree grid results.
 *
 * Regional analysis:
 * Shanghai and Yangtze River estuary.
 ************************************************************/

// ==========================================================
// 1. MAP CONFIGURATION
// ==========================================================

Map.setOptions('SATELLITE');
Map.setCenter(0, 10, 3);


// ==========================================================
// 2. PRECOMPUTED GLOBAL NIGHTLIGHT RESULTS
// ==========================================================

// Lecturer-provided fallback following unsuccessful
// independent global export attempts.

var results = ee.FeatureCollection(
  'users/murrnick/mb5370/nl_change_per_5deg_grid'
);

print('Dataset structure', results.first());

var validResults = results.filter(
  ee.Filter.notNull(['mean'])
);

print('Valid grid cells', validResults.size());

print('Summary statistics',
  validResults.aggregate_stats('mean'));

print('Top 10 increasing nightlight grids',
  validResults.sort('mean', false).limit(10));

print('Top 10 decreasing nightlight grids',
  validResults.sort('mean', true).limit(10));


// ==========================================================
// 3. GLOBAL HOTSPOT VISUALISATION
// ==========================================================

// Floating-point image preserves negative and
// fractional values.

var hotspotImage = ee.Image(0).float().paint({
  featureCollection: validResults,
  color: 'mean'
});

// Mask areas outside the analysed grid cells.

var coverage = ee.Image(0).byte().paint({
  featureCollection: validResults,
  color: 1
});

hotspotImage = hotspotImage.updateMask(coverage);

var hotspotVis = {
  min: -5,
  max: 5,
  palette: [
    '2166AC',
    '92C5DE',
    'F7F7F7',
    'F4A582',
    'B2182B'
  ]
};

Map.addLayer(
  hotspotImage,
  hotspotVis,
  'Global coastal nightlight change',
  true
);


// ==========================================================
// 4. SHANGHAI REGIONAL ANALYSIS
// ==========================================================

var shanghai = ee.Geometry.Rectangle([
  120, 30, 123, 32.5
]);

var nl2000 = ee.Image(
  'NOAA/DMSP-OLS/NIGHTTIME_LIGHTS/F142000'
).select('avg_vis');

var nl2013 = ee.Image(
  'NOAA/DMSP-OLS/NIGHTTIME_LIGHTS/F182013'
).select('avg_vis');

var nightlightChange = nl2013
  .subtract(nl2000)
  .rename('nightlight_change')
  .clip(shanghai);

Map.addLayer(
  nightlightChange,
  {
    min: -50,
    max: 50,
    palette: ['red', 'black', 'lime']
  },
  'Shanghai nightlight change 2000-2013',
  false
);


// ==========================================================
// 5. REGIONAL POPULATION CHANGE
// ==========================================================

var pop2000 = ee.Image(
  'CIESIN/GPWv411/GPW_Population_Count/' +
  'gpw_v4_population_count_rev11_2000_30_sec'
).select('population_count');

var pop2015 = ee.Image(
  'CIESIN/GPWv411/GPW_Population_Count/' +
  'gpw_v4_population_count_rev11_2015_30_sec'
).select('population_count');

var populationChange = pop2015
  .subtract(pop2000)
  .rename('population_change')
  .clip(shanghai);

Map.addLayer(
  populationChange,
  {
    min: -500,
    max: 500,
    palette: ['red', 'black', 'lime']
  },
  'Shanghai population change 2000-2015',
  false
);


// ==========================================================
// 6. GLOBAL MAP LEGEND
// ==========================================================

var legend = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '12px',
    backgroundColor: '#FFFFFF'
  }
});

legend.add(ui.Label(
  'Coastal nightlight change',
  {
    fontWeight: 'bold',
    fontSize: '15px'
  }
));

legend.add(ui.Label(
  '2000-2013 | 5-degree grids',
  {fontSize: '11px', color: '#555555'}
));

function legendRow(color, label) {

  return ui.Panel({
    widgets: [
      ui.Label('', {
        backgroundColor: color,
        padding: '8px',
        margin: '3px 8px 3px 0'
      }),
      ui.Label(label, {
        margin: '3px 0'
      })
    ],
    layout: ui.Panel.Layout.Flow('horizontal')
  });

}

legend.add(legendRow('#2166AC', 'Strong decrease'));
legend.add(legendRow('#92C5DE', 'Decrease'));
legend.add(legendRow('#F7F7F7', 'Little change'));
legend.add(legendRow('#F4A582', 'Increase'));
legend.add(legendRow('#B2182B', 'Strong increase'));

legend.add(ui.Label(
  'Display range: -5 to +5',
  {fontSize: '10px'}
));

legend.add(ui.Label(
  'Source: Lecturer-provided aggregation',
  {fontSize: '10px', color: '#666666'}
));

Map.add(legend);


// ==========================================================
// 7. NAVIGATION
// ==========================================================

var navigation = ui.Panel({
  style: {
    position: 'top-right',
    padding: '8px'
  }
});

navigation.add(ui.Button({
  label: 'Global hotspots',
  onClick: function() {
    Map.setCenter(0, 15, 2);
    Map.layers().get(0).setShown(true);
    Map.layers().get(1).setShown(false);
    Map.layers().get(2).setShown(false);
    legend.style().set('shown', true);
  }
}));

navigation.add(ui.Button({
  label: 'Shanghai nightlights',
  onClick: function() {
    Map.setCenter(121.47, 31.23, 9);
    Map.layers().get(0).setShown(false);
    Map.layers().get(1).setShown(true);
    Map.layers().get(2).setShown(false);
    legend.style().set('shown', false);
  }
}));

navigation.add(ui.Button({
  label: 'Shanghai population',
  onClick: function() {
    Map.setCenter(121.47, 31.23, 9);
    Map.layers().get(0).setShown(false);
    Map.layers().get(1).setShown(false);
    Map.layers().get(2).setShown(true);
    legend.style().set('shown', false);
  }
}));

Map.add(navigation);


// ==========================================================
// 8. INTERPRETATION AND LIMITATIONS
// ==========================================================

print('Data provenance',
  'Global nightlight grid values were precomputed ' +
  'by Dr Nicholas Murray.');

print('Limitations',
  'Nightlight intensity is a proxy for human activity, ' +
  'not a direct measure of population or ecological impact.');

print('Temporal coverage',
  'Nightlights: 2000-2013; Population: 2000-2015.');

print('Additional limitations',
  'Sensor differences, saturation, spatial aggregation ' +
  'and unequal grid-cell areas influence interpretation.');
