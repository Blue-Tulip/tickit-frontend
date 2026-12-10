import { Component, Input } from '@angular/core';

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
}
