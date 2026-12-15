import { defineConfig } from 'vitest/config';

// Los tests del Worker corren en Node (no en jsdom como los del portfolio).
export default defineConfig({
    test: {
        environment: 'node',
        include: ['test/**/*.test.js'],
    },
});
