import { Component, EventEmitter, Input, Output } from '@angular/core';

import { TaskStatistics } from '../../../../core/models/task.model';

export type DashboardFilter = 'TODAY' | 'SCHEDULED' | 'ALL' | 'OVERDUE';

@Component({
  selector: 'app-dashboard-statistics',
  imports: [],
  templateUrl: './dashboard-statistics.html',
  styleUrl: './dashboard-statistics.scss',
})
export class DashboardStatistics {
  @Input({ required: true }) statistics!: TaskStatistics;

  @Input({ required: true }) selectedFilter!: DashboardFilter;

  @Output() filterSelected = new EventEmitter<DashboardFilter>();

  selectFilter(filter: DashboardFilter): void {
    this.filterSelected.emit(filter);
  }
}
