Map.setOptions('SATELLITE')
var snazzy = require("users/aazuspan/snazzy:styles");
snazzy.addStyle("https://snazzymaps.com/style/48750/blank-map", "Blank")

Map.setCenter(174.0638, -39.298, 11)

// Import SRIM data
var dataset = ee.Image("CGIAR/SRTM90_V4")
// print(dataset)

//Visualisation
var elevationVis = {
  min : 0, max : 2500, palette: [
  '#006400', // dark green - low elevation
  '#7FFF00', // chartreuse - low-mid
  '#FFFF00', // yellow - mid
  '#FF8C00', // dark orange - mid-high
  '#8B4513', // saddle brown - high
  '#FFFFFF'  // white - highest peaks
] }
Map.addLayer(dataset, elevationVis, "Elevation", false)

// Add the protected planet data
var protected_areas = ee.FeatureCollection("WCMC/WDPA/current/polygons")
Map.addLayer(protected_areas, {color: "FF00FF", fillColor : "00FFFF80", width : 3}, "Protected Areas", false)

//Filtering
var iucn_pa = protected_areas.filter(ee.Filter.eq("IUCN_CAT", "II"))
Map.addLayer(iucn_pa, {color : "FFD700", fillcolor : "00800080", width : 3}, "National Parks", false)

var gov = protected_areas.filter(ee.Filter.eq("GOV_TYPE", "Federal or national ministry or agency"))
Map.addLayer(gov, {color : "cyan"}, "Gov_Type", false)
// filter date
var iucn_pre1980 = protected_areas.filter(ee.Filter.lte('STATUS_YR', 1980))
Map.addLayer(iucn_pre1980, {color: 'white'}, 'PAs in 1980', false)


// Import global country boundaries
var countries = ee.FeatureCollection("USDOS/LSIB_SIMPLE/2017");

// print("Country boundaries:", countries);
Map.addLayer(countries, {color: "blue"}, "Countries", false);

// New Zealand only
var nz = countries.filter(ee.Filter.eq('country_na', 'New Zealand'));

// print(nz);
Map.addLayer(nz, {color: 'cyan'}, 'New Zealand', false);

// Spatial filter: protected areas in NZ
var nz_pas = protected_areas.filter(ee.Filter.bounds(nz));

// print('Number of PAs in NZ:', nz_pas.size());

Map.addLayer(nz_pas, {color: 'yellow'}, 'NZ PAs only', false);

// Select Category II protected areas in New Zealand
var nz_national_parks = protected_areas
    .filter(ee.Filter.eq('IUCN_CAT', 'II'))
    .filter(ee.Filter.bounds(nz));

// print('Number of National Parks in NZ:', nz_national_parks.size());

// COMPUTATION IN EE

// Change opacity
Map.addLayer(dataset, elevationVis, 'Elevation', true, 0.6)

print(dataset)
var srtm_fixed = dataset.add(100);

Map.addLayer(srtm_fixed, elevationVis, 'Fixed SRTM', false);

// Thresholding images

// Binary classification
var elevGt1500 = dataset.gt(1500);

Map.addLayer(elevGt1500, {}, 'Binary elevation > 1500m', false);

// Mask pixels below or equal to the threshold
var elevGt1500Masked = elevGt1500.selfMask();

Map.addLayer(elevGt1500Masked, {
  palette: ['fuchsia']
}, 'Elevation > 1500m', true, 0.7);

// Calculate terrain characteristics
var terrain = ee.Terrain.products(dataset);

// print('Terrain:', terrain);

// Extract individual terrain bands
var slope = terrain.select('slope');
var hillshade = terrain.select('hillshade');

// Visualise terrain outputs
Map.addLayer(hillshade, {}, 'Hillshade', false);

Map.addLayer(slope, {
  min: 0,
  max: 45,
  palette: ['white', 'darkred', 'black']
}, 'Slope', false);

// Find Taranaki National Park
var taranaki = protected_areas.filter(
  ee.Filter.eq('NAME', 'Egmont National Park')
);

print('Matching park features:', taranaki.size());

Map.addLayer(taranaki, {color: 'orange'}, 'Mt Taranaki', false);

// Mean slope
var slopeOutput = slope.reduceRegion({
  reducer: ee.Reducer.mean(),
  geometry: taranaki.geometry(),
  scale: 90
});

print('Mean slope (degrees):', slopeOutput);


// Mean slope after clipping
var taranakiSlope = slope.clipToCollection(taranaki);

Map.addLayer(taranakiSlope, {
  palette: ['white', 'darkred', 'black'],
  min: 0,
  max: 45
}, 'Taranaki slope');

var slopeOutput2 = taranakiSlope.reduceRegion({
  reducer: ee.Reducer.mean(),
  geometry: taranaki.geometry(),
  scale: 90
});

print('Mean slope after clipping:', slopeOutput2);


// Maximum elevation
var elevOutput_Max = dataset.reduceRegion({
  reducer: ee.Reducer.max(),
  geometry: taranaki.geometry(),
  scale: 90
});

print('Maximum elevation (m):', elevOutput_Max);


// Minimum elevation
var elevOutput_Min = dataset.reduceRegion({
  reducer: ee.Reducer.min(),
  geometry: taranaki.geometry(),
  scale: 90
});

print('Minimum elevation (m):', elevOutput_Min);


// Combined minimum and maximum elevation
var elevOutput_MinMax = dataset.reduceRegion({
  reducer: ee.Reducer.minMax(),
  geometry: taranaki.geometry(),
  scale: 90
});

print('Minimum and maximum elevation:', elevOutput_MinMax);


// Calculate area above 1500 m
var areaGt1500m = elevGt1500
  .multiply(ee.Image.pixelArea())
  .reduceRegion({
    reducer: ee.Reducer.sum(),
    geometry: taranaki.geometry(),
    scale: 90
  });

print('Area above 1500m (m²):', areaGt1500m);

print('Area above 1500m (km²):',
  ee.Number(areaGt1500m.get('elevation')).divide(1000000)
);


