import { Injectable, effect, signal } from '@angular/core';
import { BANK_ACCOUNTS, CATEGORIES, ENTRIES, INVOICES, PARTIES } from '@app/data/mock';
import { EMPTY_ENTRY_FILTERS, liveStatus, type EntryFilters } from '@app/data/query';
import type { BankAccount, Category, Entry, Invoice, Party } from '@app/data/types';

/** Shape used by the create/edit form. */
export interface EntryDraft {
  description: string;
  type: Entry['type'];
  categoryId: string;
  amount: number;
  dueDate: string;
  accountId: string;
  costCenter: Entry['costCenter'];
  partyId: string;
  invoiceNumber?: string;
}

const STORAGE_KEY = 'er-fin';

interface Persisted {
  entries: Entry[];
  accounts: BankAccount[];
  parties: Party[];
  invoices: Invoice[];
  filters: EntryFilters;
}

function load(): Persisted {
  const fallback: Persisted = {
    entries: ENTRIES,
    accounts: BANK_ACCOUNTS,
    parties: PARTIES,
    invoices: INVOICES,
    filters: EMPTY_ENTRY_FILTERS,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Partial<Persisted> } & Partial<Persisted>;
      const s = parsed.state ?? parsed;
      return { ...fallback, ...s };
    }
  } catch {}
  return fallback;
}

let seq = 0;
const nextId = () => `ent-new-${Date.now()}-${++seq}`;

@Injectable({ providedIn: 'root' })
export class FinService {
  private initial = load();

  readonly entries = signal<Entry[]>(this.initial.entries);
  readonly accounts = signal<BankAccount[]>(this.initial.accounts);
  readonly parties = signal<Party[]>(this.initial.parties);
  readonly invoices = signal<Invoice[]>(this.initial.invoices);
  /** categories (plano de contas) are static — not persisted */
  readonly categories = signal<Category[]>(CATEGORIES);
  /** persisted filter state for the entries / AP / AR tables */
  readonly filters = signal<EntryFilters>(this.initial.filters);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            entries: this.entries(),
            accounts: this.accounts(),
            parties: this.parties(),
            invoices: this.invoices(),
            filters: this.filters(),
          })
        );
      } catch {}
    });
  }

  addEntry(draft: EntryDraft): Entry {
    const due = new Date(draft.dueDate);
    const status = due.getTime() < Date.now() ? 'vencido' : 'pendente';
    const entry: Entry = {
      id: nextId(),
      description: draft.description,
      type: draft.type,
      categoryId: draft.categoryId,
      amount: Math.abs(draft.amount),
      dueDate: due.toISOString(),
      paidDate: null,
      status,
      accountId: draft.accountId,
      costCenter: draft.costCenter,
      partyId: draft.partyId,
      invoiceNumber: draft.invoiceNumber || undefined,
      reconciled: false,
    };
    this.entries.update((arr) => [entry, ...arr]);
    return entry;
  }

  updateEntry(id: string, patch: Partial<Entry>) {
    this.entries.update((arr) =>
      arr.map((e) =>
        e.id === id ? { ...e, ...patch, amount: patch.amount != null ? Math.abs(patch.amount) : e.amount } : e
      )
    );
  }

  removeEntry(id: string) {
    this.entries.update((arr) => arr.filter((e) => e.id !== id));
  }

  markPaid(id: string) {
    const entry = this.entries().find((e) => e.id === id);
    if (!entry || liveStatus(entry) === 'pago') return;
    const delta = entry.type === 'receita' ? entry.amount : -entry.amount;
    this.entries.update((arr) =>
      arr.map((e) => (e.id === id ? { ...e, status: 'pago', paidDate: new Date().toISOString() } : e))
    );
    this.accounts.update((arr) =>
      arr.map((a) => (a.id === entry.accountId ? { ...a, balance: a.balance + delta } : a))
    );
  }

  toggleReconciled(id: string) {
    this.entries.update((arr) => arr.map((e) => (e.id === id ? { ...e, reconciled: !e.reconciled } : e)));
  }

  setFilters(patch: Partial<EntryFilters>) {
    this.filters.update((f) => ({ ...f, ...patch }));
  }

  resetFilters() {
    this.filters.set(EMPTY_ENTRY_FILTERS);
  }

  reset() {
    this.entries.set(ENTRIES);
    this.accounts.set(BANK_ACCOUNTS);
    this.parties.set(PARTIES);
    this.invoices.set(INVOICES);
    this.categories.set(CATEGORIES);
    this.filters.set(EMPTY_ENTRY_FILTERS);
  }
}
