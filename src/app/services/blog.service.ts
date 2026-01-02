import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, throwError, finalize } from 'rxjs';
import { environment } from '../../environments/environment';

export interface BlogPost {
  id: number;
  title: string;
  content: string;
  contentImage: string;
  userId: number;
  authorName:string;
  createdAt: string;
  updatedAt: string;
  isPublished: boolean;
}

export interface Comment {
  id: number;
  blogPostId: number;
  userId: number;
  displayName: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCommentDto {
  blogPostId: number;
  content: string;
}

@Injectable({
  providedIn: 'root'
})
export class BlogService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/BlogPosts`;
  private readonly commentsApiUrl = `${environment.apiUrl}/api/Comments`;

  blogPosts = signal<BlogPost[]>([]);
  isLoading = signal<boolean>(false);
  error = signal<string | null>(null);

  getBlogPosts(): Observable<BlogPost[]> {
    this.isLoading.set(true);
    this.error.set(null);

    return this.http.get<BlogPost[]>(this.apiUrl).pipe(
      tap(posts => {
        this.blogPosts.set(posts);
      }),
      catchError(err => {
        this.error.set(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
        return throwError(() => err);
      }),
      finalize(() => {
        this.isLoading.set(false);
      })
    );
  }

  getBlogPostById(id: number): Observable<BlogPost> {
    return this.http.get<BlogPost>(`${this.apiUrl}/${id}`).pipe(
      catchError(err => {
        return throwError(() => err);
      })
    );
  }

  getCommentsByBlogPostId(blogPostId: number): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${this.commentsApiUrl}/blogpost/${blogPostId}`).pipe(
      catchError(err => {
        return throwError(() => err);
      })
    );
  }

  createComment(dto: CreateCommentDto): Observable<Comment> {
    return this.http.post<Comment>(this.commentsApiUrl, dto).pipe(
      catchError(err => {
        return throwError(() => err);
      })
    );
  }
}
