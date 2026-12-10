import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, map, of, shareReplay, switchMap } from 'rxjs';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Task, TaskPage, TaskStatistics } from '../models/task.model';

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
   * Retrieves all tasks belonging to the authenticated user.
   *
   * Pagination is handled automatically.
   * Results are shared to avoid redundant HTTP requests.
   */
  getTasks(): Observable<Task[]> {
    if (!this.tasks$) {
      this.tasks$ = this.fetchAllTasks().pipe(
        map((tasks) => {
          console.log('[TaskService] Tâches reçues:', tasks);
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
   *
   * Avoids UTC conversion issues when comparing LocalDate values.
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
   * Useful after creating, updating or deleting a task.
   */
  refreshTasks(): Observable<Task[]> {
    this.tasks$ = undefined;

    return this.getTasks();
  }
}
