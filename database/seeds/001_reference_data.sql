-- =============================================================================
-- AGRISENSE - Reference Seed Data (Idempotent)
-- Safe agronomic catalog rows for Indian agriculture (no fake live market prices)
-- =============================================================================

insert into public.crops (
  name, name_ta, scientific_name, category, season,
  typical_duration_days, optimal_moisture_min, optimal_moisture_max,
  optimal_temp_min, optimal_temp_max, description
)
values
  ('Paddy (Rice)', 'நெல்', 'Oryza sativa', 'cereal', 'Kharif / Samba / Kuruvai', 120, 60.00, 85.00, 22.00, 34.00, 'Primary staple cereal crop across Tamil Nadu and India.'),
  ('Tomato', 'தக்காளி', 'Solanum lycopersicum', 'vegetable', 'Year-round', 90, 50.00, 70.00, 18.00, 30.00, 'High-value horticultural crop sensitive to blight and excess humidity.'),
  ('Cotton', 'பருத்தி', 'Gossypium hirsutum', 'cash_crop', 'Kharif / Winter Irrigated', 150, 40.00, 65.00, 21.00, 35.00, 'Major fiber cash crop; avoid waterlogging during boll formation.'),
  ('Sugarcane', 'கரும்பு', 'Saccharum officinarum', 'cash_crop', 'Annual', 360, 55.00, 75.00, 20.00, 35.00, 'Long-duration cash crop requiring consistent irrigation.'),
  ('Banana', 'வாழை', 'Musa acuminata', 'fruit', 'Year-round', 300, 60.00, 80.00, 20.00, 35.00, 'Tropical fruit crop sensitive to wind stress and root rot.'),
  ('Groundnut', 'நிலக்கடலை', 'Arachis hypogaea', 'oilseed', 'Kharif / Rabi', 110, 40.00, 60.00, 22.00, 32.00, 'Oilseed legume preferring well-drained sandy loam soil.'),
  ('Chilli', 'மிளகாய்', 'Capsicum annuum', 'spice', 'Kharif / Rabi', 130, 45.00, 65.00, 20.00, 32.00, 'Spice crop vulnerable to leaf curl virus and thrips.'),
  ('Maize', 'மக்காச்சோளம்', 'Zea mays', 'cereal', 'Kharif / Rabi', 100, 45.00, 70.00, 18.00, 32.00, 'Versatile cereal crop needing moisture at tasseling and silking.')
on conflict (name) do nothing;

insert into public.diseases (
  crop_id, name, name_ta, pathogen_type, severity_level,
  symptoms, symptoms_ta, organic_treatment, chemical_treatment, prevention_tips
)
select
  c.id, d.name, d.name_ta, d.pathogen_type, d.severity_level,
  d.symptoms, d.symptoms_ta, d.organic_treatment, d.chemical_treatment, d.prevention_tips
from (values
  (
    'Paddy (Rice)',
    'Rice Blast',
    'நெல் குலை நோய்',
    'fungal',
    'high',
    'Diamond-shaped gray lesions with brown borders on leaves; neck rot reduces grain filling.',
    'இலைகளில் வைர வடிவ சாம்பல் நிற புள்ளிகள் மற்றும் பழுப்பு ஓரங்கள் காணப்படும்.',
    'Spray Pseudomonas fluorescens bio-fungicide; avoid excess nitrogen.',
    'Apply tricyclazole or azoxystrobin per local agricultural officer guidance.',
    'Use resistant varieties, balanced NPK, and proper plant spacing.'
  ),
  (
    'Tomato',
    'Tomato Early Blight',
    'தக்காளி ஆரம்ப கருகல் நோய்',
    'fungal',
    'moderate',
    'Dark brown spots with concentric rings on older lower leaves followed by yellowing.',
    'பழைய கீழ் இலைகளில் வளையங்களுடன் கூடிய அடர் பழுப்பு நிற புள்ளிகள் தோன்றும்.',
    'Apply neem oil (3%) or Trichoderma viride foliar spray; prune lower infected leaves.',
    'Use mancozeb or chlorothalonil as recommended by TNAU/extension guidelines.',
    'Rotate crops, mulch soil, and avoid overhead irrigation.'
  ),
  (
    'Tomato',
    'Tomato Late Blight',
    'தக்காளி தாமத கருகல் நோய்',
    'fungal',
    'critical',
    'Water-soaked dark lesions on leaves and stems with white fungal growth in cool humid weather.',
    'குளிர்ந்த ஈரப்பதமான வானிலையில் இலைகளில் நீர்போன்ற கருப்பு திட்டுகள் தோன்றும்.',
    'Remove and destroy severely affected plants promptly.',
    'Consult an agricultural expert immediately for copper/fungicide schedule.',
    'Maintain airflow, avoid late-evening leaf wetness, plant certified seedlings.'
  ),
  (
    'Chilli',
    'Chilli Leaf Curl Virus',
    'மிளகாய் இலை சுருட்டு வைரஸ்',
    'viral',
    'high',
    'Upward curling and puckering of young leaves with stunted plant growth.',
    'இளம் இலைகள் மேல்நோக்கி சுருண்டு செடி வளர்ச்சி குன்றும்.',
    'Use yellow sticky traps and neem seed kernel extract (NSKE 5%) to control whitefly vectors.',
    'No direct antiviral cure; manage whitefly/thrips vectors on expert advice.',
    'Grow virus-tolerant hybrids and protect seedlings with insect-proof nets.'
  ),
  (
    'Cotton',
    'Cotton Bacterial Blight',
    'பருத்தி பாக்டீரியா கருகல்',
    'bacterial',
    'moderate',
    'Angular water-soaked leaf spots bounded by veins that turn dark brown to black.',
    'இலை நரம்புகளால் சூழப்பட்ட கோண வடிவ நீர்போன்ற புள்ளிகள் கருப்பு நிறமாக மாறும்.',
    'Seed treatment with Pseudomonas fluorescens; remove infected crop residue.',
    'Apply copper oxychloride only as advised by local extension officers.',
    'Use certified acid-delinted seeds and practice crop rotation.'
  ),
  (
    'Paddy (Rice)',
    'Healthy Leaf',
    'ஆரோக்கியமான இலை',
    'healthy',
    'low',
    'No visible disease lesions, discoloration, or pest damage.',
    'நோய் புள்ளிகள் அல்லது பூச்சி தாக்குதல் ஏதுமின்றி இலை ஆரோக்கியமாக உள்ளது.',
    'No treatment needed. Continue balanced nutrition and irrigation.',
    'None required.',
    'Continue weekly field scouting.'
  )
) as d(crop_name, name, name_ta, pathogen_type, severity_level, symptoms, symptoms_ta, organic_treatment, chemical_treatment, prevention_tips)
left join public.crops c on c.name = d.crop_name
on conflict (name) do nothing;

-- NOTE: Market prices are intentionally NOT seeded with invented "live" figures.
-- When external market API data is unavailable and demo rows are explicitly desired,
-- insert them with `is_sample_data = true` and `data_source = 'sample_demo'`.
