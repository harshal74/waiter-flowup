import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import API from '../lib/api';

/**
 * Wastage entry for staff ADMIN and ASSISTANT (the route and the sidebar are
 * restricted to those roles; the backend enforces it again). Several lines can
 * be recorded at once for an end-of-day or expiry clear-out.
 */
interface Material { _id: string; name: string; baseUnit: string; currentQuantity: number }
interface Line { rawMaterialId: string; quantity: string; unit: string }

const REASONS: Array<[string, string]> = [['SPOILED', 'Spoiled'], ['REMADE', 'Remade dish'], ['EXPIRED', 'Expired'], ['END_OF_DAY', 'End of day'], ['OTHER', 'Other']];
const UNITS = ['', 'mg', 'g', 'kg', 'ml', 'L', 'piece'];
const emptyLine = (): Line => ({ rawMaterialId: '', quantity: '', unit: '' });

function newKey(): string {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().replace(/-/g, '') : `${Date.now()}${Math.random().toString(36).slice(2)}`;
  return `wastage-${rand}`.slice(0, 128);
}

export function validateLines(lines: Line[], materials: Material[]): Record<string, string> {
  const errors: Record<string, string> = {};
  lines.forEach((l, i) => {
    if (!l.rawMaterialId) errors[`m${i}`] = 'Choose a material';
    const q = l.quantity.trim() === '' ? NaN : Number(l.quantity);
    if (!(q > 0)) errors[`q${i}`] = 'Quantity must be greater than 0';
    else if (!l.unit) {
      const m = materials.find((x) => x._id === l.rawMaterialId);
      if (m && q > m.currentQuantity) errors[`q${i}`] = `Only ${m.currentQuantity} ${m.baseUnit} in stock`;
    }
  });
  return errors;
}

export default function WastagePage() {
  const [materials, setMaterials] = useState<Material[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reason, setReason] = useState('SPOILED');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [attemptKey, setAttemptKey] = useState(newKey);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await API.get('/inventory', { params: { active: 'true' } });
      setMaterials(res.data.data);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      setLoadError(e.response?.data?.message || 'Could not load materials.');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, k) => (k === i ? { ...l, ...patch } : l)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = validateLines(lines, materials || []);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    try {
      const res = await API.post('/wastage', {
        idempotencyKey: attemptKey, reason, notes: notes.trim() || undefined,
        items: lines.map((l) => ({ rawMaterialId: l.rawMaterialId, quantity: Number(l.quantity), unit: l.unit || undefined })),
      });
      toast.success(res.data?.duplicate ? 'This wastage was already recorded' : 'Wastage recorded');
      setLines([emptyLine()]); setNotes(''); setAttemptKey(newKey());
      load();
    } catch (err) {
      const e2 = err as { response?: { data?: { message?: string } } };
      toast.error(e2.response?.data?.message || 'Could not record wastage. Please try again.'); // same key kept: retry is safe
    } finally {
      setSaving(false);
    }
  };

  if (loadError) {
    return (
      <div role="alert" className="p-6 text-center space-y-3">
        <p className="text-red-600">{loadError}</p>
        <button className="px-4 py-2 rounded-lg bg-gray-100" onClick={load}>Try again</button>
      </div>
    );
  }
  if (materials === null) {
    return <div role="status" className="p-6 flex items-center justify-center gap-2 text-gray-500"><Loader2 className="w-5 h-5 animate-spin" /> Loading…</div>;
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Record wastage</h1>
        <p className="text-sm text-gray-500">Spoiled, remade or expired ingredients. Add one line per ingredient.</p>
      </div>
      <form onSubmit={submit} className="space-y-4 bg-white dark:bg-gray-800 rounded-2xl p-4 shadow" aria-label="Wastage form">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Reason
            <select className="w-full mt-1 p-3 rounded-xl border" value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason">
              {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="text-sm">Notes
            <input className="w-full mt-1 p-3 rounded-xl border" value={notes} onChange={(e) => setNotes(e.target.value)} aria-label="Notes" />
          </label>
        </div>
        {materials.length === 0 && <p className="text-sm text-gray-500">No materials yet. Ask the owner to add inventory items first.</p>}
        {lines.map((l, i) => (
          <div key={i} className="grid gap-2 grid-cols-[1fr_auto] sm:grid-cols-[2fr_1fr_1fr_auto] items-start" role="group" aria-label={`Item ${i + 1}`}>
            <div className="col-span-2 sm:col-span-1">
              <select aria-label={`Material ${i + 1}`} className="w-full p-3 rounded-xl border" value={l.rawMaterialId} onChange={(e) => setLine(i, { rawMaterialId: e.target.value })}>
                <option value="">Material…</option>
                {materials.map((m) => <option key={m._id} value={m._id}>{m.name} · {m.currentQuantity} {m.baseUnit}</option>)}
              </select>
              {errors[`m${i}`] && <p role="alert" className="text-xs text-red-600 mt-1">{errors[`m${i}`]}</p>}
            </div>
            <div>
              <input aria-label={`Quantity ${i + 1}`} className="w-full p-3 rounded-xl border" placeholder="Qty" inputMode="decimal" value={l.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} />
              {errors[`q${i}`] && <p role="alert" className="text-xs text-red-600 mt-1">{errors[`q${i}`]}</p>}
            </div>
            <select aria-label={`Unit ${i + 1}`} className="p-3 rounded-xl border" value={l.unit} onChange={(e) => setLine(i, { unit: e.target.value })}>
              {UNITS.map((u) => <option key={u} value={u}>{u || 'base unit'}</option>)}
            </select>
            <button type="button" aria-label={`Remove item ${i + 1}`} className="p-3 rounded-xl bg-gray-100 disabled:opacity-40" disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((_, k) => k !== i))}>
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        <div className="flex justify-between">
          <button type="button" className="px-4 py-2 rounded-xl bg-gray-100 inline-flex items-center gap-1" onClick={() => setLines((ls) => [...ls, emptyLine()])}><Plus className="w-4 h-4" /> Add item</button>
          <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-orange-500 text-white font-semibold disabled:opacity-60">{saving ? 'Saving…' : 'Record wastage'}</button>
        </div>
      </form>
    </div>
  );
}
