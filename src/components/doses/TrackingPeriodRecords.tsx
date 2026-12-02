import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import type { Cycle } from '@/data/userData';

type RecordRow = Database['tracker']['Tables']['tracking_period_entries']['Row'];

function todayInJohannesburg() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
}

interface Props {
  cycle: Cycle;
  userId: string;
  onRevised: () => Promise<void>;
}

export function TrackingPeriodRecords({ cycle, userId, onRevised }: Props) {
  const [opened, setOpened] = useState(false);
  return (
    <details className="mt-3 border-t border-border pt-3" onToggle={(event) => setOpened(event.currentTarget.open)}>
      <summary className="cursor-pointer text-sm font-medium">Period records and changes</summary>
      {opened && <PeriodRecordForms key={`${userId}:${cycle.id}`} cycle={cycle} userId={userId} onRevised={onRevised} />}
    </details>
  );
}

function PeriodRecordForms({ cycle, userId, onRevised }: Props) {
  const today = todayInJohannesburg();
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('');
  const [status, setStatus] = useState<'missed' | 'skipped'>('missed');
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState({ amount: cycle.dose, frequency: cycle.frequency, duration: String(cycle.plannedDuration) });
  const revisionId = useRef<string | null>(null);

  useEffect(() => {
    let current = true;
    void supabase.from('tracking_period_entries').select('*').eq('period_id', cycle.id).eq('user_id', userId)
      .order('entry_date', { ascending: false }).order('entry_time', { ascending: false })
      .then(({ data, error }) => {
        if (current && error) setLoadFailed(true);
        if (current && data) setRecords(data);
      });
    return () => { current = false; };
  }, [cycle.id, userId]);

  const record = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (date < cycle.startDate || date > today || (cycle.endedBefore && date >= cycle.endedBefore)) {
      toast.error('Choose a date within this tracking period.');
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.from('tracking_period_entries').upsert({
        period_id: cycle.id, user_id: userId, entry_date: date, entry_time: time, status,
      }, { onConflict: 'period_id,entry_date,entry_time' }).select().single();
      if (error) throw error;
      setRecords((previous) => [data, ...previous.filter((entry) =>
        entry.entry_date !== data.entry_date || entry.entry_time !== data.entry_time)]
        .sort((a, b) => `${b.entry_date} ${b.entry_time}`.localeCompare(`${a.entry_date} ${a.entry_time}`)));
      toast.success('Period entry saved');
    } catch {
      toast.error('Could not save this entry. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const revise = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    revisionId.current ??= crypto.randomUUID();
    try {
      const { error } = await supabase.rpc('revise_tracking_period', {
        current_period_id: cycle.id, new_period_id: revisionId.current, effective_date: today,
        new_amount: revision.amount.trim(), new_frequency: revision.frequency.trim(), new_duration: Number(revision.duration),
      });
      if (error) throw error;
      await onRevised();
      toast.success('Revised plan saved effective today');
    } catch {
      toast.error('Could not save this revision. Refresh the period and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 space-y-4 text-sm">
      {cycle.endedBefore && <p>Prior plan ended when the revision took effect on {cycle.endedBefore}.</p>}
      {cycle.previousPeriodId && <p>Revised plan effective {cycle.startDate}.</p>}
      {loadFailed && <p role="alert">Could not load all period records. Reopen this section to retry.</p>}
      <ul className="space-y-1">
        {records.map((entry) => (
          <li key={`${entry.entry_date} ${entry.entry_time}`}>
            {entry.entry_date} at {entry.entry_time.slice(0, 5)} · {entry.status}
          </li>
        ))}
      </ul>
      <form onSubmit={record} className="grid gap-2 sm:grid-cols-3">
        <label>Date<Input type="date" min={cycle.startDate} max={today} required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Planned time<Input type="time" required value={time} onChange={(e) => setTime(e.target.value)} /></label>
        <label>Status<select className="block h-10 w-full rounded-md border border-input bg-background px-2" value={status} onChange={(e) => setStatus(e.target.value === 'skipped' ? 'skipped' : 'missed')}>
          <option value="missed">Missed</option><option value="skipped">Skipped</option>
        </select></label>
        <Button type="submit" disabled={busy}>Save period entry</Button>
      </form>
      {cycle.status !== 'completed' && (
        <details className="border-t border-border pt-3">
          <summary className="cursor-pointer font-medium">Record a plan revision</summary>
          <form onSubmit={revise} className="mt-2 grid gap-2">
            <p className="text-muted-foreground">Effective today, {today} (South Africa). The previous period and its entries stay in history. Set reminders again for the revised plan.</p>
            <label>Recorded amount<Input required maxLength={120} value={revision.amount} onChange={(e) => setRevision({ ...revision, amount: e.target.value })} /></label>
            <label>Recorded schedule<Input required maxLength={120} value={revision.frequency} onChange={(e) => setRevision({ ...revision, frequency: e.target.value })} /></label>
            <label>Planned days<Input required type="number" min={1} max={3650} value={revision.duration} onChange={(e) => setRevision({ ...revision, duration: e.target.value })} /></label>
            <Button type="submit" disabled={busy}>Save revision effective today</Button>
          </form>
        </details>
      )}
    </div>
  );
}
