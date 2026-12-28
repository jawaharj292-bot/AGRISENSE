import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw, Search, Store } from 'lucide-react';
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
  const [districtFilter, setDistrictFilter] = useState('All Districts');
  const [searchQuery, setSearchQuery] = useState('');
  const [allRecords, setAllRecords] = useState([]);
  const [sourceInfo, setSourceInfo] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const loadPrices = useCallback(async () => {
    setLoading(true);
    setNotice('');
    setDistrictFilter('All Districts');

    // Query Supabase synced Agmarknet rows first for broad multi-district coverage
    const { data: dbRows, error: dbErr } = await supabase
      .from('market_prices')
      .select('*')
      .ilike('state', `%${stateFilter}%`)
      .order('district', { ascending: true })
      .order('commodity_name', { ascending: true })
      .limit(250);

    if (!dbErr && dbRows && dbRows.length > 0) {
      setAllRecords(dbRows);
      setSourceInfo(`Agmarknet · ${dbRows[0].price_date}`);
      setLoading(false);
      return;
    }

    // Fallback to live proxy endpoint when DB has no rows for the selected state
    try {
      const qs = new URLSearchParams({ state: stateFilter });
      const apiRes = await fetch(`/api/market-prices?${qs.toString()}`);
      if (apiRes.ok && apiRes.headers.get('content-type')?.includes('application/json')) {
        const data = await apiRes.json();
        if (data.live && data.records?.length > 0) {
          setAllRecords(data.records);
          setSourceInfo('Agmarknet Live');
          setLoading(false);
          return;
        }
        if (data.message) setNotice(data.message);
      }
    } catch {
      setNotice('Unable to load live prices right now.');
    }

    setAllRecords([]);
    setSourceInfo('');
    setLoading(false);
  }, [stateFilter]);

  useEffect(() => {
    loadPrices();
  }, [loadPrices]);

  const districts = useMemo(() => {
    const set = new Set();
    allRecords.forEach((r) => {
      if (r.district) set.add(r.district);
    });
    return ['All Districts', ...Array.from(set).sort()];
  }, [allRecords]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRecords.filter((r) => {
      if (districtFilter !== 'All Districts' && r.district !== districtFilter) return false;
      if (!q) return true;
      return (
        r.commodity_name?.toLowerCase().includes(q) ||
        r.market_name?.toLowerCase().includes(q) ||
        r.district?.toLowerCase().includes(q) ||
        r.variety?.toLowerCase().includes(q)
      );
    });
  }, [allRecords, districtFilter, searchQuery]);

  const chartData = filtered.slice(0, 10).map((r) => ({
    name: r.commodity_name.length > 14 ? `${r.commodity_name.slice(0, 12)}…` : r.commodity_name,
    price: Number(r.modal_price),
  }));

  return (
    <div>
      <PageHeader
        title="Mandi Prices"
        subtitle="Daily wholesale crop rates across Indian districts and Uzhavar Sandhai markets."
        actions={
          <button onClick={loadPrices} className={btnSecondary}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        }
      />

      {notice && (
        <div className="mb-5">
          <AlertBanner type="info">{notice}</AlertBanner>
        </div>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <select className={inputClass} value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
          <option>Tamil Nadu</option>
          <option>Karnataka</option>
          <option>Andhra Pradesh</option>
          <option>Maharashtra</option>
          <option>Kerala</option>
        </select>

        <select className={inputClass} value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)}>
          {districts.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
          <input
            className={`${inputClass} pl-10`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search crop or market..."
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading market rates..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No matching market entries"
          description="Try selecting a different district or clearing your search filter."
        />
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[var(--foreground)]">
                  Modal Price Comparison (₹ / quintal)
                </h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Showing {filtered.length} entries across {districts.length - 1} {districts.length - 1 === 1 ? 'district' : 'districts'}
                </p>
              </div>
              {sourceInfo && <Badge variant="emerald">{sourceInfo}</Badge>}
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      borderColor: 'var(--border-strong)',
                      borderRadius: '12px',
                      color: 'var(--foreground)',
                      fontSize: '12px',
                    }}
                    formatter={(v) => [`₹${v}`, 'Modal Price']}
                  />
                  <Bar dataKey="price" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--card)]">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--card-2)] font-mono text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
                <tr>
                  <th className="px-5 py-3">Commodity</th>
                  <th className="px-5 py-3">District / Market</th>
                  <th className="px-5 py-3">Min / Max (₹)</th>
                  <th className="px-5 py-3">Modal (₹)</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((row, idx) => (
                  <tr key={row.id || idx} className="hover:bg-[var(--card-2)]/50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-[var(--foreground)]">{row.commodity_name}</p>
                      {row.variety && row.variety !== 'Other' && row.variety !== row.commodity_name && (
                        <p className="text-[11px] text-[var(--muted-foreground)]">{row.variety}</p>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-xs font-medium text-[var(--foreground)]">{row.district || '—'}</p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">{row.market_name}</p>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-[var(--muted-foreground)]">
                      ₹{row.min_price ?? '—'} / ₹{row.max_price ?? '—'}
                    </td>
                    <td className="px-5 py-3 font-mono text-sm font-semibold tabular-nums text-[var(--accent)]">
                      ₹{row.modal_price}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-mono text-xs text-[var(--muted-foreground)]">{row.price_date}</p>
                      {row.is_sample_data && <Badge variant="amber">Sample</Badge>}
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
