import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { CATEGORY_BY_ID } from '@app/data/mock';
import { liveStatus } from '@app/data/query';
import type { Entry, Party } from '@app/data/types';
import { IconComponent } from '@app/components/ui/icon-base.component';
import { AmountTextComponent } from './amount-text.component';
import { StatusPillComponent } from './status-pill.component';

/** Compact entry list row used on the dashboard (recent / due soon). */
@Component({
  selector: 'app-entry-row',
  standalone: true,
  imports: [TranslocoModule, IconComponent, AmountTextComponent, StatusPillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      (click)="rowClick.emit(entry)"
      class="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-gray-50 dark:hover:bg-white/5"
      *transloco="let t"
    >
      <span
        [class]="
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full ' +
          (isReceita
            ? 'bg-success-50 text-success-600 dark:bg-success-500/15'
            : 'bg-error-50 text-error-600 dark:bg-error-500/15')
        "
      >
        <app-icon [name]="isReceita ? 'arrow-down-left' : 'arrow-up-right'" [size]="18" [strokeWidth]="2.2" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-medium text-heading">{{ entry.description }}</p>
        <p class="truncate text-xs text-muted">
          {{ party?.name ?? t('category.' + cat.group) }} · {{ cat.name }}
        </p>
      </div>
      <div class="flex flex-col items-end gap-1">
        <app-amount-text [value]="entry.amount" [type]="entry.type" />
        @if (showStatus) { <app-status-pill [status]="status" /> }
      </div>
    </button>
  `,
})
export class EntryRowComponent {
  @Input({ required: true }) entry!: Entry;
  @Input() party?: Party;
  @Input() showStatus = true;
  @Output() rowClick = new EventEmitter<Entry>();

  protected readonly CATEGORY_BY_ID = CATEGORY_BY_ID;

  get cat() {
    return CATEGORY_BY_ID[this.entry.categoryId];
  }
  get isReceita() {
    return this.entry.type === 'receita';
  }
  get status() {
    return liveStatus(this.entry);
  }
}
