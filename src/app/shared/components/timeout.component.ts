import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SessionStore } from '../../core/stores/session.store';

@Component({
  selector: 'app-timeout',
  standalone: true,
  template: '',
})
export class TimeoutComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly session = inject(SessionStore);
  private timer?: ReturnType<typeof setTimeout>;
  private readonly INACTIVITY_MS = 30 * 60 * 1000;

  ngOnInit(): void {
    this.resetTimer();
    ['click', 'mousemove', 'keydown', 'scroll'].forEach((ev) =>
      document.addEventListener(ev, this.onActivity)
    );
  }

  ngOnDestroy(): void {
    if (this.timer) clearTimeout(this.timer);
    ['click', 'mousemove', 'keydown', 'scroll'].forEach((ev) =>
      document.removeEventListener(ev, this.onActivity)
    );
  }

  private onActivity = (): void => this.resetTimer();

  private resetTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.session.clear();
      void this.router.navigate(['/Principal']);
    }, this.INACTIVITY_MS);
  }
}
