import { ChangeDetectionStrategy, Component, EventEmitter, Input, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { Output } from '@angular/core';
import { CATEGORY_BY_ID } from '@app/data/mock';
import { liveStatus } from '@app/data/query';
import { FinService } from '@app/core/services/fin.service';
import { UiService } from '@app/core/services/ui.service';
import { formatDate } from '@app/lib/format';
import type { Entry } from '@app/data/types';
import { DrawerComponent } from '@app/components/ui/drawer.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import { AmountTextComponent } from './amount-text.component';
import { StatusPillComponent } from './status-pill.component';
import { DueDateBadgeComponent } from './due-date-badge.component';

@Component({
  selector: 'app-entry-detail-drawer',
  standalone: true,
  imports: [
    TranslocoModule,
    DrawerComponent,
    IconComponent,
    AmountTextComponent,
    StatusPillComponent,
    DueDateBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-drawer *transloco="let t" [open]="!!entry()" (closed)="closed.emit()" [title]="t('entryDetail.title')">
      @if (entry(); as e) {
        <div class="space-y-5">
          <div class="text-center">
            <app-amount-text [value]="e.amount" [type]="e.type" class="text-2xl" />
            <p class="mt-1 text-sm text-muted">{{ e.description }}</p>
            <div class="mt-3 flex justify-center">
              <app-status-pill [status]="status()" />
            </div>
          </div>

          <div class="surface-card rounded-xl border p-4">
            <div class="flex items-center justify-between gap-4 border-b border-themed py-3">
              <span class="text-sm text-muted">{{ t('entryForm.type') }}</span>
              <span class="text-right text-sm font-medium text-heading">{{ t('entryType.' + e.type) }}</span>
            </div>
            <div class="flex items-center justify-between gap-4 border-b border-themed py-3">
              <span class="text-sm text-muted">{{ t('entryForm.category') }}</span>
              <span class="text-right text-sm font-medium text-heading">{{ cat()?.name }}</span>
            </div>
            <div class="flex items-center justify-between gap-4 border-b border-themed py-3">
              <span class="text-sm text-muted">{{ t('entryForm.dueDate') }}</span>
              <span class="text-right text-sm font-medium text-heading">
                <app-due-date-badge [date]="e.dueDate" [paid]="status() === 'pago'" />
              </span>
            </div>
            @if (e.paidDate) {
              <div class="flex items-center justify-between gap-4 border-b border-themed py-3">
                <span class="text-sm text-muted">{{ t('entryDetail.paidOn') }}</span>
                <span class="text-right text-sm font-medium text-heading">{{ paidDateText() }}</span>
              </div>
            }
            <div class="flex items-center justify-between gap-4 border-b border-themed py-3">
              <span class="text-sm text-muted">{{ t('entryForm.account') }}</span>
              <span class="text-right text-sm font-medium text-heading">{{ account()?.name }}</span>
            </div>
            <div class="flex items-center justify-between gap-4 border-b border-themed py-3">
              <span class="text-sm text-muted">{{ t('entryForm.costCenter') }}</span>
              <span class="text-right text-sm font-medium text-heading">{{ t('costCenter.' + e.costCenter) }}</span>
            </div>
            <div class="flex items-center justify-between gap-4 border-b border-themed py-3">
              <span class="text-sm text-muted">{{ e.type === 'receita' ? t('entryForm.cliente') : t('entryForm.fornecedor') }}</span>
              <span class="text-right text-sm font-medium text-heading">{{ party()?.name }}</span>
            </div>
            @if (e.invoiceNumber) {
              <div class="flex items-center justify-between gap-4 border-b border-themed py-3">
                <span class="text-sm text-muted">{{ t('entryForm.invoice') }}</span>
                <span class="text-right text-sm font-medium text-heading">{{ e.invoiceNumber }}</span>
              </div>
            }
            <div class="flex items-center justify-between gap-4 py-3 last:border-0">
              <span class="text-sm text-muted">{{ t('entryDetail.reconciled') }}</span>
              <span class="text-right text-sm font-medium text-heading">{{ e.reconciled ? t('common.yes') : t('common.no') }}</span>
            </div>
          </div>

          <div class="flex flex-col gap-2">
            @if (status() !== 'pago') {
              <button
                type="button"
                (click)="markPaid(e)"
                class="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-success-500 text-sm font-medium text-white transition hover:bg-success-600"
              >
                <app-icon name="check-circle" [size]="18" /> {{ t('entryDetail.markPaid') }}
              </button>
            }
            <button
              type="button"
              (click)="fin.toggleReconciled(e.id)"
              class="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="list-checks" [size]="18" /> {{ t('entryDetail.toggleReconcile') }}
            </button>
            <button
              type="button"
              (click)="edit.emit(e)"
              class="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="edit" [size]="18" /> {{ t('common.edit') }}
            </button>
          </div>
        </div>
      }
    </app-drawer>
  `,
})
export class EntryDetailDrawerComponent {
  protected fin = inject(FinService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  @Input() set entryValue(v: Entry | null) {
    this._entry.set(v);
  }
  @Output() closed = new EventEmitter<void>();
  @Output() edit = new EventEmitter<Entry>();

  private _entry = signal<Entry | null>(null);
  readonly entry = this._entry.asReadonly();

  readonly status = computed(() => {
    const e = this._entry();
    return e ? liveStatus(e) : 'pendente';
  });
  readonly cat = computed(() => {
    const e = this._entry();
    return e ? CATEGORY_BY_ID[e.categoryId] : undefined;
  });
  readonly account = computed(() => {
    const e = this._entry();
    return e ? this.fin.accounts().find((a) => a.id === e.accountId) : undefined;
  });
  readonly party = computed(() => {
    const e = this._entry();
    return e ? this.fin.parties().find((p) => p.id === e.partyId) : undefined;
  });
  readonly paidDateText = computed(() => {
    const e = this._entry();
    return e?.paidDate ? formatDate(e.paidDate, this.transloco.getActiveLang()) : '';
  });

  markPaid(e: Entry) {
    this.fin.markPaid(e.id);
    this.ui.notifySuccess(this.transloco.translate('entryDetail.markedPaid'));
    this.closed.emit();
  }
}
