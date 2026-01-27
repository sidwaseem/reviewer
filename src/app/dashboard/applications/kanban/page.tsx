'use client';

import { useEffect, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import Link from 'next/link';

interface Application {
  id: string;
  status: string;
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
  job: {
    title: string;
  };
}

const COLUMNS = {
  SUBMITTED: 'Applied',
  REVIEWING: 'Reviewing',
  INTERVIEW: 'Interview',
  OFFER: 'Offer',
  HIRED: 'Hired',
  REJECTED: 'Rejected'
};

export default function KanbanBoardPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [columns, setColumns] = useState<Record<string, Application[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const response = await fetch('/api/employer/applications');
      if (response.ok) {
        const data = await response.json();
        const apps = data.applications;
        setApplications(apps);
        organizeColumns(apps);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const organizeColumns = (apps: Application[]) => {
    const cols: Record<string, Application[]> = {};
    Object.keys(COLUMNS).forEach(key => {
      cols[key] = apps.filter(app => app.status === key);
    });
    setColumns(cols);
  };

  const onDragEnd = async (result: any) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;

    if (source.droppableId === destination.droppableId) return;

    // Optimistic update
    const sourceCol = [...columns[source.droppableId]];
    const destCol = [...columns[destination.droppableId]];
    const [movedApp] = sourceCol.splice(source.index, 1);
    
    // Update status
    const updatedApp = { ...movedApp, status: destination.droppableId };
    destCol.splice(destination.index, 0, updatedApp);

    setColumns({
      ...columns,
      [source.droppableId]: sourceCol,
      [destination.droppableId]: destCol
    });

    // API call
    try {
      await fetch(`/api/employer/applications/${draggableId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: destination.droppableId })
      });
    } catch (error) {
      console.error('Failed to update status', error);
      // Revert if failed (omitted for brevity)
    }
  };

  if (loading) {
    return <div className="p-6">Loading board...</div>;
  }

  return (
    <div className="p-6 h-[calc(100vh-64px)] overflow-x-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Application Pipeline</h1>
        <div className="flex gap-2">
            <Link href="/dashboard/applications" className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300">List View</Link>
            <span className="px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-100 rounded">Board View</span>
        </div>
      </div>
      
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-4 h-full min-w-max">
          {Object.entries(COLUMNS).map(([status, title]) => (
            <div key={status} className="w-80 bg-gray-100 dark:bg-gray-800 rounded-lg p-4 flex flex-col">
              <h2 className="font-semibold text-gray-700 dark:text-gray-200 mb-4 flex justify-between">
                {title}
                <span className="bg-gray-200 dark:bg-gray-700 text-xs px-2 py-1 rounded-full">
                  {columns[status]?.length || 0}
                </span>
              </h2>
              
              <Droppable droppableId={status}>
                {(provided) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="flex-1 overflow-y-auto space-y-3 min-h-[100px]"
                  >
                    {columns[status]?.map((app, index) => (
                      <Draggable key={app.id} draggableId={app.id} index={index}>
                        {(provided) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className="bg-white dark:bg-gray-700 p-3 rounded shadow-sm border border-gray-200 dark:border-gray-600 hover:shadow-md transition-shadow"
                          >
                            <div className="font-medium text-gray-900 dark:text-white truncate">
                              {app.user.firstName} {app.user.lastName}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">
                              {app.job.title}
                            </div>
                            <div className="mt-3 flex justify-end">
                                <Link href={`/dashboard/applications/${app.id}`} className="text-xs text-blue-500 hover:underline">
                                    View
                                </Link>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>
    </div>
  );
}
