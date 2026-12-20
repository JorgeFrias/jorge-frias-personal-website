import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    order: z.number().int(),
    name: z.string(),
    theme: z.enum(['pmf', 'ppm', 'reliby', 'trm']),
    status: z.enum(['Active', 'Closed']),
    tagline: z.string(),
    description: z.array(z.string()).min(1),
    tags: z.array(z.string()).min(1),
    shot: z.object({ src: image(), alt: z.string(), web: z.boolean().default(false) }),
    icon: image().optional(),
    wordmark: image().optional(),
    links: z.array(z.object({
      label: z.string(), href: z.string(), primary: z.boolean().default(false),
    })).min(1),
  }),
});
export const collections = { projects };
