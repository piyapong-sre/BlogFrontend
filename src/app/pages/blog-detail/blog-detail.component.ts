import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, finalize } from 'rxjs';
import { BlogService, BlogPost, Comment } from '../../services/blog.service';
import { SignalRService } from '../../services/signalr.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-blog-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './blog-detail.component.html',
  styleUrls: ['./blog-detail.component.css']
})
export class BlogDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private blogService = inject(BlogService);
  private signalRService = inject(SignalRService);
  protected authService = inject(AuthService);

  post = signal<BlogPost | null>(null);
  comments = signal<Comment[]>([]);
  isLoading = signal<boolean>(false);
  error = signal<string | null>(null);
  isSubmitting = signal<boolean>(false);
  
  newComment = '';
  private blogPostId = 0;
  private commentSubscription?: Subscription;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.blogPostId = +id;
      this.loadPost(this.blogPostId);
      this.loadComments(this.blogPostId);
      this.setupSignalR();
    }
  }

  ngOnDestroy(): void {
    if (this.blogPostId) {
      this.signalRService.leaveBlogPostGroup(this.blogPostId);
    }
    this.commentSubscription?.unsubscribe();
  }

  private setupSignalR(): void {
    this.signalRService.startConnection();
    this.signalRService.joinBlogPostGroup(this.blogPostId);
    
    this.commentSubscription = this.signalRService.commentReceived$.subscribe(comment => {
      if (comment.blogPostId === this.blogPostId) {
        const exists = this.comments().some(c => c.id === comment.id);
        if (!exists) {
          this.comments.update(current => [...current, comment]);
        }
      }
    });
  }

  private loadPost(id: number): void {
    this.isLoading.set(true);
    this.blogService.getBlogPostById(id).subscribe({
      next: (post) => {
        this.post.set(post);
        this.isLoading.set(false);
      },
      error: () => {
        this.error.set('ไม่สามารถโหลดข้อมูลได้');
        this.isLoading.set(false);
      }
    });
  }

  private loadComments(blogPostId: number): void {
    this.blogService.getCommentsByBlogPostId(blogPostId).subscribe({
      next: (comments) => {
        this.comments.set(comments);
      },
      error: (err) => {
        console.error('Failed to load comments', err);
      }
    });
  }

  submitComment(): void {
    if (!this.newComment.trim() || this.isSubmitting() || this.newComment.length > 200) return;
    
    const commentContent = this.newComment.trim();
    this.newComment = '';
    this.isSubmitting.set(true);
    
    this.blogService.createComment({
      blogPostId: this.blogPostId,
      content: commentContent
    }).pipe(
      finalize(() => this.isSubmitting.set(false))
    ).subscribe({
      error: (err) => {
        console.error('Failed to submit comment', err);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/blog-posts']);
  }

  getInitial(name: string): string {
    return name ? name.charAt(0).toUpperCase() : 'U';
  }

  getCurrentUserInitial(): string {
    const user = this.authService.currentUser();
    return user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U';
  }

  getCurrentUserName(): string {
    return this.authService.currentUser()?.displayName || 'User';
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
