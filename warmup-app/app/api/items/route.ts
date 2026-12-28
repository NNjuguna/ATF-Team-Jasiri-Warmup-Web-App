import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';

   export async function GET(request: NextRequest) {
     const { userId } = await auth();
     if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

     const listId = parseInt(request.nextUrl.pathname.split('/').pop() || '0');

     if (isNaN(listId)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

     const items = await prisma.item.findMany({
       where: { list_id: listId },
       orderBy: { id: 'asc' },
     });

     return NextResponse.json(items);
   }

   export async function POST(request: NextRequest) {
     const { userId } = await auth();
     if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

     const listId = parseInt(request.nextUrl.pathname.split('/').pop() || '0');

     const body = await request.json();
     const { text } = body;

     const item = await prisma.item.create({
       data: { text, list_id: listId },
     });

     return NextResponse.json(item);
   }