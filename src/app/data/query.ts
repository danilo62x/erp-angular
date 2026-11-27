import { CATEGORY_BY_ID } from './mock'
import type {
  BankAccount,
  CashFlowPoint,
  CategorySlice,
  DashboardMetrics,
  DreLine,
  DreSummary,
  Entry,
  EntryStatus,
  EntryType,
  Invoice,
  RevenueExpensePoint,
} from './types'

// ---- Entry filtering / search / pagination ----------------------------------

export type PeriodFilter = 'all' | '30d' | '90d' | '180d'

export interface EntryFilters {
  query: string
  period: PeriodFilter
  type: EntryType | ''
  categoryId: string
  accountId: string
  costCenter: string
  status: EntryStatus | ''
}

export const EMPTY_ENTRY_FILTERS: EntryFilters = {
  query: '',
  period: 'all',
  type: '',
  categoryId: '',
  accountId: '',
  costCenter: '',
  status: '',
}

function withinPeriod(iso: string, period: PeriodFilter): boolean {
  if (period === 'all') return true
  const days = period === '30d' ? 30 : period === '90d' ? 90 : 180
  const cutoff = Date.now() - days * 86400000
  return new Date(iso).getTime() >= cutoff
}

/** Recompute status against today (so persisted data ages correctly). */
export function liveStatus(e: Entry): EntryStatus {
  if (e.status === 'pago' || e.paidDate) return 'pago'
  return new Date(e.dueDate).getTime() < Date.now() ? 'vencido' : 'pendente'
}

export function filterEntries(list: Entry[], f: EntryFilters): Entry[] {
  const q = f.query.trim().toLowerCase()
  return list.filter((e) => {
    if (q) {
      const cat = CATEGORY_BY_ID[e.categoryId]?.name.toLowerCase() ?? ''
      if (!(e.description.toLowerCase().includes(q) || cat.includes(q) || (e.invoiceNumber ?? '').includes(q)))
        return false
    }
    if (!withinPeriod(e.dueDate, f.period)) return false
    if (f.type && e.type !== f.type) return false
    if (f.categoryId && e.categoryId !== f.categoryId) return false
    if (f.accountId && e.accountId !== f.accountId) return false
    if (f.costCenter && e.costCenter !== f.costCenter) return false
    if (f.status && liveStatus(e) !== f.status) return false
    return true
  })
}

export function sortByDueDesc(list: Entry[]): Entry[] {
  return [...list].sort((a, b) => +new Date(b.dueDate) - +new Date(a.dueDate))
}

export function paginate<T>(list: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize
  return list.slice(start, start + pageSize)
}

// ---- Accounts payable / receivable ------------------------------------------

/** Open + settled despesa entries → contas a pagar (AP). */
export function payable(list: Entry[]): Entry[] {
  return list.filter((e) => e.type === 'despesa')
}

/** Open + settled receita entries → contas a receber (AR). */
export function receivable(list: Entry[]): Entry[] {
  return list.filter((e) => e.type === 'receita')
}

/** Sum of open (not paid) amounts for a set of entries. */
export function openTotal(list: Entry[]): number {
  return list.filter((e) => liveStatus(e) !== 'pago').reduce((s, e) => s + e.amount, 0)
}

/** Sum of overdue (vencido) amounts. */
export function overdueTotal(list: Entry[]): number {
  return list.filter((e) => liveStatus(e) === 'vencido').reduce((s, e) => s + e.amount, 0)
}

// ---- Dashboard metrics ------------------------------------------------------

function isSameMonth(iso: string): boolean {
  const d = new Date(iso)
  const now = new Date()
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
}

export function totalBalance(accounts: BankAccount[]): number {
  return accounts.reduce((s, a) => s + a.balance, 0)
}

export function metrics(entries: Entry[], accounts: BankAccount[]): DashboardMetrics {
  const ap = payable(entries)
  const ar = receivable(entries)

  let monthRevenue = 0
  let monthExpense = 0
  for (const e of entries) {
    if (!isSameMonth(e.dueDate)) continue
    if (e.type === 'receita') monthRevenue += e.amount
    else monthExpense += e.amount
  }

  return {
    totalBalance: totalBalance(accounts),
    payableOpen: openTotal(ap),
    receivableOpen: openTotal(ar),
    overdue: overdueTotal(entries),
    monthRevenue,
    monthExpense,
    monthResult: monthRevenue - monthExpense,
  }
}

// ---- Cash flow projection ---------------------------------------------------

function monthKey(d: Date): string {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), 1)).toISOString()
}

/**
 * Inflow / outflow per month over a window, with a running projected balance
 * seeded from the current total bank balance.
 */
export function cashFlowSeries(
  entries: Entry[],
  accounts: BankAccount[],
  back = 4,
  forward = 2
): CashFlowPoint[] {
  const now = new Date()
  const buckets: { key: string; inflow: number; outflow: number }[] = []
  const index = new Map<string, number>()

  for (let offset = -back; offset <= forward; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1)
    const key = monthKey(d)
    index.set(key, buckets.length)
    buckets.push({ key, inflow: 0, outflow: 0 })
  }

  for (const e of entries) {
    const d = new Date(e.dueDate)
    const key = monthKey(d)
    const idx = index.get(key)
    if (idx === undefined) continue
    if (e.type === 'receita') buckets[idx].inflow += e.amount
    else buckets[idx].outflow += e.amount
  }

  // Seed running balance so the current month ends at the real bank balance.
  const seed = totalBalance(accounts)
  let netFuture = 0
  buckets.forEach((b) => {
    if (new Date(b.key) > now) netFuture += b.inflow - b.outflow
  })
  let running = seed - netFuture

  return buckets.map((b) => {
    running += b.inflow - b.outflow
    return { month: b.key, inflow: b.inflow, outflow: b.outflow, balance: running }
  })
}

/** Revenue vs expense per month (same window, for the column chart). */
export function revenueVsExpense(entries: Entry[], back = 5): RevenueExpensePoint[] {
  const now = new Date()
  const buckets: { key: string; receita: number; despesa: number }[] = []
  const index = new Map<string, number>()
  for (let offset = -back; offset <= 0; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1)
    const key = monthKey(d)
    index.set(key, buckets.length)
    buckets.push({ key, receita: 0, despesa: 0 })
  }
  for (const e of entries) {
    const idx = index.get(monthKey(new Date(e.dueDate)))
    if (idx === undefined) continue
    if (e.type === 'receita') buckets[idx].receita += e.amount
    else buckets[idx].despesa += e.amount
  }
  return buckets.map((b) => ({ month: b.key, receita: b.receita, despesa: b.despesa }))
}

/** Expenses grouped by category for the current month (donut). */
export function expensesByCategory(entries: Entry[]): CategorySlice[] {
  const map = new Map<string, number>()
  for (const e of entries) {
    if (e.type !== 'despesa') continue
    if (!isSameMonth(e.dueDate)) continue
    map.set(e.categoryId, (map.get(e.categoryId) ?? 0) + e.amount)
  }
  return [...map.entries()]
    .map(([categoryId, amount]) => ({
      categoryId,
      name: CATEGORY_BY_ID[categoryId]?.name ?? categoryId,
      amount,
    }))
    .sort((a, b) => b.amount - a.amount)
}

/** Entries due in the next `days` and still open, soonest first. */
export function dueSoon(entries: Entry[], days = 30): Entry[] {
  const now = Date.now()
  const limit = now + days * 86400000
  return entries
    .filter((e) => {
      if (liveStatus(e) === 'pago') return false
      const due = new Date(e.dueDate).getTime()
      return due <= limit
    })
    .sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate))
}

// ---- DRE (P&L summary) ------------------------------------------------------

/**
 * P&L over a period. Uses competence by due date for the given month window.
 * `monthsBack = 0` → current month only; otherwise rolling window inclusive.
 */
export function dreSummary(entries: Entry[], monthsBack = 0): DreSummary {
  const now = new Date()
  const cutoff = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1).getTime()

  const byGroup = new Map<string, number>()
  const lines: DreLine[] = []

  for (const e of entries) {
    const d = new Date(e.dueDate)
    if (d.getTime() < cutoff) continue
    if (d > new Date(now.getFullYear(), now.getMonth() + 1, 0)) continue // exclude future
    const cat = CATEGORY_BY_ID[e.categoryId]
    if (!cat) continue
    byGroup.set(cat.group, (byGroup.get(cat.group) ?? 0) + e.amount)
  }

  const g = (k: string) => byGroup.get(k) ?? 0
  for (const [group, amount] of byGroup.entries()) {
    const type: EntryType = group.startsWith('receita') ? 'receita' : 'despesa'
    lines.push({ group: group as DreLine['group'], type, amount })
  }
  lines.sort((a, b) => b.amount - a.amount)

  const receitaBruta = g('receita_operacional')
  const deducoes = g('imposto')
  const receitaLiquida = receitaBruta - deducoes
  const custos = g('custo')
  const lucroBruto = receitaLiquida - custos
  const despesasOperacionais = g('despesa_operacional') + g('despesa_pessoal')
  const resultadoOperacional = lucroBruto - despesasOperacionais
  const despesasFinanceiras = g('despesa_financeira')
  const receitasFinanceiras = g('receita_financeira')
  const resultadoLiquido = resultadoOperacional - despesasFinanceiras + receitasFinanceiras

  return {
    receitaBruta,
    deducoes,
    receitaLiquida,
    custos,
    lucroBruto,
    despesasOperacionais,
    resultadoOperacional,
    despesasFinanceiras,
    receitasFinanceiras,
    resultadoLiquido,
    margemLiquida: receitaBruta === 0 ? 0 : (resultadoLiquido / receitaBruta) * 100,
    lines,
  }
}

/** DRE breakdown by cost center (for the report's secondary table). */
export function resultByCostCenter(entries: Entry[]): { costCenter: string; receita: number; despesa: number; net: number }[] {
  const map = new Map<string, { receita: number; despesa: number }>()
  for (const e of entries) {
    const cur = map.get(e.costCenter) ?? { receita: 0, despesa: 0 }
    if (e.type === 'receita') cur.receita += e.amount
    else cur.despesa += e.amount
    map.set(e.costCenter, cur)
  }
  return [...map.entries()]
    .map(([costCenter, v]) => ({ costCenter, ...v, net: v.receita - v.despesa }))
    .sort((a, b) => Math.abs(b.despesa) - Math.abs(a.despesa))
}

// ---- Invoices ---------------------------------------------------------------

export interface InvoiceFilters {
  query: string
  type: Invoice['type'] | ''
  status: Invoice['status'] | ''
}

export function filterInvoices(list: Invoice[], f: InvoiceFilters): Invoice[] {
  const q = f.query.trim().toLowerCase()
  return list.filter((inv) => {
    if (q && !inv.number.toLowerCase().includes(q)) return false
    if (f.type && inv.type !== f.type) return false
    if (f.status && inv.status !== f.status) return false
    return true
  })
}
