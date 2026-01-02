import { Injectable, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Subject } from 'rxjs';
import { Comment } from './blog.service';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SignalRService {
  private hubConnection!: signalR.HubConnection;
  private authService = inject(AuthService);
  private readonly hubUrl = `${environment.apiUrl}/hubs/comments`;
  
  commentReceived$ = new Subject<Comment>();

  startConnection(): void {
    const token = this.authService.getToken();
    
    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(this.hubUrl, {
        accessTokenFactory: () => token || ''
      })
      .withAutomaticReconnect()
      .build();

    this.hubConnection
      .start()
      .then(() => console.log('SignalR Connected'))
      .catch(err => console.error('SignalR Connection Error:', err));

    this.hubConnection.on('ReceiveComment', (comment: Comment) => {
      this.commentReceived$.next(comment);
    });
  }

  joinBlogPostGroup(blogPostId: number): void {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      this.hubConnection.invoke('JoinBlogPostGroup', blogPostId)
        .catch(err => console.error('Error joining group:', err));
    }
  }

  leaveBlogPostGroup(blogPostId: number): void {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      this.hubConnection.invoke('LeaveBlogPostGroup', blogPostId)
        .catch(err => console.error('Error leaving group:', err));
    }
  }

  stopConnection(): void {
    if (this.hubConnection) {
      this.hubConnection.stop();
    }
  }
}
