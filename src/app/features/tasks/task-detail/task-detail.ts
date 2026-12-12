import { Component, OnInit, inject, signal, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { Task } from '../../../core/models/task.model';
import { TaskService, UpdateTaskRequest, TaskOption } from '../../../core/services/task.service';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-task-detail',
  imports: [FormsModule, DatePipe],
  templateUrl: './task-detail.html',
  styleUrl: './task-detail.scss',
})
export class TaskDetail implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly taskService = inject(TaskService);
  private successTimer?: ReturnType<typeof setTimeout>;
  isLoadingStatuses = signal(true);
  isLoadingPriorities = signal(true);

  statusesError = signal<string | null>(null);
  prioritiesError = signal<string | null>(null);

  task = signal<Task | null>(null);

  isLoading = signal(true);
  isSaving = signal(false);

  statuses = signal<TaskOption[]>([]);
  priorities = signal<TaskOption[]>([]);

  successMessage = signal<string | null>(null);

  isDeleting = signal(false);

  errorMessage = signal<string | null>(null);

  // Form fields
  title = '';
  description = '';
  statusCode = '';
  priorityCode = '';
  dueDate = '';

  ngOnInit(): void {
    const taskId = this.route.snapshot.paramMap.get('taskId');

    if (!taskId) {
      this.errorMessage.set('Identifiant de tâche introuvable.');
      this.isLoading.set(false);
      return;
    }

    this.loadTask(taskId);
    this.loadOptions();
  }
  ngOnDestroy(): void {
    if (this.successTimer) {
      clearTimeout(this.successTimer);
    }
  }

  /**
   * Retrieves the selected task.
   */
  private loadTask(id: string): void {
    this.taskService.getTaskById(id).subscribe({
      next: (task) => {
        this.task.set(task);

        this.title = task.title;
        this.description = task.description ?? '';
        this.statusCode = task.statusCode;
        this.priorityCode = task.priorityCode;
        this.dueDate = task.dueDate ?? '';

        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Impossible de récupérer cette tâche.');
        this.isLoading.set(false);
      },
    });
  }

  /**
   * Saves the task modifications.
   */
  saveTask(): void {
    if (
      this.isLoading() ||
      this.isLoadingStatuses() ||
      this.isLoadingPriorities() ||
      this.isSaving() ||
      this.isDeleting()
    ) {
      return;
    }

    const currentTask = this.task();

    if (!currentTask) {
      return;
    }

    const normalizedTitle = this.title.trim();
    const normalizedDescription = this.description.trim();

    // Title validation
    if (!normalizedTitle) {
      this.errorMessage.set('Le titre de la tâche est obligatoire.');
      return;
    }

    if (normalizedTitle.length > 100) {
      this.errorMessage.set('Le titre ne doit pas dépasser 100 caractères.');
      return;
    }

    if (this.statusesError() || this.prioritiesError()) {
      this.errorMessage.set(
        'Impossible de modifier la tâche : les statuts ou les priorités n’ont pas pu être chargés. Veuillez réessayer.',
      );
      return;
    }

    // Status validation
    if (!this.statuses().some((status) => status.code === this.statusCode)) {
      this.errorMessage.set('Veuillez sélectionner un statut valide.');
      return;
    }

    // Priority validation
    if (!this.priorities().some((priority) => priority.code === this.priorityCode)) {
      this.errorMessage.set('Veuillez sélectionner une priorité valide.');
      return;
    }

    // Due date validation
    if (this.dueDate && !this.isValidDate(this.dueDate)) {
      this.errorMessage.set('La date d’échéance est invalide.');
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);

    // Clear a previous success timer
    if (this.successTimer) {
      clearTimeout(this.successTimer);
      this.successTimer = undefined;
    }

    const request: UpdateTaskRequest = {
      title: normalizedTitle,
      description: normalizedDescription || null,
      statusCode: this.statusCode,
      priorityCode: this.priorityCode,
      dueDate: this.dueDate || null,
    };

    this.isSaving.set(true);

    this.taskService.updateTask(currentTask.id, request).subscribe({
      next: (updatedTask) => {
        this.task.set(updatedTask);

        this.title = updatedTask.title;
        this.description = updatedTask.description ?? '';
        this.statusCode = updatedTask.statusCode;
        this.priorityCode = updatedTask.priorityCode;
        this.dueDate = updatedTask.dueDate ?? '';

        this.isSaving.set(false);

        this.successMessage.set('Task updated successfully!');

        this.successTimer = setTimeout(() => {
          this.successMessage.set(null);
          this.successTimer = undefined;
        }, 4000);
      },

      error: () => {
        this.errorMessage.set('Impossible de modifier cette tâche.');
        this.isSaving.set(false);
      },
    });
  }

  /**
   * Returns to the dashboard.
   */
  cancel(): void {
    this.router.navigate(['/dashboard']);
  }
  /**
   * Retrieves available statuses and priorities.
   */
  private loadOptions(): void {
    this.statusesError.set(null);
    this.prioritiesError.set(null);

    this.isLoadingStatuses.set(true);
    this.isLoadingPriorities.set(true);
    this.taskService.getStatuses().subscribe({
      next: (statuses) => {
        this.statuses.set(statuses);
        this.isLoadingStatuses.set(false);
      },
      error: () => {
        this.statusesError.set('Impossible de récupérer les statuts.');
        this.isLoadingStatuses.set(false);
      },
    });

    this.taskService.getPriorities().subscribe({
      next: (priorities) => {
        this.priorities.set(priorities);
        this.isLoadingPriorities.set(false);
      },
      error: () => {
        this.prioritiesError.set('Impossible de récupérer les priorités.');
        this.isLoadingPriorities.set(false);
      },
    });
  }

  deleteTask(): void {
    if (this.isLoading() || this.isDeleting() || this.isSaving()) {
      return;
    }

    const currentTask = this.task();

    if (!currentTask) {
      return;
    }

    const confirmed = window.confirm(
      'Are you sure you want to delete this task? This action cannot be undone.',
    );

    if (!confirmed) {
      return;
    }

    this.isDeleting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.taskService.deleteTask(currentTask.id).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },

      error: () => {
        this.errorMessage.set('Impossible de supprimer cette tâche.');
        this.isDeleting.set(false);
      },
    });
  }

  private isValidDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const [year, month, day] = value.split('-').map(Number);

    const date = new Date(Date.UTC(year, month - 1, day));

    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }
}
