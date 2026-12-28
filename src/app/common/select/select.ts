import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextSelectId = 0;

/**
 * Reusable select input with label, options, and accessible error display.
 * Works with template-driven forms (`[(ngModel)]`) and reactive forms.
 */
@Component({
  selector: 'app-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: AppSelectComponent, multi: true }],
  templateUrl: './select.html',
  styleUrls: ['./select.scss'],
})
export class AppSelectComponent implements ControlValueAccessor {
  readonly label = input<string>('');
  readonly options = input<{ value: string; label: string }[]>([]);
  readonly placeholder = input<string>('');
  readonly isRequired = input<boolean>(false);
  readonly disabled = input<boolean>(false);

  protected readonly selectId = `app-select-${nextSelectId++}`;
  protected readonly value = signal('');
  protected readonly isDisabled = signal(false);

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void { this.value.set(value ?? ''); }
  registerOnChange(fn: (value: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this.isDisabled.set(isDisabled); }

  protected onSelect(event: Event): void {
    this.value.set((event.target as HTMLSelectElement).value);
    this.onChange(this.value());
  }
  protected onBlur(): void { this.onTouched(); }
}
