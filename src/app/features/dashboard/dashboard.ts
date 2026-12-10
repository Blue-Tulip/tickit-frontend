import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';

import { TaskService } from '../../core/services/task.service';
import { Task, TaskStatistics } from '../../core/models/task.model';

import {
  DashboardStatistics,
  DashboardFilter,
} from './components/dashboard-statistics/dashboard-statistics';

import { TaskList } from './components/task-list/task-list';

import { TaskCreation } from './components/task-creation/task-creation';

@Component({
  selector: 'app-dashboard',
  imports: [DashboardStatistics, TaskList, TaskCreation],
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly taskService = inject(TaskService);

  // Dashboard data
  tasks = signal<Task[]>([]);

  statistics = signal<TaskStatistics | null>(null);

  // Loading and error states
  isLoading = signal(true);

  errorMessage = signal<string | null>(null);

  // Selected filter
  selectedFilter = signal<DashboardFilter>('TODAY');
  showTaskCreation = signal(false);

  // Filtered tasks
  filteredTasks = computed(() => {
    const tasks = this.tasks();
    const filter = this.selectedFilter();
    const today = this.getLocalDateString();

    switch (filter) {
      case 'TODAY':
        return tasks.filter((task) => task.dueDate === today);

      case 'SCHEDULED':
        return tasks.filter((task) => task.dueDate !== null && task.dueDate > today);

      case 'OVERDUE':
        return tasks.filter(
          (task) => task.dueDate !== null && task.dueDate < today && task.statusCode !== 'DONE',
        );

      case 'ALL':
      default:
        return tasks;
    }
  });

  // Dynamic list title
  taskListTitle = computed(() => {
    const titles: Record<DashboardFilter, string> = {
      TODAY: "Today's tasks",
      SCHEDULED: 'Scheduled tasks',
      ALL: 'All tasks',
      OVERDUE: 'Overdue tasks',
    };

    return titles[this.selectedFilter()];
  });

  ngOnInit(): void {
    this.loadDashboard();
  }

  /**
   * Loads tasks and statistics.
   */
  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      tasks: this.taskService.getTasks(),
      statistics: this.taskService.getStatistics(),
    }).subscribe({
      next: ({ tasks, statistics }) => {
        this.tasks.set(tasks);
        this.statistics.set(statistics);
        this.isLoading.set(false);
      },

      error: (error) => {
        console.error('Error loading Dashboard:', error);

        this.errorMessage.set(
          'Impossible de récupérer les données du dashboard. Veuillez réessayer.',
        );

        this.isLoading.set(false);
      },
    });
  }

  /**
   * Updates the selected filter.
   */
  onFilterSelected(filter: DashboardFilter): void {
    this.selectedFilter.set(filter);
  }

  /**
   * Returns today's local date as YYYY-MM-DD.
   */
  private getLocalDateString(): string {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  /**
   * Opens the task creation modal.
   */
  openTaskCreation(): void {
    this.showTaskCreation.set(true);
  }

  /**
   * Closes the task creation modal.
   */
  closeTaskCreation(): void {
    this.showTaskCreation.set(false);
  }

  /**
   * Updates Dashboard data after a successful task creation.
   */
  onTaskCreated(): void {
    this.showTaskCreation.set(false);

    forkJoin({
      tasks: this.taskService.getTasks(),
      statistics: this.taskService.getStatistics(),
    }).subscribe({
      next: ({ tasks, statistics }) => {
        this.tasks.set(tasks);
        this.statistics.set(statistics);
      },
      error: (error) => {
        console.error('Error refreshing Dashboard:', error);
        this.errorMessage.set('La tâche a été créée, mais le Dashboard n’a pas pu être actualisé.');
      },
    });
  }
}
