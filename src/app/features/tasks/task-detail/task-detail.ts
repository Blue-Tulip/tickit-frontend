import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { timer } from 'rxjs';
import { Task } from '../../../core/models/task.model';
import { TaskService, UpdateTaskRequest, TaskOption } from '../../../core/services/task.service';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-task-detail',
  imports: [FormsModule, DatePipe],
  templateUrl: './task-detail.html',
  styleUrl: './task-detail.scss',
})
export class TaskDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly taskService = inject(TaskService);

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
      error: (error) => {
        console.error('Error loading task:', error);

        this.errorMessage.set('Impossible de récupérer cette tâche.');

        this.isLoading.set(false);
      },
    });
  }

  /**
   * Saves the task modifications.
   */
  saveTask(): void {
    const currentTask = this.task();

    if (!currentTask || !this.title.trim()) {
      return;
    }

    const request: UpdateTaskRequest = {
      title: this.title.trim(),
      description: this.description.trim() || null,
      statusCode: this.statusCode,
      priorityCode: this.priorityCode,
      dueDate: this.dueDate || null,
    };

    this.isSaving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.taskService.updateTask(currentTask.id, request).subscribe({
      next: (updatedTask) => {
        this.task.set(updatedTask);

        // Synchronize form fields with the updated task.
        this.title = updatedTask.title;
        this.description = updatedTask.description ?? '';
        this.statusCode = updatedTask.statusCode;
        this.priorityCode = updatedTask.priorityCode;
        this.dueDate = updatedTask.dueDate ?? '';

        this.isSaving.set(false);

        // Display temporary success feedback.
        this.successMessage.set('Task updated successfully!');

        timer(4000).subscribe(() => {
          this.successMessage.set(null);
        });
      },

      error: (error) => {
        console.error('Error updating task:', error);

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
    this.taskService.getStatuses().subscribe({
      next: (statuses) => this.statuses.set(statuses),
      error: (error) => {
        console.error('Error loading statuses:', error);
        this.errorMessage.set('Impossible de récupérer les statuts.');
      },
    });

    this.taskService.getPriorities().subscribe({
      next: (priorities) => this.priorities.set(priorities),
      error: (error) => {
        console.error('Error loading priorities:', error);
        this.errorMessage.set('Impossible de récupérer les priorités.');
      },
    });
  }

  deleteTask(): void {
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

    this.taskService.deleteTask(currentTask.id).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },

      error: (error) => {
        console.error('Error deleting task:', error);

        this.errorMessage.set('Impossible de supprimer cette tâche.');
        this.isDeleting.set(false);
      },
    });
  }
}
