
// ============================================================
// BATHYSCAPE ATLAS
// Mapping Earth's Deep-Ocean Ecosystems
// MB5370 | Techniques in Marine Science 1
// Author: Akshay Chaitanya Talachintala
// ============================================================


// SECTION 1: DATA ACQUISITION AND PREPROCESSING


// 1.1 Import NOAA ETOPO1 global elevation dataset
var etopo = ee.Image('NOAA/NGDC/ETOPO1');

print('ETOPO1 dataset:', etopo);


// 1.2 Extract bedrock and ice-surface elevation
var bedrock = etopo.select('bedrock');
var surface = etopo.select('ice_surface');

// 1.3 Refine ocean mask using Natural Earth land polygons
// Source: Natural Earth, 1:10m Land, version 5.1.1

var landPolygons = ee.FeatureCollection(
  'projects/mb5370-1/assets/NaturalEarth_Land_v511'
);

// Rasterise land polygons on the ETOPO1 grid
var landMask = bedrock.multiply(0)
  .toByte()
  .paint(landPolygons, 1)
  .rename('land_mask');

// Identify marine areas
var marineBoundary = landMask.eq(0)
  .rename('marine_boundary');

// Combine geographical and elevation constraints
var oceanMask = bedrock.lt(0)
  .and(surface.lt(0))
  .and(marineBoundary)
  .rename('ocean_mask');

print('Natural Earth land polygons:', landPolygons.size());



// 1.4 Extract bathymetry and convert to positive depth
var bathymetry = bedrock.updateMask(oceanMask);

var depth = bathymetry.multiply(-1)
  .rename('depth');


// 1.5 Calculate seabed slope in degrees
var seabedSlope = ee.Terrain.slope(bedrock)
  .updateMask(oceanMask)
  .rename('slope');


// SECTION 2: INITIAL VISUALISATION

// 2.1 Configure global map
Map.setOptions('SATELLITE');
Map.setCenter(0, 0, 2);


// 2.2 Define custom bathymetry colour palette
var bathymetryVis = {
  min: 0,
  max: 11000,
  palette: [
    '#D5F5F6',
    '#73C9DC',
    '#3288BD',
    '#205493',
    '#172554',
    '#080F2B'
  ]
};


// 2.3 Display global ocean depth
Map.addLayer(
  depth,
  bathymetryVis,
  'Global Ocean Depth',
  false
);


// 2.4 Display seabed slope
Map.addLayer(
  seabedSlope,
  {
    min: 0,
    max: 15,
    palette: ['#081827', '#553C9A', '#F59E0B', '#FFFFFF']
  },
  'Seabed Slope (degrees)',
  false
);


// 2.5 Inspect dataset properties
print('Available bands:', etopo.bandNames());
print('Native projection:', bedrock.projection());
print('Nominal resolution (m):', 
      bedrock.projection().nominalScale());
 

// SECTION 3: DEEP-OCEAN ECOSYSTEM CLASSIFICATION


// 3.1 Continental and island slopes
var continentalSlopes = depth.gte(250)
  .and(depth.lt(3000))
  .rename('continental_slopes');

// 3.2 Abyssal plains
var abyssalPlains = depth.gte(3000)
  .and(depth.lte(6000))
  .rename('abyssal_plains');

// 3.3 Hadal trenches and troughs
var hadalTrenches = depth.gt(6000)
  .rename('hadal_trenches');

// 3.4 Potential submarine canyons
var submarineCanyons = depth.gt(200)
  .and(seabedSlope.gt(6))
  .rename('submarine_canyons');

// SECTION 4: ECOSYSTEM VISUALISATION

// 4.1 Custom categorical colour palette
var ecosystemColors = {
  continental: '#2DD4BF',
  abyssal: '#3978D5',
  hadal: '#8B5CF6',
  canyon: '#F59E0B'
};

// 4.2 Individual ecosystem layers
Map.addLayer(
  continentalSlopes.selfMask(),
  {palette: [ecosystemColors.continental]},
  'Continental and Island Slopes',
  false
);

Map.addLayer(
  abyssalPlains.selfMask(),
  {palette: [ecosystemColors.abyssal]},
  'Abyssal Plains',
  false
);

Map.addLayer(
  hadalTrenches.selfMask(),
  {palette: [ecosystemColors.hadal]},
  'Hadal Trenches and Troughs',
  false
);

Map.addLayer(
  submarineCanyons.selfMask(),
  {palette: [ecosystemColors.canyon]},
  'Potential Submarine Canyons',
  false
);

// 4.3 Combined categorical classification
// Canyon candidates receive priority in overlapping areas
var ecosystemMap = depth.multiply(0)
  .toByte()
  .where(continentalSlopes, 1)
  .where(abyssalPlains, 2)
  .where(hadalTrenches, 3)
  .where(submarineCanyons, 4)
  .selfMask()
  .rename('ecosystem');

// 4.4 Combined ecosystem visualisation
Map.addLayer(
  ecosystemMap,
  {
    min: 1,
    max: 4,
    palette: [
      ecosystemColors.continental,
      ecosystemColors.abyssal,
      ecosystemColors.hadal,
      ecosystemColors.canyon
    ]
  },
  'Bathyscape - Ecosystem Classification'
);

print('Ecosystem classification:', ecosystemMap);


// SECTION 5: EXTERNAL VECTOR DATA INTEGRATION

// 5.1 Import InterRidge Global Vents Database v3.4
// Source: Beaulieu & Szafranski (2020)
// DOI: 10.1594/PANGAEA.917894

var hydrothermalVents = ee.FeatureCollection(
  'projects/mb5370-1/assets/InterRidge_Vents_v34'
);


// 5.2 Inspect dataset structure and attributes

print('InterRidge vent dataset:', hydrothermalVents);

print('Total hydrothermal vent fields:',
      hydrothermalVents.size());

print('First vent record:',
      hydrothermalVents.first());

print('Vent attribute names:',
      hydrothermalVents.first().propertyNames());


// 5.3 Custom point symbology

var ventStyle = {
  color: '#FFFFFF',
  fillColor: '#FF416C',
  pointSize: 4,
  pointShape: 'circle',
  width: 1
};


// 5.4 Add hydrothermal vents to the map

Map.addLayer(
  hydrothermalVents.style(ventStyle),
  {},
  'Hydrothermal Vent Fields - InterRidge v3.4',
  true
);


// SECTION 6: HYDROTHERMAL VENT DATA EXPLORATION


// 6.1 Distribution by activity status
var ventActivityCounts = hydrothermalVents
  .aggregate_histogram('Activity');

print('Vent fields by activity status:',
      ventActivityCounts);


// 6.2 Distribution by ocean basin
var ventOceanCounts = hydrothermalVents
  .aggregate_histogram('Ocean');

print('Vent fields by ocean basin:',
      ventOceanCounts);


// 6.3 Distribution by tectonic setting
var ventTectonicCounts = hydrothermalVents
  .aggregate_histogram('Tectonic s');

print('Vent fields by tectonic setting:',
      ventTectonicCounts);


// 6.4 Filter confirmed active vent fields
var confirmedActiveVents = hydrothermalVents.filter(
  ee.Filter.eq('Activity', 'active, confirmed')
);

print('Confirmed active vent fields:',
      confirmedActiveVents.size());


// 6.5 Visualise confirmed active vent fields

Map.addLayer(
  confirmedActiveVents.style({
    color: '#FFFFFF',
    fillColor: '#FF416C',
    pointSize: 4,
    width: 1
  }),
  {},
  'Confirmed Active Hydrothermal Vents',
  false
);


// SECTION 7: BATHYSCAPE VISUAL DESIGN SYSTEM


// 7.1 Application colour theme

var theme = {
  background: '#071522',
  panel: '#10283B',
  text: '#F0F7FF',
  accent: '#53D8D8',
  muted: '#82B6CA',
  border: '#254356'
};


// 7.2 Custom dark cartographic basemap

var bathyscapeBasemap = [
  {
    elementType: 'geometry',
    stylers: [{color: '#182B39'}]
  },
  {
    elementType: 'labels.text.fill',
    stylers: [{color: '#829AAA'}]
  },
  {
    elementType: 'labels.text.stroke',
    stylers: [{color: '#071522'}]
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{color: '#071522'}]
  },
  {
    featureType: 'landscape',
    elementType: 'geometry',
    stylers: [{color: '#182B39'}]
  },
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [{color: '#354B5B'}]
  },
  {
    featureType: 'road',
    stylers: [{visibility: 'off'}]
  },
  {
    featureType: 'poi',
    stylers: [{visibility: 'off'}]
  },
  {
    featureType: 'transit',
    stylers: [{visibility: 'off'}]
  },
  {
    featureType: 'administrative.locality',
    stylers: [{visibility: 'off'}]
  }
];


// 7.3 Apply custom basemap

Map.setOptions('Bathyscape Dark', {
  'Bathyscape Dark': bathyscapeBasemap
});


// 7.4 Set initial global view

Map.setCenter(0, 10, 2);

// 7.5 Temporary ocean mask visual validation

Map.addLayer(
  oceanMask.selfMask(),
  {palette: ['#53D8D8']},
  'Refined Ocean Mask - QA',
  false
);


// SECTION 8: GLOBAL ECOSYSTEM AREA ANALYSIS


// 8.1 Define global analysis extent

var globalExtent = ee.Geometry.Rectangle(
  [-180, -90, 180, 90],
  null,
  false
);


// 8.2 Calculate pixel area in square kilometres

var pixelAreaKm2 = ee.Image.pixelArea()
  .divide(1e6)
  .rename('area_km2');


// 8.3 Combine pixel area and ecosystem classification

var areaImage = pixelAreaKm2
  .addBands(ecosystemMap);

// 8.4 Calculate global area grouped by ecosystem class
// Use the native ETOPO1 projection and affine transform

var ecosystemAreaStats = areaImage.reduceRegion({
  reducer: ee.Reducer.sum().group({
    groupField: 1,
    groupName: 'ecosystem_id'
  }),
  geometry: globalExtent,
  crs: bedrock.projection(),
  crsTransform: [
    0.016666666666666666,
    0,
    -180.00833333333333,
    0,
    -0.016666666666666663,
    90.00833333333334
  ],
  maxPixels: 1e10,
  tileScale: 4
});

print('Global ecosystem area statistics:',
      ecosystemAreaStats);



// 8.5 Define ecosystem names

var ecosystemNames = ee.Dictionary({
  '1': 'Continental and island slopes',
  '2': 'Abyssal plains',
  '3': 'Hadal trenches and troughs',
  '4': 'Potential submarine canyons'
});


// 8.6 Convert grouped results into a feature collection

var areaGroups = ee.List(
  ecosystemAreaStats.get('groups')
);

var ecosystemAreaTable = ee.FeatureCollection(
  areaGroups.map(function(item) {

    item = ee.Dictionary(item);

    var classID = ee.Number(
      item.get('ecosystem_id')
    );

    var area = ee.Number(item.get('sum'));

    return ee.Feature(null, {
      ecosystem_id: classID,
      ecosystem: ecosystemNames.get(
        classID.format('%d')
      ),
      area_km2: area
    });

  })
);


// 8.7 Calculate total classified ecosystem area

var totalClassifiedArea = ee.Number(
  ecosystemAreaTable.aggregate_sum('area_km2')
);

print('Total classified area (km2):',
      totalClassifiedArea);


// 8.8 Calculate percentage contribution

ecosystemAreaTable = ecosystemAreaTable.map(
  function(feature) {

    var area = ee.Number(
      feature.get('area_km2')
    );

    var percentage = area
      .divide(totalClassifiedArea)
      .multiply(100);

    return feature.set(
      'percentage', percentage
    );

  }
);

print('Final ecosystem area table:',
      ecosystemAreaTable);

print('Percentage sum - QA:',
      ecosystemAreaTable.aggregate_sum('percentage'));

print('Ecosystem names:',
      ecosystemAreaTable.aggregate_array('ecosystem'));

print('Ecosystem areas (km2):',
      ecosystemAreaTable.aggregate_array('area_km2'));
      

// SECTION 9: HYDROTHERMAL VENT ECOSYSTEM ANALYSIS

// 9.1 Prepare raster bands for spatial sampling
// Class 0 identifies unclassified locations
// -9999 identifies unavailable environmental values

var ventSamplingImage = ecosystemMap
  .unmask(0)
  .rename('ecosystem_id')
  .addBands(depth.unmask(-9999))
  .addBands(seabedSlope.unmask(-9999));


// 9.2 Extract environmental values at vent locations

var sampledVents = ventSamplingImage.reduceRegions({
  collection: hydrothermalVents,
  reducer: ee.Reducer.first(),
  crs: bedrock.projection(),
  crsTransform: [
    0.016666666666666666,
    0,
    -180.00833333333333,
    0,
    -0.016666666666666663,
    90.00833333333334
  ],
  tileScale: 4
});


// 9.3 Define ecosystem labels

var ventEcosystemNames = ee.Dictionary({
  '0': 'Unclassified',
  '1': 'Continental and island slopes',
  '2': 'Abyssal plains',
  '3': 'Hadal trenches and troughs',
  '4': 'Potential submarine canyons'
});


// 9.4 Assign readable ecosystem names

var classifiedVents = sampledVents.map(
  function(feature) {

    var classID = ee.Number(
      feature.get('ecosystem_id')
    );

    return feature.set(
      'ecosystem_name',
      ventEcosystemNames.get(
        classID.format('%d')
      )
    );

  }
);


// 9.5 Count vent fields by ecosystem

var ventsByEcosystem = classifiedVents
  .aggregate_histogram('ecosystem_name');

print('Vent fields by ecosystem:',
      ventsByEcosystem);


// 9.6 Separate classified and unclassified vents

var deepOceanVents = classifiedVents.filter(
  ee.Filter.gt('ecosystem_id', 0)
);

var unclassifiedVents = classifiedVents.filter(
  ee.Filter.eq('ecosystem_id', 0)
);

print('Classified deep-ocean vents:',
      deepOceanVents.size());

print('Unclassified vent fields:',
      unclassifiedVents.size());


// 9.7 Quality-control checks

print('Total sampled vent fields:',
      classifiedVents.size());

print('Sampled vent record:',
      classifiedVents.first());

print('Vent count reconciliation - QA:',
      deepOceanVents.size()
        .add(unclassifiedVents.size()));


// SECTION 10: AREA-NORMALISED VENT DISTRIBUTION

// 10.1 Calculate comparative ecosystem statistics

var ecosystemResearchTable = ecosystemAreaTable.map(
  function(feature) {

    var classID = ee.Number(
      feature.get('ecosystem_id')
    );

    var area = ee.Number(
      feature.get('area_km2')
    );

    var areaPercentage = ee.Number(
      feature.get('percentage')
    );

    // Count classified vents within this ecosystem
    var ventCount = deepOceanVents.filter(
      ee.Filter.eq('ecosystem_id', classID)
    ).size();

    // Percentage of classified vent fields
    var ventPercentage = ee.Number(ventCount)
      .divide(deepOceanVents.size())
      .multiply(100);

    // Documented vent fields per million square km
    var ventDensity = ee.Number(ventCount)
      .divide(area)
      .multiply(1e6);

    // Relative representation ratio
    var representationRatio = ventPercentage
      .divide(areaPercentage);

    return feature.set({
      vent_count: ventCount,
      vent_percentage: ventPercentage,
      vents_per_million_km2: ventDensity,
      representation_ratio: representationRatio
    });

  }
);


// 10.2 Display final comparative research table

print(
  'Bathyscape ecosystem research table:',
  ecosystemResearchTable
);


// 10.3 Compare ecosystem area and vent proportions

var comparisonChart = ui.Chart.feature.byFeature({
  features: ecosystemResearchTable,
  xProperty: 'ecosystem',
  yProperties: [
    'percentage',
    'vent_percentage'
  ]
})
.setChartType('ColumnChart')
.setOptions({
  title: 'Ecosystem Area vs Hydrothermal Vent Distribution',
  hAxis: {
    title: 'Modelled ecosystem',
    slantedText: true,
    slantedTextAngle: 30
  },
  vAxis: {
    title: 'Percentage (%)',
    minValue: 0
  },
  series: {
    0: {color: '#3978D5'},
    1: {color: '#FF416C'}
  },
  legend: {
    position: 'top'
  }
});

print(comparisonChart);


// 10.4 Relative representation chart

var representationChart = ui.Chart.feature.byFeature({
  features: ecosystemResearchTable,
  xProperty: 'ecosystem',
  yProperties: ['representation_ratio']
})
.setChartType('BarChart')
.setOptions({
  title: 'Relative Representation of Known Vent Fields',
  hAxis: {
    title: 'Vent share / Area share',
    minValue: 0
  },
  colors: ['#0D9488'],
  legend: {
    position: 'none'
  }
});

print(representationChart);


// SECTION 11: INTERACTIVE APPLICATION ARCHITECTURE

// 11.1 Initialise the application map

var atlasMap = ui.Map();

atlasMap.setOptions('Bathyscape Dark', {
  'Bathyscape Dark': bathyscapeBasemap
});

atlasMap.setCenter(0, 10, 2);

atlasMap.setControlVisibility({
  all: false,
  zoomControl: true,
  scaleControl: true,
  fullscreenControl: true
});


// 11.2 Create application map layers
// Layers are ordered from background to foreground.

var depthLayer = ui.Map.Layer(
  depth,
  bathymetryVis,
  'Global Ocean Depth',
  false
);

var slopeLayer = ui.Map.Layer(
  seabedSlope,
  {
    min: 0,
    max: 15,
    palette: [
      '#081827',
      '#553C9A',
      '#F59E0B',
      '#FFFFFF'
    ]
  },
  'Seabed Slope',
  false
);

var ecosystemLayer = ui.Map.Layer(
  ecosystemMap,
  {
    min: 1,
    max: 4,
    palette: [
      ecosystemColors.continental,
      ecosystemColors.abyssal,
      ecosystemColors.hadal,
      ecosystemColors.canyon
    ]
  },
  'Deep-Ocean Ecosystems',
  true
);

var ventLayer = ui.Map.Layer(
  hydrothermalVents.style({
    color: '#FFFFFF',
    fillColor: '#FF416C',
    pointSize: 3,
    width: 1
  }),
  {},
  'Hydrothermal Vent Fields',
  true
);


// 11.3 Establish the final layer hierarchy

atlasMap.layers().reset([
  depthLayer,
  slopeLayer,
  ecosystemLayer,
  ventLayer
]);


// 11.4 Create the application sidebar

var sidebar = ui.Panel({
  layout: ui.Panel.Layout.flow('vertical'),
  style: {
    width: '340px',
    padding: '16px',
    backgroundColor: theme.background
  }
});


// 11.5 Application branding

var appTitle = ui.Label({
  value: 'BATHYSCAPE ATLAS',
  style: {
    fontSize: '25px',
    fontWeight: 'bold',
    color: theme.accent,
    backgroundColor: theme.background,
    margin: '8px 0 4px 0'
  }
});

var appSubtitle = ui.Label({
  value: 'Global Deep-Ocean Ecosystem Explorer',
  style: {
    fontSize: '13px',
    color: theme.muted,
    backgroundColor: theme.background,
    margin: '0 0 16px 0'
  }
});

var appDescription = ui.Label({
  value: 'Explore the global distribution of modelled deep-ocean ecosystems and their spatial relationships with documented hydrothermal vent fields.',
  style: {
    fontSize: '12px',
    color: theme.text,
    backgroundColor: theme.background,
    whiteSpace: 'normal',
    margin: '0 0 20px 0'
  }
});

sidebar.add(appTitle);
sidebar.add(appSubtitle);
sidebar.add(appDescription);


// 11.6 Assemble the application layout

var appLayout = ui.SplitPanel({
  firstPanel: sidebar,
  secondPanel: atlasMap,
  orientation: 'horizontal',
  wipe: false,
  style: {
    stretch: 'both'
  }
});


// 11.7 Replace the default interface

ui.root.clear();
ui.root.add(appLayout);

// SECTION 12: RESEARCH OVERVIEW AND MAP CONTROLS

// 12.1 Reusable section heading

function sectionHeading(text) {
  return ui.Label({
    value: text,
    style: {
      fontSize: '12px',
      fontWeight: 'bold',
      color: theme.accent,
      backgroundColor: theme.background,
      margin: '18px 0 8px 0'
    }
  });
}


// 12.2 Reusable research statistic card

function statCard(value, description) {

  var card = ui.Panel({
    style: {
      backgroundColor: theme.panel,
      padding: '10px',
      margin: '3px',
      stretch: 'horizontal'
    }
  });

  var valueLabel = ui.Label({
    value: value,
    style: {
      fontSize: '22px',
      fontWeight: 'bold',
      color: theme.text,
      backgroundColor: theme.panel,
      margin: '0'
    }
  });

  var descriptionLabel = ui.Label({
    value: description,
    style: {
      fontSize: '11px',
      color: theme.muted,
      backgroundColor: theme.panel,
      margin: '4px 0 0 0'
    }
  });

  card.add(valueLabel);
  card.add(descriptionLabel);

  return card;
}


// 12.3 Research overview

sidebar.add(
  sectionHeading('01 / RESEARCH OVERVIEW')
);

var statsRow1 = ui.Panel({
  layout: ui.Panel.Layout.flow('horizontal'),
  style: {
    backgroundColor: theme.background,
    stretch: 'horizontal'
  }
});

var statsRow2 = ui.Panel({
  layout: ui.Panel.Layout.flow('horizontal'),
  style: {
    backgroundColor: theme.background,
    stretch: 'horizontal'
  }
});

statsRow1.add(
  statCard('332.35M', 'Classified km²')
);

statsRow1.add(
  statCard('721', 'Vent fields')
);

statsRow2.add(
  statCard('4', 'Ecosystem classes')
);

statsRow2.add(
  statCard('664', 'Classified vents')
);

sidebar.add(statsRow1);
sidebar.add(statsRow2);


// 12.4 Interactive map-mode selector

sidebar.add(
  sectionHeading('02 / MAP EXPLORER')
);

var mapModeSelector = ui.Select({
  items: [
    'Deep-ocean ecosystems',
    'Global bathymetry',
    'Seabed slope'
  ],
  value: 'Deep-ocean ecosystems',
  style: {
    stretch: 'horizontal',
    margin: '4px 0 10px 0'
  },

  onChange: function(mode) {

    ecosystemLayer.setShown(
      mode === 'Deep-ocean ecosystems'
    );

    depthLayer.setShown(
      mode === 'Global bathymetry'
    );

    slopeLayer.setShown(
      mode === 'Seabed slope'
    );
    updateLegend();
  }
});

sidebar.add(mapModeSelector);


// 12.5 Prepare vent activity subsets

var inferredActiveVents = hydrothermalVents.filter(
  ee.Filter.eq('Activity', 'active, inferred')
);

var inactiveVents = hydrothermalVents.filter(
  ee.Filter.eq('Activity', 'inactive')
);


// 12.6 Reusable vent styling function

function styleVents(collection, colour) {

  return collection.style({
    color: '#FFFFFF',
    fillColor: colour,
    pointSize: 3,
    width: 1
  });

}


// 12.7 Hydrothermal vent activity selector

sidebar.add(ui.Label({
  value: 'HYDROTHERMAL VENT FIELDS',
  style: {
    fontSize: '11px',
    fontWeight: 'bold',
    color: theme.muted,
    backgroundColor: theme.background,
    margin: '10px 0 5px 0'
  }
}));

var ventSelector = ui.Select({
  items: [
    'All vent fields (721)',
    'Confirmed active (304)',
    'Inferred active (362)',
    'Inactive (55)',
    'Hide vent fields'
  ],

  value: 'All vent fields (721)',

  style: {
    stretch: 'horizontal',
    margin: '4px 0 10px 0'
  },

  onChange: function(selection) {

    if (selection === 'Hide vent fields') {
      ventLayer.setShown(false);
      updateLegend();
      return;
    }

    ventLayer.setShown(true);

    if (selection === 'All vent fields (721)') {

      ventLayer.setEeObject(
        styleVents(hydrothermalVents, '#FF416C')
      );

    } else if (selection === 'Confirmed active (304)') {

      ventLayer.setEeObject(
        styleVents(confirmedActiveVents, '#FF416C')
      );

    } else if (selection === 'Inferred active (362)') {

      ventLayer.setEeObject(
        styleVents(inferredActiveVents, '#F59E0B')
      );

    } else if (selection === 'Inactive (55)') {

      ventLayer.setEeObject(
        styleVents(inactiveVents, '#94A3B8')
      );

    }
    
    updateLegend();

  }
});

sidebar.add(ventSelector);

// SECTION 13: DYNAMIC SCIENTIFIC LEGENDS

// 13.1 Create floating map legend

var legendPanel = ui.Panel({
  style: {
    position: 'bottom-right',
    width: '265px',
    padding: '12px',
    backgroundColor: theme.background
  }
});

atlasMap.add(legendPanel);


// 13.2 Reusable legend heading

function legendHeading(text) {

  return ui.Label({
    value: text,
    style: {
      fontSize: '12px',
      fontWeight: 'bold',
      color: theme.accent,
      backgroundColor: theme.background,
      margin: '0 0 10px 0'
    }
  });

}


// 13.3 Reusable categorical legend item

function legendItem(colour, name, description) {

  var swatch = ui.Label({
    value: '',
    style: {
      backgroundColor: colour,
      padding: '8px',
      margin: '3px 8px 3px 0'
    }
  });

  var labels = ui.Panel({
    style: {
      backgroundColor: theme.background
    }
  });

  labels.add(ui.Label({
    value: name,
    style: {
      fontSize: '11px',
      color: theme.text,
      backgroundColor: theme.background,
      margin: '2px 0'
    }
  }));

  if (description) {

    labels.add(ui.Label({
      value: description,
      style: {
        fontSize: '10px',
        color: theme.muted,
        backgroundColor: theme.background,
        margin: '0 0 4px 0'
      }
    }));

  }

  return ui.Panel({
    widgets: [swatch, labels],
    layout: ui.Panel.Layout.flow('horizontal'),
    style: {
      backgroundColor: theme.background,
      margin: '2px 0'
    }
  });

}


// 13.4 Reusable continuous colour bar

function colourBar(palette, minimum, middle, maximum) {

  var gradient = ee.Image.pixelLonLat()
    .select('longitude');

  var thumbnail = ui.Thumbnail({
    image: gradient,
    params: {
      bbox: [0, 0, 1, 0.1],
      dimensions: '240x16',
      min: 0,
      max: 1,
      palette: palette,
      format: 'png'
    },
    style: {
      stretch: 'horizontal',
      margin: '6px 0'
    }
  });

  var labels = ui.Panel({
    layout: ui.Panel.Layout.flow('horizontal'),
    style: {
      backgroundColor: theme.background,
      stretch: 'horizontal'
    }
  });

  [minimum, middle, maximum].forEach(function(value) {

    labels.add(ui.Label({
      value: value,
      style: {
        fontSize: '10px',
        color: theme.text,
        backgroundColor: theme.background,
        stretch: 'horizontal',
        margin: '2px'
      }
    }));

  });

  return ui.Panel({
    widgets: [thumbnail, labels],
    style: {
      backgroundColor: theme.background
    }
  });

}


// 13.5 Update legend according to selected map mode

function updateLegend() {

  legendPanel.clear();

  var mode = mapModeSelector.getValue();
  var vents = ventSelector.getValue();


  // Ecosystem classification legend

  if (mode === 'Deep-ocean ecosystems') {

    legendPanel.add(
      legendHeading('DEEP-OCEAN ECOSYSTEMS')
    );

    legendPanel.add(legendItem(
      ecosystemColors.continental,
      'Continental & island slopes',
      '250–3,000 m'
    ));

    legendPanel.add(legendItem(
      ecosystemColors.abyssal,
      'Abyssal plains',
      '3,000–6,000 m'
    ));

    legendPanel.add(legendItem(
      ecosystemColors.hadal,
      'Hadal trenches & troughs',
      '>6,000 m'
    ));

    legendPanel.add(legendItem(
      ecosystemColors.canyon,
      'Potential submarine canyons',
      '>200 m | slope >6 degrees'
    ));

  }


  // Bathymetry legend

  else if (mode === 'Global bathymetry') {

    legendPanel.add(
      legendHeading('GLOBAL BATHYMETRY')
    );

    legendPanel.add(colourBar(
      bathymetryVis.palette,
      '0 m',
      '5,500 m',
      '11,000 m'
    ));

  }


  // Seabed slope legend

  else if (mode === 'Seabed slope') {

    legendPanel.add(
      legendHeading('SEABED SLOPE')
    );

    legendPanel.add(colourBar(
      [
        '#081827',
        '#553C9A',
        '#F59E0B',
        '#FFFFFF'
      ],
      '0°',
      '7.5°',
      '15°+'
    ));

  }


  // Hydrothermal vent legend

  if (vents !== 'Hide vent fields') {

    var ventColour = '#FF416C';

    if (vents === 'Inferred active (362)') {
      ventColour = '#F59E0B';
    }

    if (vents === 'Inactive (55)') {
      ventColour = '#94A3B8';
    }

    legendPanel.add(
      legendHeading('HYDROTHERMAL VENTS')
    );

    legendPanel.add(legendItem(
      ventColour,
      vents,
      ''
    ));

  }

}


// 13.6 Initialise the legend

updateLegend();


// SECTION 14: INTERACTIVE ENVIRONMENTAL INSPECTOR

// 14.1 Create inspector heading and instructions

sidebar.add(
  sectionHeading('03 / ENVIRONMENTAL INSPECTOR')
);

sidebar.add(ui.Label({
  value: 'Click anywhere on the map to explore local seabed conditions.',
  style: {
    fontSize: '11px',
    color: theme.muted,
    backgroundColor: theme.background,
    whiteSpace: 'normal',
    margin: '0 0 10px 0'
  }
}));


// 14.2 Create inspector results panel

var inspectorPanel = ui.Panel({
  style: {
    backgroundColor: theme.panel,
    padding: '12px',
    stretch: 'horizontal'
  }
});

sidebar.add(inspectorPanel);


// 14.3 Reusable inspector label

function inspectorLabel(value, colour, size) {

  return ui.Label({
    value: value,
    style: {
      fontSize: size || '12px',
      color: colour || theme.text,
      backgroundColor: theme.panel,
      whiteSpace: 'normal',
      margin: '4px 0'
    }
  });

}

inspectorPanel.add(
  inspectorLabel(
    'Awaiting location selection...',
    theme.muted
  )
);


// 14.4 Combine environmental variables

var inspectorImage = depth.rename('depth')
  .addBands(seabedSlope.rename('slope'))
  .addBands(
    ecosystemMap.unmask(0).rename('ecosystem_id')
  );


// 14.5 Ecosystem names and colours

var inspectorNames = {
  0: 'Unclassified',
  1: 'Continental and island slopes',
  2: 'Abyssal plains',
  3: 'Hadal trenches and troughs',
  4: 'Potential submarine canyons'
};

var inspectorColours = {
  0: theme.muted,
  1: ecosystemColors.continental,
  2: ecosystemColors.abyssal,
  3: ecosystemColors.hadal,
  4: ecosystemColors.canyon
};


// 14.6 Create selected-location marker

var selectionLayer = ui.Map.Layer(
  ee.FeatureCollection([]).style({
    color: '#FFFFFF',
    fillColor: '#53D8D8',
    pointSize: 7,
    width: 2
  }),
  {},
  'Selected Location',
  true
);

atlasMap.layers().add(selectionLayer);


// 14.7 Handle asynchronous click requests

var inspectorRequest = 0;


// 14.8 Register map click interaction

atlasMap.onClick(function(coords) {

  var requestID = ++inspectorRequest;

  inspectorPanel.clear();

  inspectorPanel.add(
    inspectorLabel('Retrieving environmental data...', theme.muted)
  );

  var point = ee.Geometry.Point([
    coords.lon,
    coords.lat
  ]);

  selectionLayer.setEeObject(
    ee.FeatureCollection([
      ee.Feature(point)
    ]).style({
      color: '#FFFFFF',
      fillColor: '#53D8D8',
      pointSize: 7,
      width: 2
    })
  );


  // Extract environmental values at selected point

  var result = inspectorImage.reduceRegion({
    reducer: ee.Reducer.first(),
    geometry: point,
    crs: bedrock.projection(),
    maxPixels: 10000
  });


  // Transfer results to the application interface

  result.evaluate(function(values, error) {

    // Ignore outdated requests
    if (requestID !== inspectorRequest) {
      return;
    }

    inspectorPanel.clear();

    inspectorPanel.add(
      inspectorLabel(
        'SELECTED LOCATION',
        theme.accent,
        '11px'
      )
    );

    inspectorPanel.add(
      inspectorLabel(
        'Latitude: ' + coords.lat.toFixed(4) +
        '° | Longitude: ' + coords.lon.toFixed(4) + '°',
        theme.muted,
        '11px'
      )
    );


    // Handle server errors

    if (error || !values) {

      inspectorPanel.add(
        inspectorLabel(
          'Unable to retrieve data. Please try again.'
        )
      );

      return;

    }


    // Handle land or masked locations

    if (values.depth === null ||
        values.depth === undefined) {

      inspectorPanel.add(
        inspectorLabel(
          'Outside the modelled ocean domain.'
        )
      );

      return;

    }


    // Display depth

    inspectorPanel.add(
      inspectorLabel('MODELLED OCEAN DEPTH', theme.muted, '10px')
    );

    inspectorPanel.add(
      inspectorLabel(
        values.depth.toFixed(0) + ' m',
        theme.text,
        '22px'
      )
    );


    // Display seabed slope

    inspectorPanel.add(
      inspectorLabel('SEABED SLOPE', theme.muted, '10px')
    );

    inspectorPanel.add(
      inspectorLabel(
        values.slope != null
          ? values.slope.toFixed(2) + '°'
          : 'Unavailable',
        theme.text,
        '20px'
      )
    );


    // Display ecosystem classification

    var classID = values.ecosystem_id || 0;

    inspectorPanel.add(
      inspectorLabel('MODELLED ECOSYSTEM', theme.muted, '10px')
    );

    inspectorPanel.add(
      inspectorLabel(
        inspectorNames[classID],
        inspectorColours[classID],
        '14px'
      )
    );


    // Display data resolution

    inspectorPanel.add(
      inspectorLabel(
        'ETOPO1 | Nominal resolution: ~1.86 km',
        theme.muted,
        '10px'
      )
    );

  });

});


// 14.9 Set map cursor for exploration

atlasMap.style().set('cursor', 'crosshair');


// SECTION 15: RESEARCH ANALYTICS

// 15.1 Research analytics heading

sidebar.add(
  sectionHeading('04 / RESEARCH ANALYTICS')
);


// 15.2 Prepare shorter chart labels

var chartNames = ee.Dictionary({
  '1': 'Slopes',
  '2': 'Abyssal',
  '3': 'Hadal',
  '4': 'Canyons'
});

var dashboardResearchTable = ecosystemResearchTable
  .map(function(feature) {

    var id = ee.Number(
      feature.get('ecosystem_id')
    ).format('%d');

    return feature.set(
      'chart_label',
      chartNames.get(id)
    );

  })
  .sort('ecosystem_id');


// 15.3 Create collapsible analytics panel

var analyticsPanel = ui.Panel({
  style: {
    backgroundColor: theme.panel,
    padding: '8px',
    stretch: 'horizontal',
    shown: false
  }
});

var analyticsVisible = false;

var analyticsButton = ui.Button({
  label: 'Explore research findings +',

  style: {
    stretch: 'horizontal',
    margin: '4px 0 8px 0'
  },

  onClick: function() {

    analyticsVisible = !analyticsVisible;

    analyticsPanel.style().set(
      'shown',
      analyticsVisible
    );

    analyticsButton.setLabel(
      analyticsVisible
        ? 'Hide research findings −'
        : 'Explore research findings +'
    );

  }
});

sidebar.add(analyticsButton);
sidebar.add(analyticsPanel);


// 15.4 Area versus vent distribution chart

var dashboardComparisonChart = ui.Chart.feature.byFeature({
  features: dashboardResearchTable,
  xProperty: 'chart_label',
  yProperties: [
    'percentage',
    'vent_percentage'
  ]
})
.setChartType('ColumnChart')
.setSeriesNames([
  'Area share',
  'Vent share'
])
.setOptions({

  title: 'Area vs Vent Distribution',

  backgroundColor: '#10283B',

  titleTextStyle: {
    color: '#E2E8F0',
    fontSize: 12
  },

  chartArea: {
    left: 42,
    top: 60,
    width: '80%',
    height: '60%'
  },

  hAxis: {
    textStyle: {
      color: '#CBD5E1',
      fontSize: 10
    }
  },

  vAxis: {
    title: 'Share (%)',
    minValue: 0,
    maxValue: 100,
    textStyle: {
      color: '#CBD5E1',
      fontSize: 10
    },
    titleTextStyle: {
      color: '#CBD5E1'
    },
    gridlines: {
      color: '#254356'
    }
  },

series: {
  0: {
    color: '#3978D5',
    labelInLegend: 'Area share'
  },
  1: {
    color: '#FF416C',
    labelInLegend: 'Vent share'
  }
},
  legend: {
    position: 'top',
    textStyle: {
      color: '#CBD5E1',
      fontSize: 10
    }
  }

});

dashboardComparisonChart.style().set({
  stretch: 'horizontal',
  height: '240px'
});

analyticsPanel.add(dashboardComparisonChart);


// 15.5 Representation ratio chart

var dashboardRatioChart = ui.Chart.feature.byFeature({
  features: dashboardResearchTable,
  xProperty: 'chart_label',
  yProperties: ['representation_ratio']
})
.setChartType('BarChart')
.setOptions({

  title: 'Relative Vent Representation',

  backgroundColor: '#10283B',

  titleTextStyle: {
    color: '#E2E8F0',
    fontSize: 12
  },

  chartArea: {
    left: 65,
    top: 40,
    width: '72%',
    height: '70%'
  },

  hAxis: {
    title: 'Vent share / Area share',
    viewWindow: {
      min: 0,
      max: 6
    },
    ticks: [0, 1, 2, 3, 4, 5, 6],
    textStyle: {
      color: '#CBD5E1',
      fontSize: 10
    },
    titleTextStyle: {
      color: '#CBD5E1',
      fontSize: 10
    },
    gridlines: {
      color: '#254356'
    }
  },

  vAxis: {
    textStyle: {
      color: '#CBD5E1',
      fontSize: 10
    }
  },

  colors: ['#2DD4BF'],

  legend: {
    position: 'none'
  }

});

dashboardRatioChart.style().set({
  stretch: 'horizontal',
  height: '230px'
});

analyticsPanel.add(dashboardRatioChart);


// 15.6 Explain the representation metric

analyticsPanel.add(inspectorLabel(
  'R = 1 indicates proportional representation. ' +
  'R > 1 indicates overrepresentation relative ' +
  'to classified ecosystem area.',
  theme.muted,
  '11px'
));


// 15.7 Key research finding

analyticsPanel.add(inspectorLabel(
  'KEY FINDING',
  theme.accent,
  '11px'
));

analyticsPanel.add(inspectorLabel(
  'Documented vent fields are disproportionately ' +
  'represented in continental slope depth zones ' +
  '(3.80x) and steep-terrain canyon candidates ' +
  '(5.06x), relative to their classified area.',
  theme.text,
  '12px'
));


// 15.8 Scientific interpretation

analyticsPanel.add(inspectorLabel(
  'These patterns describe documented vent ' +
  'locations, not ecological preference. ' +
  'Exploration bias and proxy classification ' +
  'limit interpretation.',
  theme.muted,
  '11px'
));


// SECTION 16: METHODOLOGY, LIMITATIONS AND ATTRIBUTION


// 16.1 About the atlas

sidebar.add(
  sectionHeading('05 / ABOUT THE ATLAS')
);


// 16.2 Create collapsible methodology panel

var methodologyPanel = ui.Panel({
  style: {
    backgroundColor: theme.panel,
    padding: '12px',
    stretch: 'horizontal',
    shown: false
  }
});

var methodologyVisible = false;

var methodologyButton = ui.Button({
  label: 'Methodology & data sources +',

  style: {
    stretch: 'horizontal',
    margin: '4px 0 8px 0'
  },

  onClick: function() {

    methodologyVisible = !methodologyVisible;

    methodologyPanel.style().set(
      'shown',
      methodologyVisible
    );

    methodologyButton.setLabel(
      methodologyVisible
        ? 'Hide methodology −'
        : 'Methodology & data sources +'
    );

  }
});

sidebar.add(methodologyButton);
sidebar.add(methodologyPanel);


// 16.3 Research objective

methodologyPanel.add(inspectorLabel(
  'RESEARCH OBJECTIVE',
  theme.accent,
  '11px'
));

methodologyPanel.add(inspectorLabel(
  'To map global deep-ocean ecosystem proxies ' +
  'and investigate the spatial representation ' +
  'of documented hydrothermal vent fields ' +
  'across modelled seabed environments.',
  theme.text,
  '12px'
));


// 16.4 Classification methodology

methodologyPanel.add(inspectorLabel(
  'CLASSIFICATION FRAMEWORK',
  theme.accent,
  '11px'
));

methodologyPanel.add(inspectorLabel(
  'The classification follows the depth and ' +
  'slope criteria specified in the MB5370 ' +
  'Global Scale Analysis workbook, informed ' +
  'by the IUCN Global Ecosystem Typology.',
  theme.text,
  '12px'
));

methodologyPanel.add(inspectorLabel(
  'ETOPO1 bedrock elevation was converted ' +
  'to positive ocean depth. Seabed slope ' +
  'was derived from the elevation raster, ' +
  'and an external ocean mask refined the ' +
  'marine analysis domain.',
  theme.text,
  '12px'
));

methodologyPanel.add(inspectorLabel(
  'Four ecosystem proxies were constructed ' +
  'using depth and slope thresholds. Canyon ' +
  'candidates received priority where ' +
  'classification criteria overlapped.',
  theme.text,
  '12px'
));


// 16.5 Spatial analysis

methodologyPanel.add(inspectorLabel(
  'SPATIAL ANALYSIS',
  theme.accent,
  '11px'
));

methodologyPanel.add(inspectorLabel(
  'Global ecosystem areas were calculated ' +
  'using pixel area and grouped spatial ' +
  'reduction. Hydrothermal vent locations ' +
  'were sampled against the environmental ' +
  'rasters and ecosystem classification.',
  theme.text,
  '12px'
));

methodologyPanel.add(inspectorLabel(
  'Relative representation was calculated ' +
  'as the proportion of classified vent ' +
  'fields divided by the proportion of ' +
  'classified ecosystem area.',
  theme.text,
  '12px'
));

methodologyPanel.add(inspectorLabel(
  'Of 721 documented vent fields, 664 were ' +
  'assigned to one of the four ecosystem ' +
  'classes. The remaining 57 were excluded ' +
  'from the area-normalised comparison.',
  theme.text,
  '12px'
));


// 16.6 Scientific limitations

methodologyPanel.add(inspectorLabel(
  'SCIENTIFIC LIMITATIONS',
  theme.accent,
  '11px'
));

methodologyPanel.add(inspectorLabel(
  '1. ETOPO1 has a nominal resolution of ' +
  'approximately 1.86 km. Fine-scale seabed ' +
  'features may not be resolved.',
  theme.muted,
  '11px'
));

methodologyPanel.add(inspectorLabel(
  '2. Depth-based ecosystem classes are ' +
  'simplified proxies, not independently ' +
  'validated ecological boundaries.',
  theme.muted,
  '11px'
));

methodologyPanel.add(inspectorLabel(
  '3. The canyon proxy may include steep ' +
  'ridges, volcanic terrain and other ' +
  'non-canyon geomorphological features.',
  theme.muted,
  '11px'
));

methodologyPanel.add(inspectorLabel(
  '4. Documented vent distributions reflect ' +
  'uneven exploration effort and variable ' +
  'confidence in activity status.',
  theme.muted,
  '11px'
));

methodologyPanel.add(inspectorLabel(
  '5. Representation ratios are descriptive ' +
  'and do not establish statistical ' +
  'significance, ecological preference ' +
  'or causality.',
  theme.muted,
  '11px'
));


// 16.7 Data source attribution

methodologyPanel.add(inspectorLabel(
  'DATA SOURCES',
  theme.accent,
  '11px'
));

function sourceLink(name, url) {

  return ui.Label({
    value: name,
    targetUrl: url,
    style: {
      fontSize: '12px',
      color: theme.accent,
      backgroundColor: theme.panel,
      whiteSpace: 'normal',
      margin: '6px 0'
    }
  });

}

methodologyPanel.add(sourceLink(
  'NOAA ETOPO1 Global Relief Model',
  'https://developers.google.com/earth-engine/datasets/catalog/NOAA_NGDC_ETOPO1'
));

methodologyPanel.add(sourceLink(
  'InterRidge Global Vent Fields Database v3.4',
  'https://vents-data.interridge.org/'
));

methodologyPanel.add(sourceLink(
  'Natural Earth',
  'https://www.naturalearthdata.com/'
));

methodologyPanel.add(sourceLink(
  'IUCN Global Ecosystem Typology',
  'https://global-ecosystems.org/'
));


// 16.8 Application footer

sidebar.add(ui.Panel({
  style: {
    backgroundColor: '#254356',
    height: '1px',
    stretch: 'horizontal',
    margin: '20px 0 12px 0'
  }
}));

sidebar.add(ui.Label({
  value: 'DEVELOPED BY',
  style: {
    fontSize: '10px',
    fontWeight: 'bold',
    color: theme.accent,
    backgroundColor: theme.background,
    margin: '4px 0'
  }
}));

sidebar.add(ui.Label({
  value: 'Akshay Chaitanya',
  style: {
    fontSize: '15px',
    fontWeight: 'bold',
    color: theme.text,
    backgroundColor: theme.background,
    margin: '4px 0'
  }
}));

sidebar.add(ui.Label({
  value: 'Master of Marine Biology',
  style: {
    fontSize: '11px',
    color: theme.muted,
    backgroundColor: theme.background,
    margin: '2px 0'
  }
}));

sidebar.add(ui.Label({
  value: 'James Cook University | 2026',
  style: {
    fontSize: '11px',
    color: theme.muted,
    backgroundColor: theme.background,
    margin: '2px 0'
  }
}));

sidebar.add(ui.Label({
  value: 'MB5370 — Techniques in Marine Science 1',
  style: {
    fontSize: '10px',
    color: theme.muted,
    backgroundColor: theme.background,
    whiteSpace: 'normal',
    margin: '6px 0 12px 0'
  }
}));

sidebar.add(ui.Label({
  value: 'Bathyscape Atlas | Version 1.0',
  style: {
    fontSize: '10px',
    color: theme.accent,
    backgroundColor: theme.background,
    margin: '4px 0'
  }
}));


// SECTION 17: RESEARCH OUTPUT EXPORTS

// 17.1 Export ecosystem research statistics

Export.table.toDrive({
  collection: ecosystemResearchTable,
  description: 'Bathyscape_Ecosystem_Research',
  folder: 'Bathyscape_Atlas_Exports',
  fileNamePrefix: 'Bathyscape_Ecosystem_Research',
  fileFormat: 'CSV',
  selectors: [
    'ecosystem_id',
    'ecosystem',
    'area_km2',
    'percentage',
    'vent_count',
    'vent_percentage',
    'vents_per_million_km2',
    'representation_ratio'
  ]
});


// 17.2 Define global export extent

var exportRegion = ee.Geometry.Rectangle(
  [-180, -90, 180, 90],
  null,
  false
);


// Define native ETOPO1 export grid

var exportCRS = 'EPSG:4326';

var exportTransform = [
  0.016666666666666666,
  0,
  -180.00833333333333,
  0,
  -0.016666666666666666,
  90.00833333333334
];


// 17.3 Export categorical ecosystem raster

Export.image.toDrive({
  image: ecosystemMap.toByte().unmask(0),
  description: 'Bathyscape_Ecosystem_Classification',
  folder: 'Bathyscape_Atlas_Exports',
  fileNamePrefix: 'Bathyscape_Ecosystem_Classification',
  region: exportRegion,
  crs: exportCRS,
  crsTransform: exportTransform,
  maxPixels: 1e9,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    cloudOptimized: true,
    noData: 0
  }
});


// 17.4 Export environmental bathymetry

Export.image.toDrive({
  image: depth.toFloat().unmask(-9999),
  description: 'Bathyscape_Ocean_Depth',
  folder: 'Bathyscape_Atlas_Exports',
  fileNamePrefix: 'Bathyscape_Ocean_Depth',
  region: exportRegion,
  crs: exportCRS,
  crsTransform: exportTransform,
  maxPixels: 1e9,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    cloudOptimized: true,
    noData: -9999
  }
});


// 17.5 Export seabed slope

Export.image.toDrive({
  image: seabedSlope.toFloat().unmask(-9999),
  description: 'Bathyscape_Seabed_Slope',
  folder: 'Bathyscape_Atlas_Exports',
  fileNamePrefix: 'Bathyscape_Seabed_Slope',
  region: exportRegion,
  crs: exportCRS,
  crsTransform: exportTransform,
  maxPixels: 1e9,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    cloudOptimized: true,
    noData: -9999
  }
});

// 17.6 Export classified hydrothermal vent fields

Export.table.toDrive({
  collection: classifiedVents,
  description: 'Bathyscape_Classified_Vent_Fields',
  folder: 'Bathyscape_Atlas_Exports',
  fileNamePrefix: 'Bathyscape_Classified_Vent_Fields',
  fileFormat: 'CSV',
  selectors: [
    'Name ID',
    'Latitude',
    'Longitude',
    'Ocean',
    'Region',
    'Activity',
    'Tectonic s',
    'depth',
    'slope',
    'ecosystem_id',
    'ecosystem_name'
  ]
});


// SECTION 18: PORTFOLIO MAP EXPORTS

// 18.1 Define visual export region

var figureRegion = ee.Geometry.Rectangle(
  [-180, -85, 180, 85],
  null,
  false
);


// 18.2 Define projection-aligned dark background

var figureProjection = ee.Projection('EPSG:4326')
  .atScale(10000);

var figureBackground = ee.Image.constant(0)
  .setDefaultProjection(figureProjection)
  .visualize({
    min: 0,
    max: 1,
    palette: ['162735', '162735']
  });

// 18.3 Bathymetry figure

var bathymetryFigure = figureBackground.blend(
  depth.visualize({
    min: 0,
    max: 11000,
    palette: [
      '#D5F5F6',
      '#73C9DC',
      '#3288BD',
      '#205493',
      '#172554',
      '#080F2B'
    ]
  })
);


// 18.4 Seabed slope figure

var slopeFigure = figureBackground.blend(
  seabedSlope.visualize({
    min: 0,
    max: 15,
    palette: [
      '#081827',
      '#553C9A',
      '#F59E0B',
      '#FFFFFF'
    ]
  })
);


// 18.5 Ecosystem classification figure

var ecosystemFigure = figureBackground.blend(
  ecosystemMap.visualize({
    min: 1,
    max: 4,
    palette: [
      ecosystemColors.continental,
      ecosystemColors.abyssal,
      ecosystemColors.hadal,
      ecosystemColors.canyon
    ]
  })
);


// 18.6 Hydrothermal vent overlay

var figureVents = classifiedVents.style({
  color: '#FFFFFF',
  fillColor: '#FF416C',
  pointSize: 4,
  width: 1
});

var integratedFigure = ecosystemFigure.blend(
  figureVents
);


// 18.7 Generate PNG download links

function figureDownload(image, name) {

  var url = image.getThumbURL({
    region: figureRegion,
    dimensions: 4000,
    crs: 'EPSG:4326',
    format: 'png'
  });

  print(name, url);

}

figureDownload(
  bathymetryFigure,
  'Figure 03 - Global Ocean Bathymetry'
);

figureDownload(
  slopeFigure,
  'Figure 04 - Global Seabed Slope'
);

figureDownload(
  ecosystemFigure,
  'Figure 05 - Deep-Ocean Ecosystems'
);

figureDownload(
  integratedFigure,
  'Figure 06 - Ecosystems and Vent Fields'
);









