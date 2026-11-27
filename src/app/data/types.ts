// Domain model for the business Financial ERP template (accounts payable /
// receivable, cash flow, P&L / DRE). Human-readable labels render via i18n keys
// (statuses, category groups, cost centers); raw data (names, numbers, amounts)
// lives in the mock data and stores directly.

/** All amounts are BRL. */
export type EntryType = 'receita' | 'despesa'

/** Payment status of an entry / AP / AR item. */
export type EntryStatus = 'pago' | 'pendente' | 'vencido'

/** Top-level group of a chart-of-accounts line for the DRE. */
export type AccountGroup =
  | 'receita_operacional'
  | 'receita_financeira'
  | 'custo'
  | 'despesa_operacional'
  | 'despesa_pessoal'
  | 'despesa_financeira'
  | 'imposto'

/** A chart-of-accounts entry (plano de contas). */
export interface Category {
  id: string
  /** display name, e.g. "Vendas de produtos" */
  name: string
  type: EntryType
  group: AccountGroup
}

export type BankAccountType = 'corrente' | 'poupanca' | 'caixa'

export interface BankAccount {
  id: string
  name: string
  bank: string
  /** masked agency / account */
  number: string
  type: BankAccountType
  balance: number
  color: string
}

export type PartyKind = 'cliente' | 'fornecedor'

export interface Party {
  id: string
  name: string
  kind: PartyKind
  /** CNPJ / CPF (masked) */
  document: string
  email: string
  /** business segment label */
  segment: string
}

/** Cost center / department the entry is attributed to. */
export type CostCenter = 'comercial' | 'operacoes' | 'administrativo' | 'financeiro' | 'marketing' | 'ti'

/**
 * A financial entry (lançamento). Receita = inflow, Despesa = outflow.
 * `amount` is always stored positive; the sign is derived from `type`.
 */
export interface Entry {
  id: string
  description: string
  type: EntryType
  /** chart-of-accounts category id */
  categoryId: string
  /** always positive */
  amount: number
  /** ISO due date (vencimento) */
  dueDate: string
  /** ISO paid date (pagamento) — null while open */
  paidDate: string | null
  status: EntryStatus
  /** bank account the entry settles into / out of */
  accountId: string
  costCenter: CostCenter
  /** client (receita) or supplier (despesa) id */
  partyId: string
  /** linked invoice number, when applicable */
  invoiceNumber?: string
  /** reconciliation flag (conciliação) */
  reconciled: boolean
}

export type InvoiceType = 'entrada' | 'saida'
export type InvoiceStatus = 'autorizada' | 'pendente' | 'cancelada'

/** Fiscal document (nota fiscal) — mock metadata only. */
export interface Invoice {
  id: string
  /** NF number, e.g. "000.012.345" */
  number: string
  type: InvoiceType
  partyId: string
  /** ISO issue date */
  issueDate: string
  amount: number
  /** tax withheld / destacado */
  tax: number
  status: InvoiceStatus
}

export interface SeriesPoint {
  /** ISO date (month bucket) */
  date: string
  value: number
}

// ---- Dashboard / reporting view-models -------------------------------------

export interface CashFlowPoint {
  /** month label key offset or ISO month */
  month: string
  inflow: number
  outflow: number
  /** running projected balance at period end */
  balance: number
}

export interface RevenueExpensePoint {
  month: string
  receita: number
  despesa: number
}

export interface CategorySlice {
  categoryId: string
  /** display name resolved from the category */
  name: string
  amount: number
}

export interface DreLine {
  group: AccountGroup
  type: EntryType
  amount: number
}

export interface DreSummary {
  receitaBruta: number
  deducoes: number
  receitaLiquida: number
  custos: number
  lucroBruto: number
  despesasOperacionais: number
  resultadoOperacional: number
  despesasFinanceiras: number
  receitasFinanceiras: number
  resultadoLiquido: number
  margemLiquida: number
  lines: DreLine[]
}

export interface DashboardMetrics {
  totalBalance: number
  payableOpen: number
  receivableOpen: number
  overdue: number
  monthResult: number
  monthRevenue: number
  monthExpense: number
}
