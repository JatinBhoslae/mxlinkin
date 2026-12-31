/**
 * Test Utilities & Helpers
 * Common functions and fixtures used across all tests
 */

import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { SessionProvider } from 'next-auth/react';

// ============================================================================
// Mock Data Generators
// ============================================================================

export const createMockUser = (overrides = {}) => ({
  id: 'user-' + Math.random().toString(36).substr(2, 9),
  email: 'test@example.com',
  name: 'Test User',
  image: null,
  createdAt: new Date().toISOString(),
  ...overrides,
});

export const createMockSession = (overrides = {}) => ({
  user: createMockUser(),
  expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  ...overrides,
});

export const createMockPost = (overrides = {}) => ({
  id: 'post-' + Math.random().toString(36).substr(2, 9),
  content: 'This is a test post',
  authorId: 'user-1',
  author: createMockUser({ id: 'user-1' }),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  image: null,
  reactions: [],
  comments: [],
  shares: 0,
  ...overrides,
});

export const createMockComment = (overrides = {}) => ({
  id: 'comment-' + Math.random().toString(36).substr(2, 9),
  content: 'Test comment',
  authorId: 'user-1',
  author: createMockUser({ id: 'user-1' }),
  postId: 'post-1',
  createdAt: new Date().toISOString(),
  reactions: [],
  ...overrides,
});

export const createMockNotification = (overrides = {}) => ({
  id: 'notif-' + Math.random().toString(36).substr(2, 9),
  type: 'LIKE' as const,
  title: 'Someone liked your post',
  message: 'User liked your post',
  read: false,
  createdAt: new Date().toISOString(),
  actor: createMockUser(),
  relatedResourceId: 'post-1',
  relatedResourceType: 'POST' as const,
  ...overrides,
});

export const createMockMessage = (overrides = {}) => ({
  id: 'msg-' + Math.random().toString(36).substr(2, 9),
  content: 'Test message',
  senderId: 'user-1',
  sender: createMockUser({ id: 'user-1' }),
  conversationId: 'conv-1',
  createdAt: new Date().toISOString(),
  isEdited: false,
  ...overrides,
});

export const createMockConnection = (overrides = {}) => ({
  id: 'conn-' + Math.random().toString(36).substr(2, 9),
  userId: 'user-1',
  connectedUserId: 'user-2',
  status: 'ACCEPTED' as const,
  createdAt: new Date().toISOString(),
  ...overrides,
});

// ============================================================================
// Mock API Responses
// ============================================================================

export const mockApiResponses = {
  success: (data: any) => ({
    ok: true,
    status: 200,
    json: async () => data,
  }),

  error: (status: number, message: string) => ({
    ok: false,
    status,
    json: async () => ({ error: message }),
  }),

  paginated: (items: any[], page: number, pageSize: number) => ({
    ok: true,
    status: 200,
    json: async () => ({
      items: items.slice(page * pageSize, (page + 1) * pageSize),
      total: items.length,
      page,
      pageSize,
      totalPages: Math.ceil(items.length / pageSize),
    }),
  }),
};

// ============================================================================
// Custom Render with Providers
// ============================================================================

interface ExtendedRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  session?: any;
}

export function renderWithProviders(
  ui: ReactElement,
  { session = createMockSession(), ...renderOptions }: ExtendedRenderOptions = {}
) {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(SessionProvider, { session, children });
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}

// ============================================================================
// Async Utilities
// ============================================================================

export const waitFor = async (condition: () => boolean, timeout = 5000) => {
  const startTime = Date.now();
  while (!condition()) {
    if (Date.now() - startTime > timeout) {
      throw new Error('Timeout waiting for condition');
    }
    await new Promise(r => setTimeout(r, 50));
  }
};

export const delay = (ms: number) =>
  new Promise(resolve => setTimeout(resolve, ms));

export const mockFetch = (responses: Map<string, any>) => {
  return jest.fn((url: string) => {
    const response = responses.get(url);
    if (!response) {
      return Promise.resolve({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Not found' }),
      });
    }
    return Promise.resolve(response);
  });
};

// ============================================================================
// Performance Testing Utilities
// ============================================================================

export const measurePerformance = async (fn: () => Promise<void>) => {
  const startTime = performance.now();
  await fn();
  const endTime = performance.now();
  return endTime - startTime;
};

export const measureMemory = (fn: () => void) => {
  const before = process.memoryUsage().heapUsed;
  fn();
  const after = process.memoryUsage().heapUsed;
  return after - before;
};

// ============================================================================
// WebSocket Mock
// ============================================================================

export class MockWebSocket {
  readyState = 0;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;

  private listeners: { [key: string]: Function[] } = {};

  constructor(
    public url: string,
    public protocols?: string | string[]
  ) {
    setTimeout(() => {
      this.readyState = 1; // OPEN
      this.onopen?.();
    }, 0);
  }

  send(data: string | ArrayBufferLike) {
    // Simulate echo
    this.simulateMessage(data);
  }

  close() {
    this.readyState = 3; // CLOSED
    this.onclose?.();
  }

  simulateMessage(data: any) {
    this.onmessage?.(new MessageEvent('message', { data }));
  }

  simulateError(error: any = new Error('WebSocket error')) {
    this.onerror?.(new Event('error'));
  }

  addEventListener(type: string, listener: Function) {
    if (!this.listeners[type]) {
      this.listeners[type] = [];
    }
    this.listeners[type].push(listener);
  }

  removeEventListener(type: string, listener: Function) {
    const listeners = this.listeners[type];
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }
}

// ============================================================================
// Database Mock
// ============================================================================

export class MockDatabase {
  private data: { [table: string]: any[] } = {};

  constructor() {}

  create(table: string, data: any) {
    if (!this.data[table]) {
      this.data[table] = [];
    }
    const record = { id: Math.random().toString(36).substr(2, 9), ...data };
    this.data[table].push(record);
    return record;
  }

  findById(table: string, id: string) {
    return this.data[table]?.find(r => r.id === id);
  }

  findAll(table: string) {
    return this.data[table] || [];
  }

  update(table: string, id: string, data: any) {
    const record = this.findById(table, id);
    if (record) {
      Object.assign(record, data);
    }
    return record;
  }

  delete(table: string, id: string) {
    if (!this.data[table]) return false;
    const index = this.data[table].findIndex(r => r.id === id);
    if (index > -1) {
      this.data[table].splice(index, 1);
      return true;
    }
    return false;
  }

  clear() {
    this.data = {};
  }
}

// ============================================================================
// Snapshot Testing Utilities
// ============================================================================

export const sanitizeSnapshot = (obj: any): any => {
  if (typeof obj !== 'object' || obj === null) return obj;

  if (Array.isArray(obj)) {
    return obj.map(sanitizeSnapshot);
  }

  const sanitized: any = {};
  for (const [key, value] of Object.entries(obj)) {
    // Skip volatile fields
    if (['id', 'createdAt', 'updatedAt', 'timestamp'].includes(key)) {
      sanitized[key] = 'MOCK_' + key.toUpperCase();
    } else {
      sanitized[key] = sanitizeSnapshot(value);
    }
  }

  return sanitized;
};

// ============================================================================
// Accessibility Testing Utilities
// ============================================================================

export const getAccessibilityViolations = async (container: HTMLElement) => {
  // Placeholder for actual accessibility testing library integration
  const violations: string[] = [];
  return violations;
};

// ============================================================================
// Test Data Constants
// ============================================================================

export const TEST_TIMEOUTS = {
  SHORT: 100,
  MEDIUM: 500,
  LONG: 2000,
  API: 5000,
};

export const TEST_CONSTANTS = {
  MIN_PASSWORD_LENGTH: 8,
  MAX_POST_LENGTH: 5000,
  MAX_COMMENT_LENGTH: 1000,
  MAX_MESSAGE_LENGTH: 10000,
  MAX_FILE_SIZE: 5 * 1024 * 1024,
  MAX_IMAGE_SIZE: 10 * 1024 * 1024,
};

// ============================================================================
// Cleanup & Setup
// ============================================================================

beforeAll(() => {
  // Mock window.fetch if not available
  if (!global.fetch) {
    global.fetch = jest.fn();
  }
});

afterEach(() => {
  jest.clearAllMocks();
  jest.useRealTimers();
});

export const setupTestEnvironment = () => {
  // Mock local storage
  const localStorageMock = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
  };
  Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
  });

  // Mock session storage
  const sessionStorageMock = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
  };
  Object.defineProperty(window, 'sessionStorage', {
    value: sessionStorageMock,
  });

  return { localStorageMock, sessionStorageMock };
};

export const teardownTestEnvironment = () => {
  jest.clearAllMocks();
};
