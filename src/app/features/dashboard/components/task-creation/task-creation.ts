import { Component, OnInit, inject, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { TaskService, TaskOption } from '../../../../core/services/task.service';
import { Task } from '../../../../core/models/task.model';

@Component({
  selector: 'app-task-creation',
  imports: [ReactiveFormsModule],
  templateUrl: './task-creation.html',
  styleUrl: './task-creation.scss',
})
export class TaskCreation implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly taskService = inject(TaskService);

  // Emitted when a task has been successfully created.
  taskCreated = output<Task>();
  closed = output<void>();

  // Available options from backend.
  statuses = signal<TaskOption[]>([]);
  priorities = signal<TaskOption[]>([]);

  // Loading and error states.
  isLoadingOptions = signal(true);
  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);

  // Reactive form.
  taskForm = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(100)]],
    description: [''],
    statusCode: ['TODO', Validators.required],
    priorityCode: ['MEDIUM', Validators.required],
    dueDate: [''],
  });

  ngOnInit(): void {
    this.loadOptions();
  }

  /**
   * Retrieves statuses and priorities from backend.
   */
  private loadOptions(): void {
    this.isLoadingOptions.set(true);
    this.errorMessage.set(null);

    forkJoin({
      statuses: this.taskService.getStatuses(),
      priorities: this.taskService.getPriorities(),
    }).subscribe({
      next: ({ statuses, priorities }) => {
        this.statuses.set(statuses);
        this.priorities.set(priorities);

        // Select default values if they exist.
        if (statuses.length > 0) {
          this.taskForm.controls.statusCode.setValue(
            statuses.find((item) => item.code === 'TODO')?.code ?? statuses[0].code,
          );
        }

        if (priorities.length > 0) {
          this.taskForm.controls.priorityCode.setValue(
            priorities.find((item) => item.code === 'MEDIUM')?.code ?? priorities[0].code,
          );
        }

        this.isLoadingOptions.set(false);
      },
      error: (error) => {
        console.error('Error loading task options:', error);
        this.errorMessage.set('Impossible de récupérer les statuts et priorités.');
        this.isLoadingOptions.set(false);
      },
    });
  }

  /**
   * Creates a new task.
   */
  onSubmit(): void {
    if (this.taskForm.invalid || this.isSubmitting()) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const formValue = this.taskForm.getRawValue();

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const request = {
      title: (formValue.title ?? '').trim(),
      description: formValue.description?.trim() || null,
      statusCode: formValue.statusCode ?? 'TODO',
      priorityCode: formValue.priorityCode ?? 'MEDIUM',
      dueDate: formValue.dueDate || null,
    };

    this.taskService.createTask(request).subscribe({
      next: (createdTask) => {
        this.isSubmitting.set(false);
        this.taskCreated.emit(createdTask);
      },
      error: (error) => {
        console.error('Error creating task:', error);

        this.errorMessage.set(
          error.error?.message || 'Une erreur est survenue lors de la création de la tâche.',
        );

        this.isSubmitting.set(false);
      },
    });
  }
}
