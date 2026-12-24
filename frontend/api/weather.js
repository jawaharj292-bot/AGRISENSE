// Vercel Serverless Function: Live Weather Intelligence via Open-Meteo (real API, no key required)
// Supports optional override location via ?lat=<num>&lon=<num>&name=<label>

const WMO_LABELS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Light snow',
  80: 'Light rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Severe thunderstorm with hail',
};

function buildFarmingAlerts(current, daily) {
  const alerts = [];
  const temp = current?.temperature_2m ?? 0;
  const humidity = current?.relative_humidity_2m ?? 0;
  const rainToday = daily?.precipitation_sum?.[0] ?? 0;
  const rainNext3 = (daily?.precipitation_sum || []).slice(0, 3).reduce((a, b) => a + (b || 0), 0);
  const wind = current?.wind_speed_10m ?? 0;

  if (rainToday >= 20 || rainNext3 >= 40) {
    alerts.push({
      severity: 'warning',
      title: 'Heavy Rainfall Expected',
      message: `Expected rainfall: ${rainToday.toFixed(1)} mm today (${rainNext3.toFixed(1)} mm over 3 days). Pause irrigation, clear drainage channels, and delay foliar sprays.`,
    });
  } else if (rainToday >= 5) {
    alerts.push({
      severity: 'info',
      title: 'Rain Advisory',
      message: `${rainToday.toFixed(1)} mm rain expected today. Reduce scheduled irrigation to save water and prevent root rot.`,
    });
  }

  if (temp >= 37) {
    alerts.push({
      severity: 'critical',
      title: 'Heat Stress Warning',
      message: `High temperature (${temp.toFixed(1)}°C). Irrigate early morning or evening and apply mulch to reduce evaporation.`,
    });
  }

  if (humidity >= 82 && temp >= 18 && temp <= 32) {
    alerts.push({
      severity: 'warning',
      title: 'High Fungal Disease Risk',
      message: `Humidity is ${humidity}% at ${temp.toFixed(1)}°C — favorable for blight and blast. Inspect lower leaves and ensure good airflow.`,
    });
  }

  if (wind >= 35) {
    alerts.push({
      severity: 'warning',
      title: 'Strong Wind Alert',
      message: `Wind speed at ${wind.toFixed(1)} km/h. Avoid spraying pesticides/fertilizers and stake tall crops like banana or tomato.`,
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      severity: 'normal',
      title: 'Favorable Farming Conditions',
      message: 'Weather conditions look balanced for routine scouting, irrigation, and field operations.',
    });
  }

  return alerts;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const lat = Number.parseFloat(req.query.lat ?? '11.0168'); // Default: Coimbatore, Tamil Nadu
  const lon = Number.parseFloat(req.query.lon ?? '76.9558');
  const locationName = String(req.query.name ?? 'Coimbatore, Tamil Nadu').slice(0, 120);

  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    return res.status(400).json({ error: 'Invalid latitude or longitude coordinates.' });
  }

  try {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
      timezone: 'Asia/Kolkata',
      forecast_days: '7',
    });

    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
    if (!response.ok) {
      return res.status(502).json({ error: `Weather provider returned HTTP ${response.status}` });
    }

    const data = await response.json();
    const current = data.current || {};
    const daily = data.daily || {};

    const forecast = (daily.time || []).map((date, idx) => ({
      date,
      weatherCode: daily.weather_code?.[idx] ?? 0,
      condition: WMO_LABELS[daily.weather_code?.[idx]] || 'Mixed conditions',
      tempMax: daily.temperature_2m_max?.[idx] ?? null,
      tempMin: daily.temperature_2m_min?.[idx] ?? null,
      rainfallMm: daily.precipitation_sum?.[idx] ?? 0,
      rainChancePct: daily.precipitation_probability_max?.[idx] ?? null,
      windMaxKmh: daily.wind_speed_10m_max?.[idx] ?? null,
    }));

    const alerts = buildFarmingAlerts(current, daily);

    return res.status(200).json({
      provider: 'open-meteo',
      live: true,
      location: { name: locationName, latitude: lat, longitude: lon },
      recordedAt: current.time || new Date().toISOString(),
      current: {
        temperatureC: current.temperature_2m ?? null,
        feelsLikeC: current.apparent_temperature ?? null,
        humidityPct: current.relative_humidity_2m ?? null,
        rainfallMm: current.precipitation ?? 0,
        windSpeedKmh: current.wind_speed_10m ?? null,
        weatherCode: current.weather_code ?? 0,
        condition: WMO_LABELS[current.weather_code] || 'Mixed conditions',
      },
      forecast,
      alerts,
    });
  } catch (err) {
    return res.status(502).json({
      error: 'Unable to fetch live weather data right now.',
      details: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
