import { z } from 'zod';

export const addGameSchema = z.object({
  title: z.string().trim().min(1, 'Le nom du jeu est requis'),
  launchKind: z.enum(['rom', 'exe']),
  filePath: z.string().trim().min(1, 'Sélectionnez un fichier'),
  systemId: z.string().min(1),
  categoryId: z.string().optional(),
  tags: z.string().optional(),
  imagePath: z.string().optional(),
  emulatorId: z.string().optional(),
  args: z.string().optional(),
});

export type AddGameValues = z.infer<typeof addGameSchema>;
