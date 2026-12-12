import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [FormsModule],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected email = '';
  protected password = '';
  protected readonly signInMessage = signal('');

  protected onSubmit(): void {
    this.signInMessage.set('Sign-in is not connected yet. Please check back soon.');
  }
}
