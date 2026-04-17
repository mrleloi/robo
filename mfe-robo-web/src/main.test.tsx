import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock ReactDOM.createRoot
const mockRender = vi.fn();
vi.mock('react-dom/client', () => ({
  default: {
    createRoot: vi.fn(() => ({ render: mockRender })),
  },
}));

// Mock App component
vi.mock('./App', () => ({ default: () => <div>App</div> }));

// Mock CSS import
vi.mock('@/styles/globals.css', () => ({}));

describe('main.tsx', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Create a root element for the app
    const root = document.createElement('div');
    root.id = 'root';
    document.body.appendChild(root);
  });

  it('should render the app into the root element', async () => {
    const ReactDOM = await import('react-dom/client');

    // Import main module to trigger the render
    await import('./main');

    expect(ReactDOM.default.createRoot).toHaveBeenCalledWith(document.getElementById('root'));
    expect(mockRender).toHaveBeenCalled();
  });
});
