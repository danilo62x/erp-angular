import {
  ChangeDetectionStrategy,
  Component,
  Input,
  TemplateRef,
  ViewChild,
  AfterViewInit,
  ChangeDetectorRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { CATEGORY_BY_ID } from '@app/data/mock';
import { filterEntries, liveStatus, sortByDueDesc } from '@app/data/query';
import { FinService } from '@app/core/services/fin.service';
import { UiService } from '@app/core/services/ui.service';
import { formatDate } from '@app/lib/format';
import type { Entry, EntryType } from '@app/data/types';
import { DataTableComponent, type DataColumn } from '@app/components/ui/data-table.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import { FilterBarComponent } from './filter-bar.component';
import { AmountTextComponent } from './amount-text.component';
import { StatusPillComponent } from './status-pill.component';
import { DueDateBadgeComponent } from './due-date-badge.component';
import { EntryFormModalComponent } from './entry-form-modal.component';
import { EntryDetailDrawerComponent } from './entry-detail-drawer.component';

/**
 * Reusable ledger table for Accounts Payable / Receivable / all entries:
 * persisted filters + create/edit modal + mark-as-paid + detail drawer.
 */
@Component({
  selector: 'app-ledger-view',
  standalone: true,
  imports: [
    TranslocoModule,
    DataTableComponent,
    IconComponent,
    FilterBarComponent,
    AmountTextComponent,
    StatusPillComponent,
    DueDateBadgeComponent,
    EntryFormModalComponent,
    EntryDetailDrawerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4" *transloco="let t">
      <div class="flex items-center justify-end">
        <button
          type="button"
          (click)="openCreate()"
          class="focus-ring inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" /> {{ t('entryForm.newTitle') }}
        </button>
      </div>

      <app-filter-bar [lockType]="lockType" />

      <app-data-table [columns]="columns()" [data]="rows()" [searchable]="false" [pageSize]="10" />

      <p class="text-xs text-muted">{{ t('table.lastUpdated', { date: today() }) }}</p>

      <app-entry-form-modal [open]="formOpen()" [entry]="editing()" [lockType]="lockType" (closed)="formOpen.set(false)" />
      <app-entry-detail-drawer [entryValue]="selected()" (closed)="selected.set(null)" (edit)="onEdit($event)" />
    </div>

    <!-- cell templates -->
    <ng-template #descCell let-e>
      <button type="button" (click)="selected.set(e)" class="text-left">
        <span class="font-medium text-heading hover:text-brand-600">{{ e.description }}</span>
        <span class="block text-xs text-muted">{{ catName(e.categoryId) }}</span>
      </button>
    </ng-template>

    <ng-template #partyCell let-e>
      <span class="text-body">{{ partyName(e.partyId) }}</span>
    </ng-template>

    <ng-template #dueCell let-e>
      <app-due-date-badge [date]="e.dueDate" [paid]="liveStatusFn(e) === 'pago'" />
    </ng-template>

    <ng-template #statusCell let-e>
      <app-status-pill [status]="liveStatusFn(e)" />
    </ng-template>

    <ng-template #amountCell let-e>
      <app-amount-text [value]="e.amount" [type]="e.type" />
    </ng-template>

    <ng-template #actionsCell let-e>
      <div class="flex items-center justify-end gap-1" *transloco="let t">
        @if (liveStatusFn(e) !== 'pago') {
          <button
            type="button"
            [title]="t('entryDetail.markPaid')"
            (click)="markPaid(e)"
            class="flex h-8 w-8 items-center justify-center rounded-lg text-success-600 hover:bg-success-50 dark:hover:bg-success-500/10"
          >
            <app-icon name="check-circle" [size]="16" />
          </button>
        }
        <button
          type="button"
          [title]="t('common.edit')"
          (click)="onEdit(e)"
          class="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <app-icon name="edit" [size]="16" />
        </button>
      </div>
    </ng-template>
  `,
})
export class LedgerViewComponent implements AfterViewInit {
  protected fin = inject(FinService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private cdr = inject(ChangeDetectorRef);

  /** AP = despesa, AR = receita, undefined = all (lançamentos) */
  @Input() lockType?: EntryType;

  @ViewChild('descCell', { static: true }) descCell!: TemplateRef<{ $implicit: Entry }>;
  @ViewChild('partyCell', { static: true }) partyCell!: TemplateRef<{ $implicit: Entry }>;
  @ViewChild('dueCell', { static: true }) dueCell!: TemplateRef<{ $implicit: Entry }>;
  @ViewChild('statusCell', { static: true }) statusCell!: TemplateRef<{ $implicit: Entry }>;
  @ViewChild('amountCell', { static: true }) amountCell!: TemplateRef<{ $implicit: Entry }>;
  @ViewChild('actionsCell', { static: true }) actionsCell!: TemplateRef<{ $implicit: Entry }>;

  readonly selected = signal<Entry | null>(null);
  readonly editing = signal<Entry | null>(null);
  readonly formOpen = signal(false);
  private ready = signal(false);

  protected readonly liveStatusFn = liveStatus;

  ngAfterViewInit() {
    this.ready.set(true);
    this.cdr.detectChanges();
  }

  readonly rows = computed(() => {
    const entries = this.fin.entries();
    const filters = this.fin.filters();
    const scoped = this.lockType ? entries.filter((e) => e.type === this.lockType) : entries;
    return sortByDueDesc(filterEntries(scoped, filters));
  });

  readonly columns = computed<DataColumn<Entry>[]>(() => {
    if (!this.ready()) return [];
    const t = (k: string) => this.transloco.translate(k);
    const partyHeader =
      this.lockType === 'receita'
        ? t('entryForm.cliente')
        : this.lockType === 'despesa'
          ? t('entryForm.fornecedor')
          : t('table.party');
    return [
      { key: 'description', header: t('table.description'), cell: this.descCell },
      { key: 'partyId', header: partyHeader, sortable: false, cell: this.partyCell },
      { key: 'dueDate', header: t('table.dueDate'), cell: this.dueCell },
      { key: 'status', header: t('table.status'), sortable: false, cell: this.statusCell },
      { key: 'amount', header: t('table.amount'), cell: this.amountCell },
      { key: 'actions', header: '', sortable: false, align: 'right', cell: this.actionsCell },
    ];
  });

  readonly today = computed(() => formatDate(new Date().toISOString(), this.transloco.getActiveLang()));

  catName(id: string) {
    return CATEGORY_BY_ID[id]?.name ?? '';
  }
  partyName(id: string) {
    return this.fin.parties().find((p) => p.id === id)?.name ?? '—';
  }

  openCreate() {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  onEdit(e: Entry) {
    this.selected.set(null);
    this.editing.set(e);
    this.formOpen.set(true);
  }

  markPaid(e: Entry) {
    this.fin.markPaid(e.id);
    this.ui.notifySuccess(this.transloco.translate('entryDetail.markedPaid'));
  }
}
