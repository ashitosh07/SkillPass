import { InvoiceWithLines, WalletWithTxns } from './ports';

export interface InvoiceView {
  id: string;
  number: string;
  subtotal: number;
  taxAmount: number;
  platformFee: number;
  total: number;
  currency: string;
  lines: { kind: string; description: string; qty: number; unitPrice: number; amount: number }[];
}

export interface WalletView {
  balance: number;
  currency: string;
  transactions: { delta: number; reason: string; at: Date }[];
}

export function toInvoiceView(invoice: InvoiceWithLines): InvoiceView {
  return {
    id: invoice.id,
    number: invoice.number,
    subtotal: invoice.subtotal.toNumber(),
    taxAmount: invoice.taxAmount.toNumber(),
    platformFee: invoice.platformFee.toNumber(),
    total: invoice.total.toNumber(),
    currency: 'INR',
    lines: invoice.lines.map((l) => ({
      kind: l.kind,
      description: l.description,
      qty: l.qty.toNumber(),
      unitPrice: l.unitPrice.toNumber(),
      amount: l.amount.toNumber(),
    })),
  };
}

export function toWalletView(wallet: WalletWithTxns | null): WalletView {
  if (!wallet) {
    return { balance: 0, currency: 'INR', transactions: [] };
  }
  return {
    balance: wallet.balance.toNumber(),
    currency: 'INR',
    transactions: wallet.txns.map((t) => ({ delta: t.delta.toNumber(), reason: t.reason, at: t.createdAt })),
  };
}
