/** DOM setup must run before `@testing-library/react` loads (Bun sibling-import order). */
import './bun-preload.js';

export * from '@testing-library/react';
