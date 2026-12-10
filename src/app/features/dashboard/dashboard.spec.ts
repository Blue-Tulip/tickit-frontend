import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { Dashboard } from './dashboard';
import { TaskService } from '../../core/services/task.service';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  const taskServiceMock = {
    getStatistics: () =>
      of({
        today: 2,
        scheduled: 12,
        all: 17,
        overdue: 3,
      }),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        {
          provide: TaskService,
          useValue: taskServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;

    fixture.detectChanges();

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load Dashboard statistics', () => {
    expect(component.statistics).toEqual({
      today: 2,
      scheduled: 12,
      all: 17,
      overdue: 3,
    });
  });

  it('should display the statistics in the template', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('Today');
    expect(compiled.textContent).toContain('Scheduled');
    expect(compiled.textContent).toContain('All');
    expect(compiled.textContent).toContain('Overdue');
  });
});
