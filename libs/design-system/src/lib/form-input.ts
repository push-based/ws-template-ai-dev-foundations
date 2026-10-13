import { Directive, booleanAttribute, computed, input } from '@angular/core';

/** `<input dsInput>`, `<select dsInput compact>`, `<textarea dsInput>` */
@Directive({
  selector: 'input[dsInput], select[dsInput], textarea[dsInput]',
  host: { '[class]': 'classes()' },
})
export class FormInput {
  readonly compact = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(
    () => `rounded-md border border-slate-300 text-sm px-3 ${this.compact() ? 'py-1.5' : 'py-2'}`,
  );
}
