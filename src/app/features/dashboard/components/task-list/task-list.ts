import { Component, Input, inject } from '@angular/core';
import { Router } from '@angular/router';

import { Task } from '../../../../core/models/task.model';

@Component({
  selector: 'app-task-list',
  imports: [],
  templateUrl: './task-list.html',
  styleUrl: './task-list.scss',
})
export class TaskList {
  @Input({ required: true }) tasks: Task[] = [];

  @Input({ required: true }) title = '';

  private readonly router = inject(Router);

  /**
   * Navigates to the selected task details.
   */
  openTask(task: Task): void {
    this.router.navigate(['/dashboard/tasks', task.id]);
  }
}
