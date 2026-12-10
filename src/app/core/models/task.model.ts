export interface Task {
  id: string;
  title: string;
  description: string | null;
  statusCode: string;
  statusLabel: string;
  priorityCode: string;
  priorityLabel: string;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskPage {
  content: Task[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface TaskStatistics {
  today: number;
  scheduled: number;
  all: number;
  overdue: number;
}

export interface CreateTaskRequest {
  title: string;
  description: string | null;
  statusCode: string;
  priorityCode: string;
  dueDate: string | null;
}
