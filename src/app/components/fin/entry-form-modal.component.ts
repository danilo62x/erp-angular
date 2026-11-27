import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, type FormGroup } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { FinService, type EntryDraft } from '@app/core/services/fin.service';
import { UiService } from '@app/core/services/ui.service';
import type { CostCenter, Entry, EntryType } from '@app/data/types';
import { ModalComponent } from '@app/components/ui/modal.component';
import { FormFieldComponent } from '@app/components/ui/form-field.component';

const COST_CENTERS: CostCenter[] = ['comercial', 'operacoes', 'administrativo', 'financeiro', 'marketing', 'ti'];

function toDateInput(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

@Component({
  selector: 'app-entry-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoModule, ModalComponent, FormFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      *transloco="let t"
      [open]="open"
      (closed)="closed.emit()"
      size="lg"
      [title]="editing() ? t('entryForm.editTitle') : t('entryForm.newTitle')"
      [subtitle]="editing() ? t('entryForm.editSubtitle') : t('entryForm.newSubtitle')"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <app-form-field
          [control]="fc('description')"
          name="description"
          [label]="t('entryForm.description')"
          [placeholder]="t('entryForm.descriptionPh')"
          [errorText]="t('form.required')"
        />

        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field [control]="fc('type')" name="type" [label]="t('entryForm.type')" control-type="select">
            <option value="receita">{{ t('entryType.receita') }}</option>
            <option value="despesa">{{ t('entryType.despesa') }}</option>
          </app-form-field>
          <app-form-field
            [control]="fc('amount')"
            name="amount"
            type="number"
            [label]="t('entryForm.amount')"
            placeholder="0,00"
            [errorText]="t('form.required')"
          />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field [control]="fc('categoryId')" name="categoryId" [label]="t('entryForm.category')" control-type="select" [errorText]="t('form.required')">
            <option value="">{{ t('form.choose') }}</option>
            @for (c of catList(); track c.id) {
              <option [value]="c.id">{{ c.name }}</option>
            }
          </app-form-field>
          <app-form-field [control]="fc('partyId')" name="partyId" [label]="t('entryForm.' + partyKind())" control-type="select" [errorText]="t('form.required')">
            <option value="">{{ t('form.choose') }}</option>
            @for (p of partyList(); track p.id) {
              <option [value]="p.id">{{ p.name }}</option>
            }
          </app-form-field>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field [control]="fc('dueDate')" name="dueDate" type="date" [label]="t('entryForm.dueDate')" [errorText]="t('form.required')" />
          <app-form-field [control]="fc('accountId')" name="accountId" [label]="t('entryForm.account')" control-type="select">
            @for (a of fin.accounts(); track a.id) {
              <option [value]="a.id">{{ a.name }} · {{ a.bank }}</option>
            }
          </app-form-field>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field [control]="fc('costCenter')" name="costCenter" [label]="t('entryForm.costCenter')" control-type="select">
            @for (cc of costCenters; track cc) {
              <option [value]="cc">{{ t('costCenter.' + cc) }}</option>
            }
          </app-form-field>
          <app-form-field [control]="fc('invoiceNumber')" name="invoiceNumber" [label]="t('entryForm.invoice')" placeholder="000.000.000" />
        </div>

        <div class="flex items-center justify-end gap-2 border-t border-themed pt-4">
          <button
            type="button"
            (click)="closed.emit()"
            class="focus-ring rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="submit"
            class="focus-ring rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            {{ editing() ? t('common.save') : t('common.create') }}
          </button>
        </div>
      </form>
    </app-modal>
  `,
})
export class EntryFormModalComponent {
  protected fin = inject(FinService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private fb = inject(FormBuilder);

  @Input() open = false;
  /** lock the type when opened from AP / AR */
  @Input() set lockType(v: EntryType | undefined) {
    this._lockType.set(v);
    if (v) this.form.get('type')?.setValue(v);
  }
  /** entry being edited; undefined → create */
  @Input() set entry(v: Entry | null | undefined) {
    this._entry.set(v ?? null);
    this.reset();
  }

  @Output() closed = new EventEmitter<void>();

  private _lockType = signal<EntryType | undefined>(undefined);
  private _entry = signal<Entry | null>(null);

  protected readonly costCenters = COST_CENTERS;
  readonly editing = computed(() => this._entry() !== null);

  protected form: FormGroup = this.fb.group({
    description: ['', [Validators.required, Validators.minLength(3)]],
    type: ['despesa', Validators.required],
    categoryId: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    dueDate: [toDateInput(new Date().toISOString()), Validators.required],
    accountId: ['', Validators.required],
    costCenter: ['administrativo', Validators.required],
    partyId: ['', Validators.required],
    invoiceNumber: [''],
  });

  private currentType = signal<EntryType>('despesa');

  constructor() {
    this.form.get('type')?.valueChanges.subscribe((v: EntryType) => this.currentType.set(v));
  }

  fc(name: string) {
    return this.form.get(name) as import('@angular/forms').FormControl;
  }

  readonly catList = computed(() => this.fin.categories().filter((c) => c.type === this.currentType()));
  readonly partyKind = computed(() => (this.currentType() === 'receita' ? 'cliente' : 'fornecedor'));
  readonly partyList = computed(() => this.fin.parties().filter((p) => p.kind === this.partyKind()));

  private reset() {
    const entry = this._entry();
    const defaultType: EntryType = this._lockType() ?? entry?.type ?? 'despesa';
    this.currentType.set(defaultType);
    this.form.reset({
      description: entry?.description ?? '',
      type: defaultType,
      categoryId: entry?.categoryId ?? '',
      amount: entry?.amount ?? 0,
      dueDate: entry ? toDateInput(entry.dueDate) : toDateInput(new Date().toISOString()),
      accountId: entry?.accountId ?? this.fin.accounts()[0]?.id ?? '',
      costCenter: entry?.costCenter ?? 'administrativo',
      partyId: entry?.partyId ?? '',
      invoiceNumber: entry?.invoiceNumber ?? '',
    });
    if (this._lockType()) this.form.get('type')?.disable({ emitEvent: false });
    else this.form.get('type')?.enable({ emitEvent: false });
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const values = this.form.getRawValue();
    const draft: EntryDraft = { ...values, amount: Number(values.amount) };
    const entry = this._entry();
    if (entry) {
      this.fin.updateEntry(entry.id, {
        description: draft.description,
        type: draft.type,
        categoryId: draft.categoryId,
        amount: draft.amount,
        dueDate: new Date(draft.dueDate).toISOString(),
        accountId: draft.accountId,
        costCenter: draft.costCenter,
        partyId: draft.partyId,
        invoiceNumber: draft.invoiceNumber || undefined,
      });
      this.ui.notifySuccess(this.transloco.translate('entryForm.updated'));
    } else {
      this.fin.addEntry(draft);
      this.ui.notifySuccess(this.transloco.translate('entryForm.created'));
    }
    this.closed.emit();
  }
}
