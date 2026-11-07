'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Receipt } from 'lucide-react';
import { setOrderStatus } from '@/app/actions/orders';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { formatBRL, formatDate, formatInt } from '@/lib/format';

export type PendingOrder = {
  id: string;
  order_number: number;
  company_name: string | null;
  owner_name: string | null;
  order_date: string;
  total: number | string;
  total_quantity: number | string;
};

/**
 * Pedidos realizados que ainda não foram faturados. Só entram no faturamento
 * depois de "Faturar" — aqui o gestor fatura direto da lista.
 */
export function PendingBilling({ orders, isAdmin }: { orders: PendingOrder[]; isAdmin: boolean }) {
  const router = useRouter();
  const [target, setTarget] = React.useState<PendingOrder | null>(null);
  const [invoice, setInvoice] = React.useState('');
  const [pending, start] = React.useTransition();
  if (!orders.length) return null;

  const total = orders.reduce((s, o) => s + Number(o.total), 0);

  const bill = () => {
    if (!target) return;
    const fd = new FormData();
    fd.set('id', target.id);
    fd.set('status', 'faturado');
    if (invoice.trim()) fd.set('invoice_number', invoice.trim());
    start(async () => {
      const r = await setOrderStatus({}, fd);
      if (r.ok) {
        toast.success(`Pedido #${target.order_number} faturado.`);
        setTarget(null);
        setInvoice('');
        router.refresh();
      } else toast.error(r.error);
    });
  };

  return (
    <Card className="mb-4 overflow-hidden ring-yellow-300">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-yellow-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Receipt className="size-4 text-yellow-800" />
          <p className="text-sm font-semibold text-yellow-900">
            {orders.length} pedido(s) aguardando faturamento · <span className="num">{formatBRL(total)}</span>
          </p>
        </div>
        <p className="text-xs text-yellow-800">
          {isAdmin ? 'Só entram no faturamento depois de faturados.' : 'A gestão comercial fatura estes pedidos.'}
        </p>
      </div>
      <ul className="divide-y divide-line">
        {orders.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link href={`/pedidos/${o.id}`} className="min-w-0 hover:opacity-80">
              <p className="truncate text-sm font-medium">
                #{o.order_number} · {o.company_name}
              </p>
              <p className="text-xs text-muted">
                {formatDate(o.order_date)} · {formatInt(o.total_quantity)} un.
                {isAdmin && o.owner_name ? ` · ${o.owner_name}` : ''}
              </p>
            </Link>
            <div className="flex items-center gap-3">
              <span className="num text-sm font-semibold">{formatBRL(o.total)}</span>
              {isAdmin && (
                <Button size="sm" onClick={() => setTarget(o)}>
                  Faturar
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Dialog open={!!target} onOpenChange={(v) => !v && setTarget(null)}>
        <DialogContent
          title={`Faturar pedido #${target?.order_number ?? ''}`}
          description={target ? `${target.company_name} · ${formatBRL(target.total)}` : undefined}
        >
          <div className="space-y-4">
            <Field label="Número da NF" htmlFor="nf" hint="Opcional — pode ser informado depois.">
              <Input id="nf" value={invoice} onChange={(e) => setInvoice(e.target.value)} />
            </Field>
            <Button size="lg" className="w-full" disabled={pending} onClick={bill}>
              {pending ? 'Faturando…' : 'Confirmar faturamento'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
