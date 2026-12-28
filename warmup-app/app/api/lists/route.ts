import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { readJsonObject } from '@/lib/api-input';

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const lists = await prisma.list.findMany({
      where: { owner_id: userId },
      orderBy: { id: 'asc' },
      include: {
        items: {
          orderBy: { id: 'asc' },
        },
      },
    });

    return NextResponse.json(lists);
  } catch (error) {
    console.error('Failed to load task lists', error);
    return NextResponse.json(
      { error: 'Unable to load your lists.' },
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
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 80) {
    return NextResponse.json(
      { error: 'List names must be between 1 and 80 characters.' },
      { status: 400 },
    );
  }

  try {
    const list = await prisma.list.create({
      data: {
        name,
        owner_id: userId,
      },
    });

    return NextResponse.json(list, { status: 201 });
  } catch (error) {
    console.error('Failed to create task list', error);
    return NextResponse.json(
      { error: 'Unable to create your list.' },
      { status: 500 },
    );
  }
}