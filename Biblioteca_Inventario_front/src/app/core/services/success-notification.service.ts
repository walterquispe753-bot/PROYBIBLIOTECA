import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SuccessNotificationService {
  readonly message = signal('');
  private timeout: ReturnType<typeof setTimeout> | null = null;

  show(message = 'modifcacion exitosa'): void {
    if (this.timeout) clearTimeout(this.timeout);
    this.message.set(message);
    this.timeout = setTimeout(() => {
      this.message.set('');
      this.timeout = null;
    }, 1000);
  }
}
