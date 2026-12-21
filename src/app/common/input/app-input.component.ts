import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** A synchronous inner validator: returns an error message or null when the value is valid. */
export type AppInputValidator = (value: string) => string | null;

let nextInputId = 0;

/**
 * Reusable text input with label, hint, required marker, inner validation, and
 * accessible error display. Works with template-driven forms (`[(ngModel)]`)
 * and reactive forms via ControlValueAccessor.
 */
@Component({
  selector: 'app-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: AppInputComponent, multi: true }],
  styles: `
    .form-field { display: grid; gap: 6px; }
    label { color: #243d50; font-size: 13px; font-weight: 600; }
    .required-mark { margin-left: 4px; color: #c0392b; }
    input {
      width: 100%; min-height: 44px; padding: 0 14px;
      border: 1px solid #dce3e8; border-radius: 5px; outline: none;
      background: #fff; color: #142f43; font: inherit; font-size: 14px;
      transition: border-color 150ms ease, box-shadow 150ms ease;
    }
    input:focus { border-color: #1783c2; box-shadow: 0 0 0 3px rgb(23 131 194 / 12%); }
    input:disabled { background: #f3f6f8; cursor: not-allowed; }
    input.ng-invalid.ng-touched, input.has-error { border-color: #c0392b; }
    .field-hint { color: #91a0aa; font-size: 11px; }
    .field-error { color: #c0392b; font-size: 12px; }
  `,
  template: `
    <div class="form-field">
      @if (label()) {
        <label [for]="inputId">
          {{ label() }}
          @if (isRequired()) {
            <span class="required-mark" aria-hidden="true">*</span>
          }
        </label>
      }
      <input
        [id]="inputId"
        [type]="type()"
        [placeholder]="placeholder()"
        [value]="value()"
        [disabled]="isDisabled()"
        [class.has-error]="showError()"
        [attr.autocomplete]="type() === 'password' ? 'current-password' : 'off'"
        (input)="onInput($event)"
        (blur)="onBlur()"
      />
      @if (hint() && !showError()) {
        <span class="field-hint">{{ hint() }}</span>
      }
      @if (showError()) {
        <span class="field-error" role="alert">{{ errorMessage() }}</span>
      }
    </div>
  `,
})
export class AppInputComponent implements ControlValueAccessor {
  readonly label = input<string>('');
  readonly type = input<string>('text');
  readonly placeholder = input<string>('');
  readonly hint = input<string>('');
  readonly isRequired = input<boolean>(false);
  readonly validators = input<AppInputValidator[]>([]);
  readonly disabled = input<boolean>(false);

  protected readonly inputId = `app-input-${nextInputId++}`;
  protected readonly value = signal('');
  protected readonly touched = signal(false);
  protected readonly isDisabled = signal(false);

  protected readonly errorMessage = computed(() => {
    for (const validate of this.validators()) {
      const error = validate(this.value());
      if (error) {
        return error;
      }
    }
    return null;
  });

  protected readonly showError = computed(() => this.touched() && this.errorMessage() !== null);

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  protected onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.value.set(value);
    this.onChange(value);
  }

  protected onBlur(): void {
    this.touched.set(true);
    this.onTouched();
  }
}