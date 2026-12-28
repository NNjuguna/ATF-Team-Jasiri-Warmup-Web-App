import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';

   export async function GET(request: NextRequest) {
     try {
       const { userId } = await auth();
       if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

       const lists = await prisma.list.findMany({
         where: { owner_id: userId },
         include: { items: { select: { id: true, text: true, isDone: true } } }
       });

       return NextResponse.json(lists);
     } catch (error) {
       console.error(error);
       return NextResponse.json({ error: 'Server error' }, { status: 500 });
     }
   }

   export async function POST(request: NextRequest) {
     try {
       const { userId } = await auth();
       if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

       const body = await request.json();
       const { name } = body;

       const list = await prisma.list.create({
         data: {
           name,
           owner_id: userId,
         },
       });

       return NextResponse.json(list);
     } catch (error) {
       return NextResponse.json({ error: 'Failed to create list' }, { status: 500 });
     }
   }