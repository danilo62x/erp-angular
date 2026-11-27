import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { amountColor, formatCurrency, formatSigned } from '@app/lib/format';
import type { EntryType } from '@app/data/types';

/** Money amount: green for receita (inflow), red for despesa (outflow). */
@Component({
  selector: 'app-amount-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="'font-semibold tabular-nums ' + color() + ' ' + class">{{ text() }}</span>`,
})
export class AmountTextComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  @Input({ required: true }) set value(v: number) {
    this._value.set(v);
  }
  @Input({ required: true }) set type(v: EntryType) {
    this._type.set(v);
  }
  /** render with +/- sign and green/red color (receita/despesa) */
  @Input() set signed(v: boolean) {
    this._signed.set(v);
  }
  @Input() class = '';

  private _value = signal(0);
  private _type = signal<EntryType>('receita');
  private _signed = signal(true);

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly color = computed(() => (this._signed() ? amountColor(this._type()) : 'text-heading'));
  readonly text = computed(() =>
    this._signed()
      ? formatSigned(this._value(), this._type(), this.lang())
      : formatCurrency(Math.abs(this._value()), this.lang())
  );
}
