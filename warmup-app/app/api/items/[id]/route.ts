import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { parsePositiveId, readJsonObject } from '@/lib/api-input';
import { prisma } from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function findOwnedItem(id: number, userId: string) {
  return prisma.item.findFirst({
    where: {
      id,
      list: {
        is: { owner_id: userId },
      },
    },
    select: { id: true },
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const id = parsePositiveId(rawId);
  if (id === null) {
    return NextResponse.json({ error: 'Invalid task ID.' }, { status: 400 });
  }

  const body = await readJsonObject(request);
  if (!body) {
    return NextResponse.json({ error: 'A valid task update is required.' }, { status: 400 });
  }

  const data: { isDone?: boolean; text?: string } = {};
  if ('isDone' in body) {
    if (typeof body.isDone !== 'boolean') {
      return NextResponse.json(
        { error: 'isDone must be a boolean.' },
        { status: 400 },
      );
    }
    data.isDone = body.isDone;
  }
  if ('text' in body) {
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text || text.length > 240) {
      return NextResponse.json(
        { error: 'Task text must be between 1 and 240 characters.' },
        { status: 400 },
      );
    }
    data.text = text;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: 'A task field must be provided.' },
      { status: 400 },
    );
  }

  try {
    const item = await findOwnedItem(id, userId);
    if (!item) {
      return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
    }

    const updated = await prisma.item.update({
      where: { id: item.id },
      data,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Failed to update task', error);
    return NextResponse.json(
      { error: 'Unable to update your task.' },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const id = parsePositiveId(rawId);
  if (id === null) {
    return NextResponse.json({ error: 'Invalid task ID.' }, { status: 400 });
  }

  try {
    const item = await findOwnedItem(id, userId);
    if (!item) {
      return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
    }

    await prisma.item.delete({ where: { id: item.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete task', error);
    return NextResponse.json(
      { error: 'Unable to delete your task.' },
      { status: 500 },
    );
  }
}
