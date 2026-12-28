import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { parsePositiveId } from '@/lib/api-input';
import { prisma } from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const id = parsePositiveId(rawId);
  if (id === null) {
    return NextResponse.json({ error: 'Invalid list ID.' }, { status: 400 });
  }

  try {
    const deleted = await prisma.$transaction(async (transaction) => {
      const list = await transaction.list.findFirst({
        where: { id, owner_id: userId },
        select: { id: true },
      });
      if (!list) return false;

      await transaction.item.deleteMany({ where: { list_id: id } });
      await transaction.list.delete({ where: { id } });
      return true;
    });

    if (!deleted) {
      return NextResponse.json({ error: 'List not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete task list', error);
    return NextResponse.json(
      { error: 'Unable to delete your list.' },
      { status: 500 },
    );
  }
}
