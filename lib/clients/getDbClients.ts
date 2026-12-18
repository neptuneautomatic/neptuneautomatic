import prisma from '@/lib/prisma';
import { CLIENTS_LIST, ClientCategory, ClientItem } from '@/data/clientsData';

/**
 * Fetches ordered clientele records from Prisma, falling back cleanly
 * to static CLIENTS_LIST if the database is empty or unavailable.
 */
export async function getDbClients(): Promise<ClientItem[]> {
  try {
    const rows = await prisma.client.findMany({
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
    });

    if (!rows || rows.length === 0) {
      return CLIENTS_LIST;
    }

    return rows.map((r) => ({
      id: r.clientId || r.id,
      name: r.name,
      src: r.logoSrc,
      category: r.category as ClientCategory,
      sectorLabel: r.sectorLabel,
      featured: r.featured,
      highlight: r.highlight || undefined,
    }));
  } catch (err) {
    console.error('Error loading clients from DB:', err);
    return CLIENTS_LIST;
  }
}
