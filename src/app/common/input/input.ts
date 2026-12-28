import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export type AppInputValidator = (value: string) => string | null;

let nextInputId = 0;

/**
 * Standalone text input with an optional label, hint, and lightweight
 * client-side validators. Works both with template-driven forms (`[(ngModel)]`)
 * and reactive forms via ControlValueAccessor.
 */
@Component({
  selector: 'app-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: AppInputComponent, multi: true }],
  templateUrl: './input.html',
  styleUrls: ['./input.scss'],
})
export class AppInputComponent implements ControlValueAccessor {
  readonly label = input<string>('');
  readonly type = input<string>('text');
  readonly placeholder = input<string>('');
  readonly hint = input<string>('');
  readonly isRequired = input<boolean>(false);
  readonly validators = input<AppInputValidator[]>([]);
  readonly disabled = input<boolean>(false);
  readonly autocomplete = input<string>('');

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