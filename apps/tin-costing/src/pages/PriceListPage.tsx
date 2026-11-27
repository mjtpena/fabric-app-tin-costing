import { useCallback, useMemo, useState } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Badge,
  Button,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { exceedsStaleThreshold } from '../domain/costing';
import { loadTinCostingData, updateSupplyPrice } from '../domain/store';
import type { Schema } from '../model';

export function PriceListPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadTinCostingData(store), [store]);
  const state = useAsync(load, [load]);

  const supplies = state.data?.supplies ?? [];
  const [selectedId, setSelectedId] = useState('');
  const activeSupply = useMemo(
    () => supplies.find((s) => s.id === selectedId) ?? supplies[0] ?? null,
    [supplies, selectedId],
  );

  const [newPrice, setNewPrice] = useState<string>('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const parsedPrice = Number(newPrice);
  const needsNote = activeSupply && parsedPrice > 0 ? exceedsStaleThreshold(activeSupply.packPrice, parsedPrice) : false;

  const onUpdatePrice = async () => {
    if (!activeSupply) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await updateSupplyPrice(store, me, activeSupply, parsedPrice, note);
      await state.reload();
      setNewPrice('');
      setNote('');
      setNotice(
        `Updated ${res.supply.name} to £${res.supply.packPrice.toFixed(2)}.` +
          (res.markedStaleCount > 0 ? ` Marked ${res.markedStaleCount} tin(s) stale.` : ''),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update price');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Price list" subtitle="Current ingredient pack prices, trim loss, and change history" />

        <DataState state={state} empty={supplies.length === 0 ? 'No supplies yet.' : undefined}>
          {(data) => (
            <>
              {me.isAdmin && activeSupply && (
                <Section title="Update supply price (Treasurer · >10% requires note & marks tins stale)">
                  <div className="grid gap-4 sm:grid-cols-4">
                    <div className="sm:col-span-2">
                      <Field label="Supply" htmlFor="pl-supply">
                        <Select
                          id="pl-supply"
                          value={activeSupply.id}
                          onChange={(e) => {
                            setSelectedId(e.target.value);
                            setError(null);
                            setNotice(null);
                          }}
                        >
                          {data.supplies.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} (£{s.packPrice.toFixed(2)} / {s.packQty}
                              {s.unit})
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </div>
                    <Field label="New pack price (£)" htmlFor="pl-price">
                      <Input
                        id="pl-price"
                        type="number"
                        step="0.05"
                        placeholder={activeSupply.packPrice.toFixed(2)}
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                      />
                    </Field>
                    <Field label={needsNote ? 'Change note (required >10%)' : 'Change note (optional)'} htmlFor="pl-note">
                      <Input
                        id="pl-note"
                        placeholder="e.g. Supplier winter rate"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                    </Field>
                  </div>
                  {error && <InlineError error={error} />}
                  {notice && <Badge tone="ok">{notice}</Badge>}
                  <div className="mt-4">
                    <Button onClick={onUpdatePrice} disabled={saving || !newPrice}>
                      {saving ? 'Updating…' : 'Update price'}
                    </Button>
                  </div>
                </Section>
              )}

              <Section title={`Supplies (${data.supplies.length})`}>
                <TableWrap>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Supply</Th>
                        <Th>Supplier</Th>
                        <Th numeric>Pack</Th>
                        <Th numeric>Pack price</Th>
                        <Th numeric>Trim loss</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.supplies.map((s) => (
                        <Tr key={s.id}>
                          <Td className="font-medium text-fg">{s.name}</Td>
                          <Td className="text-muted">{s.supplier ?? '—'}</Td>
                          <Td numeric>
                            {s.packQty} {s.unit}
                          </Td>
                          <Td numeric>£{s.packPrice.toFixed(2)}</Td>
                          <Td numeric>{Math.round(s.trimLossPct * 100)}%</Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>

              <Section title={`Price change history (${data.priceChanges.length})`}>
                <TableWrap>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Date</Th>
                        <Th>Supply</Th>
                        <Th numeric>Old</Th>
                        <Th numeric>New</Th>
                        <Th>Note</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.priceChanges.map((pc) => {
                        const sup = data.supplies.find((s) => s.id === pc.supplyId);
                        return (
                          <Tr key={pc.id}>
                            <Td>{new Date(pc.at).toLocaleDateString()}</Td>
                            <Td className="font-medium text-fg">{sup?.name ?? pc.supplyId}</Td>
                            <Td numeric>£{pc.oldPrice.toFixed(2)}</Td>
                            <Td numeric>£{pc.newPrice.toFixed(2)}</Td>
                            <Td className="text-muted">{pc.note ?? '—'}</Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>
            </>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
