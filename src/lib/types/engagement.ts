export type AuthProvider = 'github' | 'google';

export interface AuthUser {
	id: string;
	provider: AuthProvider;
	name: string;
	handle: string;
	avatarUrl: string;
	isOwner: boolean;
}

export interface AuthProviders {
	github: boolean;
	google: boolean;
}

export interface SessionResponse {
	user: AuthUser | null;
	providers: AuthProviders;
	storageBackend: 'firestore' | 'memory';
}

export interface PostStats {
	likes: number;
	views: number;
	commentsCount: number;
}

export interface PostComment {
	id: string;
	postId: string;
	parentId: string | null;
	authorId: string;
	authorName: string;
	authorHandle: string;
	authorAvatar: string;
	authorProvider: AuthProvider;
	isOwner: boolean;
	body: string;
	createdAt: string;
}

export interface PostEngagement {
	postId: string;
	likes: number;
	views: number;
	commentsCount: number;
	liked: boolean;
	comments: PostComment[];
}
