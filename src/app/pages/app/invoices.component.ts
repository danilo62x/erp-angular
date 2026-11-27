import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  ViewChild,
  AfterViewInit,
  ChangeDetectorRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { FinService } from '@app/core/services/fin.service';
import { filterInvoices, type InvoiceFilters } from '@app/data/query';
import { formatCurrency, formatDate } from '@app/lib/format';
import type { Invoice } from '@app/data/types';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { DataTableComponent, type DataColumn } from '@app/components/ui/data-table.component';
import { BadgeComponent } from '@app/components/ui/badge.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

const STATUS_COLOR: Record<Invoice['status'], 'success' | 'warning' | 'error'> = {
  autorizada: 'success',
  pendente: 'warning',
  cancelada: 'error',
};

@Component({
  selector: 'app-invoices-page',
  standalone: true,
  imports: [
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    DataTableComponent,
    BadgeComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('invoices.title')" [subtitle]="t('invoices.subtitle')" [crumbs]="crumbs()" />

      <div class="surface-card mb-4 flex flex-wrap items-center gap-2 rounded-xl border p-3">
        <div class="relative min-w-[180px] flex-1">
          <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
            <app-icon name="search" [size]="16" />
          </span>
          <input
            [ngModel]="filters().query"
            (ngModelChange)="patch({ query: $event })"
            [placeholder]="t('invoices.searchPh')"
            class="focus-ring h-10 w-full rounded-lg border border-themed bg-transparent py-2 pr-3 pl-9 text-sm text-body"
          />
        </div>
        <select [class]="selectClass" [ngModel]="filters().type" (ngModelChange)="patch({ type: $event })">
          <option value="">{{ t('invoices.allTypes') }}</option>
          <option value="saida">{{ t('invoices.types.saida') }}</option>
          <option value="entrada">{{ t('invoices.types.entrada') }}</option>
        </select>
        <select [class]="selectClass" [ngModel]="filters().status" (ngModelChange)="patch({ status: $event })">
          <option value="">{{ t('filters.allStatus') }}</option>
          <option value="autorizada">{{ t('invoices.statuses.autorizada') }}</option>
          <option value="pendente">{{ t('invoices.statuses.pendente') }}</option>
          <option value="cancelada">{{ t('invoices.statuses.cancelada') }}</option>
        </select>
      </div>

      <app-data-table [columns]="columns()" [data]="rows()" [searchable]="false" [pageSize]="10" />
    </ng-container>

    <ng-template #numberCell let-inv>
      <span class="inline-flex items-center gap-2 font-medium text-heading">
        <app-icon name="receipt" [size]="16" class="text-brand-500" />
        {{ inv.number }}
      </span>
    </ng-template>

    <ng-template #typeCell let-inv>
      <app-badge [color]="inv.type === 'saida' ? 'brand' : 'gray'">{{ 'invoices.types.' + inv.type | transloco }}</app-badge>
    </ng-template>

    <ng-template #partyCell let-inv>
      <span class="text-body">{{ partyName(inv.partyId) }}</span>
    </ng-template>

    <ng-template #issueCell let-inv>
      <span class="tabular-nums text-body">{{ date(inv.issueDate) }}</span>
    </ng-template>

    <ng-template #taxCell let-inv>
      <span class="tabular-nums text-muted">{{ cur(inv.tax) }}</span>
    </ng-template>

    <ng-template #amountCell let-inv>
      <span class="font-semibold tabular-nums text-heading">{{ cur(inv.amount) }}</span>
    </ng-template>

    <ng-template #statusCell let-inv>
      <app-badge [color]="statusColorFor(inv.status)">{{ 'invoices.statuses.' + inv.status | transloco }}</app-badge>
    </ng-template>
  `,
})
export class InvoicesPageComponent implements AfterViewInit {
  private fin = inject(FinService);
  private transloco = inject(TranslocoService);
  private cdr = inject(ChangeDetectorRef);
  private lang = signal(this.transloco.getActiveLang());

  protected readonly selectClass = 'focus-ring h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body';

  statusColorFor(status: Invoice['status']) {
    return STATUS_COLOR[status];
  }

  readonly filters = signal<InvoiceFilters>({ query: '', type: '', status: '' });
  private ready = signal(false);

  @ViewChild('numberCell', { static: true }) numberCell!: TemplateRef<{ $implicit: Invoice }>;
  @ViewChild('typeCell', { static: true }) typeCell!: TemplateRef<{ $implicit: Invoice }>;
  @ViewChild('partyCell', { static: true }) partyCell!: TemplateRef<{ $implicit: Invoice }>;
  @ViewChild('issueCell', { static: true }) issueCell!: TemplateRef<{ $implicit: Invoice }>;
  @ViewChild('taxCell', { static: true }) taxCell!: TemplateRef<{ $implicit: Invoice }>;
  @ViewChild('amountCell', { static: true }) amountCell!: TemplateRef<{ $implicit: Invoice }>;
  @ViewChild('statusCell', { static: true }) statusCell!: TemplateRef<{ $implicit: Invoice }>;

  readonly rows = computed(() => filterInvoices(this.fin.invoices(), this.filters()));

  readonly columns = computed<DataColumn<Invoice>[]>(() => {
    if (!this.ready()) return [];
    const t = (k: string) => this.transloco.translate(k);
    return [
      { key: 'number', header: t('invoices.number'), cell: this.numberCell },
      { key: 'type', header: t('invoices.type'), sortable: false, cell: this.typeCell },
      { key: 'partyId', header: t('table.party'), sortable: false, cell: this.partyCell },
      { key: 'issueDate', header: t('invoices.issueDate'), cell: this.issueCell },
      { key: 'tax', header: t('invoices.tax'), cell: this.taxCell },
      { key: 'amount', header: t('invoices.amount'), cell: this.amountCell },
      { key: 'status', header: t('table.status'), sortable: false, cell: this.statusCell },
    ];
  });

  readonly crumbs = computed<Crumb[]>(() => [
    { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
    { label: this.transloco.translate('appNav.invoices') },
  ]);

  constructor() {
    usePageTitle('appNav.invoices');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  ngAfterViewInit() {
    this.ready.set(true);
    this.cdr.detectChanges();
  }

  patch(p: Partial<InvoiceFilters>) {
    this.filters.update((f) => ({ ...f, ...p }));
  }

  partyName(id: string) {
    return this.fin.parties().find((p) => p.id === id)?.name ?? '—';
  }
  cur(v: number) {
    return formatCurrency(v, this.lang());
  }
  date(iso: string) {
    return formatDate(iso, this.lang());
  }
}
