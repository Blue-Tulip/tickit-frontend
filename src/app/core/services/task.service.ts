import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  Observable,
  forkJoin,
  map,
  of,
  shareReplay,
  switchMap,
  catchError,
  throwError,
} from 'rxjs';

import { environment } from '../../../environments/environment';
import { Task, TaskPage, TaskStatistics, CreateTaskRequest } from '../models/task.model';

export interface UpdateTaskRequest {
  title: string;
  description: string | null;
  statusCode: string;
  priorityCode: string;
  dueDate: string | null;
}
export interface TaskOption {
  code: string;
  label: string;
}

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = environment.apiUrl;

  private readonly pageSize = 100;

  private readonly completedStatus = 'DONE';

  private tasks$?: Observable<Task[]>;

  /**
   * Clears cached tasks when the authenticated user changes.
   */
  clearTasksCache(): void {
    this.tasks$ = undefined;
  }

  /**
   * Retrieves all tasks belonging to the authenticated user.
   *
   * Pagination is handled automatically.
   * Results are shared to avoid redundant HTTP requests.
   */
  getTasks(): Observable<Task[]> {
    if (!this.tasks$) {
      this.tasks$ = this.fetchAllTasks().pipe(
        map((tasks) => {
          return tasks;
        }),
        catchError((error) => {
          console.error('[TaskService] Erreur:', error);
          this.tasks$ = undefined;
          return throwError(() => error);
        }),
        shareReplay(1),
      );
    }

    return this.tasks$;
  }

  /**
   * Retrieves every page of tasks.
   */
  private fetchAllTasks(): Observable<Task[]> {
    return this.getTaskPage(0).pipe(
      switchMap((firstPage) => {
        const totalPages = firstPage.totalPages;

        if (totalPages <= 1) {
          return of(firstPage.content);
        }

        const remainingRequests = Array.from({ length: totalPages - 1 }, (_, index) =>
          this.getTaskPage(index + 1),
        );

        return forkJoin(remainingRequests).pipe(
          map((remainingPages) => [
            ...firstPage.content,
            ...remainingPages.flatMap((page) => page.content),
          ]),
        );
      }),
    );
  }

  /**
   * Retrieves a single page of tasks.
   */
  private getTaskPage(page: number): Observable<TaskPage> {
    const params = new HttpParams().set('page', page).set('size', this.pageSize);

    return this.http.get<TaskPage>(`${this.apiUrl}/api/tasks`, {
      params,
      withCredentials: true,
    });
  }

  /**
   * Calculates Dashboard statistics from all retrieved tasks.
   */
  getStatistics(): Observable<TaskStatistics> {
    return this.getTasks().pipe(map((tasks) => this.calculateStatistics(tasks)));
  }

  /**
   * Calculates the four Dashboard indicators.
   */
  private calculateStatistics(tasks: Task[]): TaskStatistics {
    const today = this.getLocalDateString();

    let todayCount = 0;
    let scheduledCount = 0;
    let overdueCount = 0;

    for (const task of tasks) {
      if (!task.dueDate) {
        continue;
      }

      if (task.dueDate === today) {
        todayCount++;
      } else if (task.dueDate > today) {
        scheduledCount++;
      } else if (task.dueDate < today && task.statusCode !== this.completedStatus) {
        overdueCount++;
      }
    }

    return {
      today: todayCount,
      scheduled: scheduledCount,
      all: tasks.length,
      overdue: overdueCount,
    };
  }

  /**
   * Returns today's date in local time as YYYY-MM-DD.
   */
  private getLocalDateString(): string {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  /**
   * Clears the cached tasks and retrieves them again.
   */
  refreshTasks(): Observable<Task[]> {
    this.tasks$ = undefined;

    return this.getTasks();
  }

  /**
   * Retrieves a task by its ID.
   */
  getTaskById(id: string): Observable<Task> {
    return this.getTasks().pipe(
      map((tasks) => {
        const task = tasks.find((item) => item.id === id);

        if (!task) {
          throw new Error('Task not found');
        }

        return task;
      }),
    );
  }

  /**
   * Creates a new task.
   */
  createTask(request: CreateTaskRequest): Observable<Task> {
    return this.http
      .post<Task>(`${this.apiUrl}/api/tasks`, request, {
        withCredentials: true,
      })
      .pipe(
        switchMap((createdTask) =>
          this.refreshTasks().pipe(
            map(() => createdTask),
            catchError((error) => {
              console.warn(
                '[TaskService] Task created successfully, but cache refresh failed:',
                error,
              );

              return of(createdTask);
            }),
          ),
        ),
      );
  }

  /**
   * Updates a task.
   */
  updateTask(id: string, request: UpdateTaskRequest): Observable<Task> {
    return this.http
      .put<Task>(`${this.apiUrl}/api/tasks/${id}`, request, {
        withCredentials: true,
      })
      .pipe(
        switchMap((updatedTask) =>
          this.refreshTasks().pipe(
            map(() => updatedTask),
            catchError((error) => {
              console.warn(
                '[TaskService] Task updated successfully, but cache refresh failed:',
                error,
              );

              return of(updatedTask);
            }),
          ),
        ),
      );
  }
  /**
   * Retrieves available task statuses.
   */
  getStatuses(): Observable<TaskOption[]> {
    return this.http.get<TaskOption[]>(`${this.apiUrl}/api/statuses`, {
      withCredentials: true,
    });
  }

  /**
   * Retrieves available task priorities.
   */
  getPriorities(): Observable<TaskOption[]> {
    return this.http.get<TaskOption[]>(`${this.apiUrl}/api/priorities`, {
      withCredentials: true,
    });
  }

  /**
   * Deletes a task.
   */
  deleteTask(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.apiUrl}/api/tasks/${id}`, {
        withCredentials: true,
      })
      .pipe(
        switchMap(() =>
          this.refreshTasks().pipe(
            map(() => undefined),
            catchError((error) => {
              console.warn(
                '[TaskService] Task deleted successfully, but cache refresh failed:',
                error,
              );

              return of(undefined);
            }),
          ),
        ),
      );
  }
}
