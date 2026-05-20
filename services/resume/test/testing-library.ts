/** DOM setup must run before `@testing-library/react` loads (Bun sibling-import order). */
import './bun-preload';

export * from '@testing-library/react';
