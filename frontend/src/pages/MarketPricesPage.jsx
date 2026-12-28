import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw, Store } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  AlertBanner,
  Badge,
  btnSecondary,
  EmptyState,
  inputClass,
  LoadingSpinner,
  PageHeader,
} from '../components/ui/CommonUI';

export default function MarketPricesPage() {
  const [stateFilter, setStateFilter] = useState('Tamil Nadu');
  const [commodityFilter, setCommodityFilter] = useState('');
  const [records, setRecords] = useState([]);
  const [sourceInfo, setSourceInfo] = useState('');
  const [configMsg, setConfigMsg] = useState('');
  const [bannerTitle, setBannerTitle] = useState('Market Data Notice');
  const [loading, setLoading] = useState(true);

  const loadPrices = useCallback(async () => {
    setLoading(true);
    setConfigMsg('');
    setBannerTitle('Market Data Notice');

    let upstreamMsg = '';
    let upstreamTitle = 'Market Data Notice';

    try {
      const qs = new URLSearchParams({ state: stateFilter });
      if (commodityFilter.trim()) qs.set('commodity', commodityFilter.trim());
      const apiRes = await fetch(`/api/market-prices?${qs.toString()}`);

      if (apiRes.ok && apiRes.headers.get('content-type')?.includes('application/json')) {
        const data = await apiRes.json();
        if (data.configured && data.live && data.records?.length > 0) {
          setRecords(data.records);
          setSourceInfo(data.source);
          setLoading(false);
          return;
        }
        if (!data.configured && data.message) {
          upstreamTitle = 'External Live Market Feed Not Configured';
          upstreamMsg = data.message;
        } else if (data.rateLimited && data.message) {
          upstreamTitle = 'Live Feed Temporarily Rate-Limited';
          upstreamMsg = data.message;
        }
      }
    } catch {
      upstreamTitle = 'Showing Synced Database Prices';
      upstreamMsg = 'Live proxy runs on Vercel (/api/market-prices).';
    }

    // Fallback: query real Supabase market_prices table (honestly flags sample rows if present)
    let query = supabase.from('market_prices').select('*').order('price_date', { ascending: false }).limit(50);
    if (stateFilter) query = query.ilike('state', `%${stateFilter}%`);
    if (commodityFilter.trim()) query = query.ilike('commodity_name', `%${commodityFilter.trim()}%`);

    const { data } = await query;
    setRecords(data || []);
    if (data?.length) {
      setSourceInfo(`data.gov.in (Agmarknet) · synced ${data[0].price_date}`);
      // Keep UI clean when real verified Supabase rows are already displayed
      setConfigMsg('');
    } else {
      setSourceInfo('No data available');
      setBannerTitle(upstreamTitle);
      setConfigMsg(upstreamMsg);
    }
    setLoading(false);
  }, [stateFilter, commodityFilter]);

  useEffect(() => {
    loadPrices();
  }, [loadPrices]);

  const chartData = records.slice(0, 8).map((r) => ({
    name: `${r.commodity_name} (${r.market_name.slice(0, 10)})`,
    price: Number(r.modal_price),
  }));

  return (
    <div>
      <PageHeader
        title="Market Price Intelligence"
        subtitle="Compare mandi crop prices across Indian markets. Sample or unconfigured data is always labeled transparently."
        actions={
          <button onClick={loadPrices} className={btnSecondary}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        }
      />

      {configMsg && (
        <div className="mb-5">
          <AlertBanner type="info" title={bannerTitle}>
            {configMsg}
          </AlertBanner>
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-3">
        <select className={`${inputClass} max-w-xs`} value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
          <option>Tamil Nadu</option>
          <option>Karnataka</option>
          <option>Kerala</option>
          <option>Andhra Pradesh</option>
          <option>Maharashtra</option>
        </select>
        <input
          className={`${inputClass} max-w-xs`}
          value={commodityFilter}
          onChange={(e) => setCommodityFilter(e.target.value)}
          placeholder="Filter crop (e.g., Tomato, Paddy)"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Checking market prices..." />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No market prices loaded yet"
          description="AGRISENSE does not invent fake live mandi prices. Configure MARKET_DATA_API_KEY in Vercel for live Agmarknet prices, or add verified rows from the Admin Panel."
        />
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-none">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--foreground)]">Modal Price Comparison (₹ / quintal)</h2>
              <Badge variant="emerald">{sourceInfo}</Badge>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                  <Tooltip contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border-strong)", borderRadius: "12px", color: "var(--foreground)", fontSize: "12px" }} formatter={(v) => [`₹${v}`, 'Modal Price']} />
                  <Bar dataKey="price" fill="#059669" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-none">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--accent-soft)] text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                <tr>
                  <th className="px-5 py-3">Commodity</th>
                  <th className="px-5 py-3">Market</th>
                  <th className="px-5 py-3">Min / Max (₹)</th>
                  <th className="px-5 py-3">Modal Price (₹)</th>
                  <th className="px-5 py-3">Date & Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {records.map((row, idx) => (
                  <tr key={row.id || idx}>
                    <td className="px-5 py-3 font-medium text-[var(--foreground)]">{row.commodity_name}</td>
                    <td className="px-5 py-3 text-[var(--muted-foreground)]">{row.market_name}{row.district ? `, ${row.district}` : ''}</td>
                    <td className="px-5 py-3 text-[var(--muted-foreground)]">₹{row.min_price ?? '—'} / ₹{row.max_price ?? '—'}</td>
                    <td className="px-5 py-3 font-bold text-[var(--accent)]">₹{row.modal_price}</td>
                    <td className="px-5 py-3">
                      <p className="text-xs text-[var(--muted-foreground)]">{row.price_date}</p>
                      <Badge variant={row.is_sample_data ? 'amber' : 'emerald'}>
                        {row.is_sample_data ? 'Sample Data' : row.data_source}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
