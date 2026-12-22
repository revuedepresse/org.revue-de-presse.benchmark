/** Threads Graph API endpoints. Authorization is on threads.com; everything else on the graph host. */
export const AUTHORIZE_URL = 'https://threads.com/oauth/authorize';
export const GRAPH = 'https://graph.threads.net';

export const TOKEN_URL = `${GRAPH}/oauth/access_token`;
export const EXCHANGE_URL = `${GRAPH}/access_token`;
export const REFRESH_URL = `${GRAPH}/refresh_access_token`;

export const containerUrl = (userId: string): string => `${GRAPH}/v1.0/${userId}/threads`;
export const publishUrl = (userId: string): string => `${GRAPH}/v1.0/${userId}/threads_publish`;
export const containerStatusUrl = (containerId: string): string => `${GRAPH}/v1.0/${containerId}`;
export const meUrl = (): string => `${GRAPH}/v1.0/me`;
export const postUrl = (postId: string): string => `${GRAPH}/v1.0/${postId}`;
