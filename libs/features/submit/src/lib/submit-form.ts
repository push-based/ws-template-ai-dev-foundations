import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  AsyncValidatorFn,
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Observable, of, timer } from 'rxjs';
import { first, map, switchMap } from 'rxjs/operators';
import { SubmissionService, Submission } from '@devconf/core';
import { DatePicker } from '@devconf/shared';
import { Alert, Button, Card, FormInput, Hint, PageHeader } from '@devconf/design-system';

@Component({
  selector: 'app-submit-form',
  imports: [ReactiveFormsModule, DatePicker, Alert, Button, Card, FormInput, Hint, PageHeader],
  templateUrl: './submit-form.html',
  changeDetection: ChangeDetectionStrategy.Default,
})
export class SubmitForm {
  private readonly fb = inject(FormBuilder);
  private readonly submission = inject(SubmissionService);

  protected readonly step = signal(0);
  protected readonly totalSteps = 3;
  protected readonly submitted = signal<{ id: string } | null>(null);

  protected readonly form: FormGroup = this.fb.group({
    title: [
      '',
      [Validators.required, Validators.minLength(6)],
      [this.uniqueTitleValidator()],
    ],
    abstract: ['', [Validators.required, Validators.minLength(30)]],
    track: ['', Validators.required],
    level: ['intermediate', Validators.required],
    durationMin: [null as number | null, [Validators.required, Validators.min(15)]],
    preferredDate: ['', Validators.required],
    coSpeakers: this.fb.array([] as FormGroup[]),
    agreeCoC: [false, Validators.requiredTrue],
  });

  // Read once in the template so zoneless CD re-runs on every status change
  // (including async-validator resolution).
  protected readonly status = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });

  protected get coSpeakers(): FormArray {
    return this.form.get('coSpeakers') as FormArray;
  }

  protected addCoSpeaker(): void {
    this.coSpeakers.push(
      this.fb.group({
        name: ['', Validators.required],
        email: ['', [Validators.required, Validators.email]],
      }),
    );
  }

  protected removeCoSpeaker(index: number): void {
    this.coSpeakers.removeAt(index);
  }

  protected control(name: string): AbstractControl | null {
    return this.form.get(name);
  }

  protected stepValid(index: number): boolean {
    const groups: string[][] = [
      ['title', 'abstract'],
      ['track', 'level', 'durationMin'],
      ['preferredDate', 'coSpeakers', 'agreeCoC'],
    ];
    return groups[index].every((name) => this.form.get(name)?.valid ?? false);
  }

  protected next(): void {
    if (this.stepValid(this.step())) {
      this.step.update((s) => Math.min(s + 1, this.totalSteps - 1));
    } else {
      this.markStepTouched(this.step());
    }
  }

  protected prev(): void {
    this.step.update((s) => Math.max(s - 1, 0));
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submission.submit(this.form.value as Submission).subscribe((result) => {
      this.submitted.set(result);
    });
  }

  private markStepTouched(index: number): void {
    const groups: string[][] = [
      ['title', 'abstract'],
      ['track', 'level', 'durationMin'],
      ['preferredDate', 'coSpeakers', 'agreeCoC'],
    ];
    for (const name of groups[index]) {
      this.form.get(name)?.markAllAsTouched();
    }
  }

  private uniqueTitleValidator(): AsyncValidatorFn {
    return (control: AbstractControl): Observable<{ taken: true } | null> => {
      const value = String(control.value ?? '').trim();
      if (value.length < 6) {
        return of(null);
      }
      return timer(500).pipe(
        switchMap(() => this.submission.checkTitleUnique(value)),
        map((unique) => (unique ? null : ({ taken: true } as const))),
        first(),
      );
    };
  }
}
