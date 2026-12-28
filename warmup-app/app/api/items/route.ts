import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { parsePositiveId, readJsonObject } from '@/lib/api-input';

export async function GET(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const listId = parsePositiveId(new URL(request.url).searchParams.get('listId') ?? '');
  if (listId === null) {
    return NextResponse.json(
      { error: 'A valid listId is required.' },
      { status: 400 },
    );
  }

  try {
    const list = await prisma.list.findFirst({
      where: { id: listId, owner_id: userId },
      select: { id: true },
    });
    if (!list) {
      return NextResponse.json({ error: 'List not found.' }, { status: 404 });
    }

    const items = await prisma.item.findMany({
      where: { list_id: listId },
      orderBy: { id: 'asc' },
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error('Failed to load tasks', error);
    return NextResponse.json(
      { error: 'Unable to load tasks.' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await readJsonObject(request);
  const listId =
    typeof body?.listId === 'number' && Number.isSafeInteger(body.listId)
      ? body.listId
      : null;
  const text = typeof body?.text === 'string' ? body.text.trim() : '';

  if (!listId || listId < 1 || !text || text.length > 240) {
    return NextResponse.json(
      { error: 'A list and task text of 1 to 240 characters are required.' },
      { status: 400 },
    );
  }

  try {
    const list = await prisma.list.findFirst({
      where: { id: listId, owner_id: userId },
      select: { id: true },
    });
    if (!list) {
      return NextResponse.json({ error: 'List not found.' }, { status: 404 });
    }

    const item = await prisma.item.create({
      data: { text, list_id: list.id },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Failed to create task', error);
    return NextResponse.json(
      { error: 'Unable to create your task.' },
      { status: 500 },
    );
  }
}