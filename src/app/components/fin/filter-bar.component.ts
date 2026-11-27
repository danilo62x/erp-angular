import { ChangeDetectionStrategy, Component, Input, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { FinService } from '@app/core/services/fin.service';
import type { PeriodFilter } from '@app/data/query';
import type { EntryStatus, EntryType } from '@app/data/types';
import { IconComponent } from '@app/components/ui/icon-base.component';

const selectClass = 'focus-ring h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body';
const PERIODS: PeriodFilter[] = ['all', '30d', '90d', '180d'];
const STATUSES: EntryStatus[] = ['pago', 'pendente', 'vencido'];

/** Filter toolbar wired to the persisted fin-store filters. */
@Component({
  selector: 'app-filter-bar',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card flex flex-wrap items-center gap-2 rounded-xl border p-3" *transloco="let t">
      <div class="relative min-w-[180px] flex-1">
        <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
          <app-icon name="search" [size]="16" />
        </span>
        <input
          [ngModel]="fin.filters().query"
          (ngModelChange)="fin.setFilters({ query: $event })"
          [placeholder]="t('filters.search')"
          class="focus-ring h-10 w-full rounded-lg border border-themed bg-transparent py-2 pr-3 pl-9 text-sm text-body"
        />
      </div>

      <select
        [class]="selectClass"
        [ngModel]="fin.filters().period"
        (ngModelChange)="fin.setFilters({ period: $event })"
      >
        @for (p of periods; track p) {
          <option [value]="p">{{ t('filters.period.' + p) }}</option>
        }
      </select>

      <select
        [class]="selectClass"
        [ngModel]="fin.filters().status"
        (ngModelChange)="fin.setFilters({ status: $event })"
      >
        <option value="">{{ t('filters.allStatus') }}</option>
        @for (s of statuses; track s) {
          <option [value]="s">{{ t('status.' + s) }}</option>
        }
      </select>

      <select
        [class]="selectClass"
        [ngModel]="fin.filters().categoryId"
        (ngModelChange)="fin.setFilters({ categoryId: $event })"
      >
        <option value="">{{ t('filters.allCategories') }}</option>
        @for (c of catList(); track c.id) {
          <option [value]="c.id">{{ c.name }}</option>
        }
      </select>

      @if (!lockType) {
        <select
          [class]="selectClass"
          [ngModel]="fin.filters().type"
          (ngModelChange)="fin.setFilters({ type: $event })"
        >
          <option value="">{{ t('filters.allTypes') }}</option>
          <option value="receita">{{ t('entryType.receita') }}</option>
          <option value="despesa">{{ t('entryType.despesa') }}</option>
        </select>
      }

      <button
        type="button"
        (click)="fin.resetFilters()"
        class="focus-ring inline-flex h-10 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm text-muted transition hover:text-body"
      >
        <app-icon name="refresh-cw" [size]="15" /> {{ t('filters.clear') }}
      </button>
    </div>
  `,
})
export class FilterBarComponent {
  protected fin = inject(FinService);

  /** lock the type filter to a fixed value (AP = despesa, AR = receita) */
  @Input() lockType?: EntryType;

  protected readonly selectClass = selectClass;
  protected readonly periods = PERIODS;
  protected readonly statuses = STATUSES;

  readonly catList = computed(() => {
    const cats = this.fin.categories();
    return this.lockType ? cats.filter((c) => c.type === this.lockType) : cats;
  });
}
