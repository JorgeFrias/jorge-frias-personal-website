import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    order: z.number().int(),
    name: z.string(),
    status: z.enum(['Active', 'Closed']),
    tagline: z.string(),
    description: z.array(z.string()).min(1),
    tags: z.array(z.string()).min(1),
    brand: z.string(),
    shot: z.object({ src: image(), alt: z.string(), web: z.boolean().default(false) }),
    icon: image().optional(),
    wordmark: image().optional(),
    links: z.array(z.object({
      label: z.string(), href: z.string(), primary: z.boolean().default(false),
    })).min(1),
  }),
});

const repos = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/repos' }),
  schema: ({ image }) => z.object({
    order: z.number().int(),
    name: z.string(),
    description: z.string(),
    tag: z.string(),
    href: z.url(),
    // one picture fills the card's media side, several stand in a row, none shows the brand gradient
    images: z.array(image()).default([]),
  }),
});
export const collections = { projects, repos };
