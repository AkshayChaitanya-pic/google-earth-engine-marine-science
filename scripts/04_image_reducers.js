// WORLDCLIM Temperature Analysis

// Import monthly climate data
var climate = ee.ImageCollection('WORLDCLIM/V1/MONTHLY');

print('WORLDCLIM collection:', climate);

// Get January and July images
var jan_climate = ee.Image('WORLDCLIM/V1/MONTHLY/01');
var july_climate = ee.Image('WORLDCLIM/V1/MONTHLY/07');

// Select average temperature and convert to Celsius
var jan_climate_avg = jan_climate.select('tavg').multiply(0.1);
var july_climate_avg = july_climate.select('tavg').multiply(0.1);

// Visualisation parameters
var meanTemperatureVis = {
  min: -40,
  max: 30,
  palette: ['blue', 'purple', 'cyan', 'green', 'yellow', 'red']
};

// Visualise monthly temperatures
Map.addLayer(jan_climate_avg, meanTemperatureVis, 'January Temperature', false);

Map.addLayer(july_climate_avg, meanTemperatureVis, 'July Temperature', false);

// Calculate annual mean temperature
var annualMeanTemperature = climate
  .select('tavg')
  .mean()
  .multiply(0.1);

Map.setCenter(71.7, 52.4, 3);

Map.addLayer(annualMeanTemperature, meanTemperatureVis, 'Mean Annual Temperature');


// Import Landsat 8 imagery from 2017
var landsat = ee.ImageCollection('LANDSAT/LC08/C02/T1_TOA')
  .filterDate('2017-01-01', '2018-01-01');

// Select RGB bands
var trueColour = landsat.select(['B4', 'B3', 'B2']);

// Visualisation parameters
var trueColourVis = {
  min: 0.0,
  max: 0.4
};

// Centre map on Townsville
Map.setCenter(146.746, -19.529, 9);

// Original image collection
Map.addLayer(trueColour, trueColourVis, 'True Colour Landsat', false);

// Calculate median composite
var LandsatMedian = trueColour.median();

Map.addLayer(LandsatMedian, trueColourVis, 'True Colour Median');
