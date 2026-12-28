import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import {
  Badge,
  btnSecondary,
  EmptyState,
  LoadingSpinner,
  PageHeader,
} from '../components/ui/CommonUI';

export default function NotificationsPage() {
  const { user, refreshNotifications } = useAuth();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setItems(data || []);
    setLoading(false);
    await refreshNotifications();
  }, [user, refreshNotifications]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id).eq('user_id', user.id);
    await load();
  };

  const markAllRead = async () => {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    await load();
  };

  const removeItem = async (id) => {
    await supabase.from('notifications').delete().eq('id', id).eq('user_id', user.id);
    await load();
  };

  const shown = filter === 'unread' ? items.filter((n) => !n.is_read) : items;

  return (
    <div>
      <PageHeader
        title="Notifications & Alerts"
        subtitle="Weather warnings, irrigation advisories, and expert review updates."
        actions={
          items.some((n) => !n.is_read) && (
            <button onClick={markAllRead} className={btnSecondary}>
              <CheckCheck className="h-4 w-4" /> Mark All Read
            </button>
          )
        }
      />

      <div className="mb-4 flex gap-2">
        {['all', 'unread'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize ${
              filter === f ? 'bg-[var(--accent)] text-[var(--accent-foreground)]' : 'border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
          description="Alerts from experts, disease reviews, and smart farming modules will appear here."
        />
      ) : (
        <div className="space-y-3">
          {shown.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 shadow-none sm:flex-row sm:items-center ${
                item.is_read ? 'border-[var(--border)] bg-[var(--card)]' : 'border-[var(--border-strong)] bg-[var(--accent-soft)]'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-[var(--foreground)]">{item.title}</p>
                  <Badge variant={item.severity === 'critical' ? 'rose' : item.severity === 'warning' ? 'amber' : 'emerald'}>
                    {item.type.replaceAll('_', ' ')}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">{item.message}</p>
                <p className="mt-1 text-[11px] text-[var(--muted-foreground)]/80">{new Date(item.created_at).toLocaleString('en-IN')}</p>
              </div>
              <div className="flex items-center gap-2">
                {!item.is_read && (
                  <button onClick={() => markRead(item.id)} className={`${btnSecondary} py-1.5 text-xs`}>
                    Mark read
                  </button>
                )}
                <button onClick={() => removeItem(item.id)} className="rounded-xl border border-[var(--danger)]/35 p-2 text-[var(--danger)] hover:bg-[var(--danger-soft)]">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
