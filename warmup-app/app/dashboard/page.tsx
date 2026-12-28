import { currentUser } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';

export const instant = false;

export default async function Dashboard() {
     const user = await currentUser();
     if (!user) return <div>Loading...</div>;

     const lists = await prisma.list.findMany({
       where: { owner_id: user.id },
       include: { items: { select: { id: true, text: true, isDone: true } } }
     });

     return (
       <div className="min-h-screen bg-gray-100 p-8">
         <h1 className="text-3xl font-bold mb-6">My Tasks</h1>

         <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
           {lists.map((list) => (
             <div key={list.id} className="bg-white p-6 rounded-lg shadow">
               <div className="flex justify-between items-center mb-4">
                 <h2 className="text-xl font-semibold">{list.name}</h2>
                 <span className="text-sm text-gray-500">
                   {list.items.filter((i) => !i.isDone).length} open
                 </span>
               </div>
               <ul className="space-y-2">
                 {list.items.map((item) => (
                   <li
                     key={item.id}
                     className={`flex justify-between items-center ${item.isDone ? 'line-through text-gray-400' : ''}`}
                   >
                     <span>{item.text}</span>
                     <input
                       type="checkbox"
                       checked={item.isDone}
                       onChange={async (e) => {
                         await fetch(`/api/items/${String(list.id)}`, {
                           method: 'PATCH',
                           body: JSON.stringify({ isDone: e.target.checked })
                         });
                       }}
                     />
                   </li>
                 ))}
               </ul>
             </div>
           ))}
         </div>
       </div>
     );
   }