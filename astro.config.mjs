import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jorgefrias.eu',
  build: { format: 'preserve' }, // keeps dir/index.html AND releases.html, 404.html
});
