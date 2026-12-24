// Vercel Serverless Function: Market Price Intelligence (data.gov.in Agmarknet proxy)
// Never invents live market prices.

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.MARKET_DATA_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      configured: false,
      live: false,
      source: 'unconfigured',
      records: [],
      message:
        'Live Agmarknet / data.gov.in API key is not configured. Add MARKET_DATA_API_KEY in Vercel Environment Variables to fetch live Indian mandi prices.',
    });
  }

  const state = String(req.query.state ?? 'Tamil Nadu').slice(0, 80);
  const commodity = req.query.commodity ? String(req.query.commodity).slice(0, 80) : '';
  const resourceId = process.env.MARKET_DATA_RESOURCE_ID || '9ef84268-d588-465a-a308-a864a43d0070';

  try {
    const params = new URLSearchParams({
      'api-key': apiKey,
      format: 'json',
      limit: '50',
      'filters[state]': state,
    });
    if (commodity) {
      params.set('filters[commodity]', commodity);
    }

    const upstream = await fetch(`https://api.data.gov.in/resource/${resourceId}?${params.toString()}`);
    if (!upstream.ok) {
      return res.status(502).json({
        configured: true,
        live: false,
        error: `Market data API returned HTTP ${upstream.status}`,
        records: [],
      });
    }

    const data = await upstream.json();
    const records = (data.records || []).map((row) => ({
      commodity_name: row.commodity || '',
      variety: row.variety || null,
      state: row.state || state,
      district: row.district || null,
      market_name: row.market || '',
      min_price: Number.parseFloat(row.min_price) || null,
      max_price: Number.parseFloat(row.max_price) || null,
      modal_price: Number.parseFloat(row.modal_price) || 0,
      price_date: row.arrival_date || new Date().toISOString().slice(0, 10),
      unit: 'quintal',
      currency: 'INR',
      data_source: 'data.gov.in (Agmarknet)',
      is_sample_data: false,
    }));

    return res.status(200).json({
      configured: true,
      live: true,
      source: 'data.gov.in (Agmarknet)',
      records,
    });
  } catch (err) {
    return res.status(502).json({
      configured: true,
      live: false,
      error: 'Unable to fetch market prices right now.',
      details: err instanceof Error ? err.message : 'Unknown error',
      records: [],
    });
  }
}
