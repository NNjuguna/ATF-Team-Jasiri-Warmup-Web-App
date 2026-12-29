'use client';

import { UserButton, useUser } from '@clerk/nextjs';
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';

type Task = {
  id: number;
  text: string;
  isDone: boolean;
  list_id: number;
};

type TaskList = {
  id: number;
  name: string;
  owner_id: string;
  items: Task[];
};

type Filter = 'all' | 'open' | 'done';
type TaskWithList = Task & { listName: string };

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: 'no-store' });
  const payload: unknown = await response.json();

  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : `The request failed (${response.status}).`;

    throw new Error(message);
  }

  return payload as T;
}

function jsonRequest(method: 'POST' | 'PATCH', body: object): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

function Icon({
  name,
  className = 'size-4',
}: {
  name: 'all' | 'check' | 'plus' | 'search' | 'trash' | 'close';
  className?: string;
}) {
  const paths = {
    all: (
      <>
        <rect x="3.5" y="3.5" width="13" height="13" rx="3" />
        <path d="M7.5 8h5M7.5 12h5" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    search: (
      <>
        <circle cx="10.8" cy="10.8" r="6.3" />
        <path d="m16 16 4 4" />
      </>
    ),
    trash: (
      <>
        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
    >
      {paths[name]}
    </svg>
  );
}

export default function TaskWorkspace() {
  const { user } = useUser();
  const [lists, setLists] = useState<TaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<number | null>(null);
  const [taskTargetListId, setTaskTargetListId] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [taskText, setTaskText] = useState('');
  const [newListName, setNewListName] = useState('');
  const [isCreatingList, setIsCreatingList] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    async function loadLists() {
      setIsLoading(true);
      setError('');

      try {
        const nextLists = await requestJson<TaskList[]>('/api/lists');
        if (!isCurrent) return;

        setLists(nextLists);
        setSelectedListId((current) => {
          if (current !== null && nextLists.some((list) => list.id === current)) {
            return current;
          }
          return nextLists[0]?.id ?? null;
        });
        setTaskTargetListId((current) => {
          if (current !== null && nextLists.some((list) => list.id === current)) {
            return current;
          }
          return nextLists[0]?.id ?? null;
        });
      } catch (loadError) {
        if (isCurrent) setError(errorMessage(loadError));
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    }

    void loadLists();
    return () => {
      isCurrent = false;
    };
  }, [reloadKey]);

  const selectedList = lists.find((list) => list.id === selectedListId) ?? null;
  const allTasks = useMemo<TaskWithList[]>(
    () =>
      lists.flatMap((list) =>
        list.items.map((task) => ({ ...task, listName: list.name })),
      ),
    [lists],
  );
  const openCount = allTasks.filter((task) => !task.isDone).length;
  const doneCount = allTasks.length - openCount;
  const progress = allTasks.length
    ? Math.round((doneCount / allTasks.length) * 100)
    : 0;
  const heading =
    selectedList?.name ??
    (filter === 'open'
      ? 'To do'
      : filter === 'done'
        ? 'Completed'
        : 'All tasks');
  const taskListId =
    selectedListId ?? taskTargetListId ?? lists[0]?.id ?? null;
  const visibleTasks = useMemo(() => {
    const source = selectedList
      ? selectedList.items.map((task) => ({
          ...task,
          listName: selectedList.name,
        }))
      : allTasks;

    return source
      .filter((task) => {
        if (filter === 'open' && task.isDone) return false;
        if (filter === 'done' && !task.isDone) return false;
        return task.text.toLowerCase().includes(search.trim().toLowerCase());
      })
      .sort(
        (left, right) =>
          Number(left.isDone) - Number(right.isDone) || left.id - right.id,
      );
  }, [allTasks, filter, search, selectedList]);

  function chooseFilter(nextFilter: Filter) {
    setSelectedListId(null);
    setFilter(nextFilter);
  }

  function chooseList(id: number) {
    setSelectedListId(id);
    setFilter('all');
    setTaskTargetListId(id);
  }

  async function createList(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newListName.trim();
    if (!name) return;

    setIsSaving(true);
    setError('');

    try {
      const created = await requestJson<Omit<TaskList, 'items'>>(
        '/api/lists',
        jsonRequest('POST', { name }),
      );
      const list = { ...created, items: [] };
      setLists((current) => [...current, list]);
      setSelectedListId(list.id);
      setTaskTargetListId(list.id);
      setFilter('all');
      setNewListName('');
      setIsCreatingList(false);
    } catch (createError) {
      setError(errorMessage(createError));
    } finally {
      setIsSaving(false);
    }
  }

  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = taskText.trim();
    if (!text || !taskListId) return;

    setIsSaving(true);
    setError('');

    try {
      const task = await requestJson<Task>(
        '/api/items',
        jsonRequest('POST', { listId: taskListId, text }),
      );
      setLists((current) =>
        current.map((list) =>
          list.id === taskListId
            ? { ...list, items: [...list.items, task] }
            : list,
        ),
      );
      setTaskText('');
    } catch (createError) {
      setError(errorMessage(createError));
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleTask(task: Task) {
    setBusyTaskId(task.id);
    setError('');

    try {
      const updated = await requestJson<Task>(
        `/api/items/${task.id}`,
        jsonRequest('PATCH', { isDone: !task.isDone }),
      );
      setLists((current) =>
        current.map((list) => ({
          ...list,
          items: list.items.map((item) =>
            item.id === updated.id ? updated : item,
          ),
        })),
      );
    } catch (updateError) {
      setError(errorMessage(updateError));
    } finally {
      setBusyTaskId(null);
    }
  }

  async function deleteTask(taskId: number) {
    setBusyTaskId(taskId);
    setError('');

    try {
      await requestJson<{ success: true }>(`/api/items/${taskId}`, {
        method: 'DELETE',
      });
      setLists((current) =>
        current.map((list) => ({
          ...list,
          items: list.items.filter((item) => item.id !== taskId),
        })),
      );
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setBusyTaskId(null);
    }
  }

  async function deleteList(list: TaskList) {
    const taskDescription =
      list.items.length === 1
        ? '1 task'
        : `${list.items.length} tasks`;
    if (
      !window.confirm(
        `Delete "${list.name}" and its ${taskDescription}? This cannot be undone.`,
      )
    ) {
      return;
    }

    setError('');
    try {
      await requestJson<{ success: true }>(`/api/lists/${list.id}`, {
        method: 'DELETE',
      });
      const remaining = lists.filter((current) => current.id !== list.id);
      setLists(remaining);
      setSelectedListId(
        selectedListId === list.id ? remaining[0]?.id ?? null : selectedListId,
      );
      setTaskTargetListId((current) =>
        current === list.id ? remaining[0]?.id ?? null : current,
      );
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f8f6] text-[#252923]">
      <div className="mx-auto flex min-h-screen max-w-[1600px] bg-white">
        <aside className="hidden w-[258px] shrink-0 flex-col border-r border-[#eceee9] bg-[#fbfcfa] px-4 py-5 md:flex">
          <div className="flex items-center gap-3 px-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-400 text-sm font-black text-slate-950">
              TD
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight">to-do-daily</p>
              <p className="text-[11px] text-slate-400">Personal workspace</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedListId(null);
              setFilter('all');
              if (lists.length) {
                document.getElementById('new-task-input')?.focus();
              }
            }}
            className="mt-7 flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
          >
            <Icon name="plus" />
            New task
          </button>

          <nav aria-label="Task views" className="mt-6 space-y-1">
            <SidebarButton
              active={selectedListId === null && filter === 'all'}
              label="All tasks"
              count={allTasks.length}
              onClick={() => chooseFilter('all')}
              icon="all"
            />
            <SidebarButton
              active={selectedListId === null && filter === 'open'}
              label="To do"
              count={openCount}
              onClick={() => chooseFilter('open')}
              icon="check"
            />
            <SidebarButton
              active={selectedListId === null && filter === 'done'}
              label="Completed"
              count={doneCount}
              onClick={() => chooseFilter('done')}
              icon="check"
            />
          </nav>

          <div className="mb-2 mt-8 flex items-center justify-between px-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              My lists
            </p>
            <button
              type="button"
              aria-label="Create a list"
              title="Create a list"
              onClick={() => setIsCreatingList((current) => !current)}
              className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <Icon name="plus" />
            </button>
          </div>

          <div className="space-y-1">
            {lists.map((list) => (
              <div key={list.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => chooseList(list.id)}
                  className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                    selectedListId === list.id
                      ? 'bg-emerald-50 font-medium text-emerald-900'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="size-2 shrink-0 rounded-sm bg-emerald-400" />
                  <span className="truncate">{list.name}</span>
                  <span className="ml-auto text-xs text-slate-400">
                    {list.items.length}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${list.name}`}
                  title="Delete list"
                  onClick={() => void deleteList(list)}
                  className="rounded-md p-1.5 text-slate-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100"
                >
                  <Icon name="trash" className="size-3.5" />
                </button>
              </div>
            ))}
          </div>

          {isCreatingList ? (
            <form onSubmit={createList} className="mt-2 flex gap-1">
              <input
                autoFocus
                value={newListName}
                onChange={(event) => setNewListName(event.target.value)}
                maxLength={80}
                placeholder="List name"
                aria-label="New list name"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              />
              <button
                type="submit"
                disabled={isSaving || !newListName.trim()}
                aria-label="Save list"
                className="rounded-lg bg-emerald-500 px-2.5 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add
              </button>
            </form>
          ) : null}

          {!isCreatingList ? (
            <button
              type="button"
              onClick={() => setIsCreatingList(true)}
              className="mt-2 flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <Icon name="plus" />
              Add a list
            </button>
          ) : null}

          <div className="mt-auto border-t border-[#eceee9] pt-4">
            <div className="flex items-center gap-3 px-2">
              <UserButton />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-700">
                  {user?.fullName || user?.primaryEmailAddress?.emailAddress || 'Your account'}
                </p>
                <p className="text-xs text-slate-400">Personal account</p>
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="flex h-[68px] items-center border-b border-[#eceee9] px-5 sm:px-8">
            <div className="flex items-center gap-3 md:hidden">
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-400 text-[9px] font-black text-slate-950">
                TD
              </span>
              <span className="text-sm font-semibold">to-do-daily</span>
            </div>
            <p className="hidden text-sm text-slate-400 md:block">
              Workspace <span className="px-2 text-slate-300">/</span>
              <span className="font-medium text-slate-700">{heading}</span>
            </p>
            <div className="ml-auto flex items-center gap-3">
              <span className="hidden text-xs text-slate-400 sm:block">
                {openCount} open {openCount === 1 ? 'task' : 'tasks'}
              </span>
              <div className="md:hidden">
                <UserButton />
              </div>
            </div>
          </header>

          <div className="border-b border-[#eceee9] px-4 py-2 md:hidden">
            <div className="flex gap-1 overflow-x-auto">
              <MobileNavButton
                active={selectedListId === null && filter === 'all'}
                onClick={() => chooseFilter('all')}
              >
                All
              </MobileNavButton>
              <MobileNavButton
                active={selectedListId === null && filter === 'open'}
                onClick={() => chooseFilter('open')}
              >
                To do
              </MobileNavButton>
              <MobileNavButton
                active={selectedListId === null && filter === 'done'}
                onClick={() => chooseFilter('done')}
              >
                Done
              </MobileNavButton>
              {lists.map((list) => (
                <MobileNavButton
                  key={list.id}
                  active={selectedListId === list.id}
                  onClick={() => chooseList(list.id)}
                >
                  {list.name}
                </MobileNavButton>
              ))}
              <button
                type="button"
                onClick={() => setIsCreatingList((current) => !current)}
                className="shrink-0 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
              >
                <Icon name="plus" />
              </button>
            </div>
            {isCreatingList ? (
              <form onSubmit={createList} className="mt-2 flex gap-2">
                <input
                  value={newListName}
                  onChange={(event) => setNewListName(event.target.value)}
                  maxLength={80}
                  placeholder="New list name"
                  aria-label="New list name"
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  disabled={isSaving || !newListName.trim()}
                  className="rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950 disabled:opacity-50"
                >
                  Add
                </button>
              </form>
            ) : null}
          </div>

          <section className="mx-auto w-full max-w-4xl px-5 py-9 sm:px-9 sm:py-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.17em] text-emerald-700">
                  {selectedList ? 'Your list' : 'Your workspace'}
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">
                  {heading}
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  {selectedList
                    ? 'Keep the next step simple.'
                    : 'Everything you want to get done, in one place.'}
                </p>
              </div>
              <div className="min-w-[150px] rounded-xl border border-[#eceee9] bg-[#fbfcfa] px-4 py-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Progress</span>
                  <span className="font-medium text-slate-700">{progress}%</span>
                </div>
                <div
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200"
                  role="progressbar"
                  aria-label="Task completion"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="mt-7 flex items-start justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                <p>{error}</p>
                <button
                  type="button"
                  aria-label="Dismiss error"
                  onClick={() => setError('')}
                  className="shrink-0 rounded p-0.5 hover:bg-rose-100"
                >
                  <Icon name="close" />
                </button>
              </div>
            ) : null}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-1 rounded-xl bg-[#f3f4f1] p-1">
                <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>
                  All
                </FilterButton>
                <FilterButton active={filter === 'open'} onClick={() => setFilter('open')}>
                  To do
                </FilterButton>
                <FilterButton active={filter === 'done'} onClick={() => setFilter('done')}>
                  Done
                </FilterButton>
              </div>
              <label className="flex h-10 items-center gap-2 rounded-xl border border-[#eceee9] bg-white px-3 text-slate-400 focus-within:border-emerald-300 focus-within:ring-2 focus-within:ring-emerald-100">
                <Icon name="search" className="size-4" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search tasks"
                  aria-label="Search tasks"
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 sm:w-44"
                />
              </label>
            </div>

            <form
              onSubmit={createTask}
              className="mt-5 flex flex-col gap-2 rounded-2xl border border-[#e7eae4] bg-white p-2 shadow-[0_4px_18px_-14px_rgba(15,23,42,0.35)] sm:flex-row"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 px-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Icon name="plus" />
                </span>
                <input
                  id="new-task-input"
                  value={taskText}
                  onChange={(event) => setTaskText(event.target.value)}
                  maxLength={240}
                  placeholder="Add a task and press Enter"
                  aria-label="New task"
                  className="min-w-0 flex-1 py-2 text-sm outline-none placeholder:text-slate-400"
                  disabled={!lists.length || isSaving}
                />
              </div>
              {!selectedList && lists.length > 1 ? (
                <select
                  aria-label="Task list"
                  value={taskTargetListId ?? ''}
                  onChange={(event) =>
                    setTaskTargetListId(
                      event.target.value ? Number(event.target.value) : null,
                    )
                  }
                  className="rounded-lg border border-[#eceee9] bg-white px-3 py-2 text-sm text-slate-600 outline-none focus:border-emerald-300"
                >
                  {lists.map((list) => (
                    <option key={list.id} value={list.id}>
                      {list.name}
                    </option>
                  ))}
                </select>
              ) : null}
              <button
                type="submit"
                disabled={!taskText.trim() || !taskListId || isSaving}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Add task
              </button>
            </form>

            <div className="mt-7">
              <div className="mb-2 flex items-center justify-between px-1 text-xs font-medium text-slate-400">
                <span>{visibleTasks.length} tasks</span>
                {selectedList ? (
                  <span>{selectedList.items.filter((task) => !task.isDone).length} remaining</span>
                ) : null}
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#eceee9] bg-white">
                {isLoading ? (
                  <div className="space-y-4 p-5" aria-label="Loading tasks">
                    <div className="h-5 w-2/3 animate-pulse rounded bg-slate-100" />
                    <div className="h-5 w-1/2 animate-pulse rounded bg-slate-100" />
                    <div className="h-5 w-3/5 animate-pulse rounded bg-slate-100" />
                  </div>
                ) : error && !lists.length ? (
                  <div className="px-6 py-12 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      Your workspace could not be loaded.
                    </p>
                    <button
                      type="button"
                      onClick={() => setReloadKey((current) => current + 1)}
                      className="mt-3 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                    >
                      Try again
                    </button>
                  </div>
                ) : !lists.length ? (
                  <div className="px-6 py-14 text-center">
                    <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <Icon name="all" className="size-6" />
                    </span>
                    <h2 className="mt-4 text-base font-semibold text-slate-800">
                      Start with a list
                    </h2>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                      Create a list for a project, a routine, or anything you
                      want to keep track of.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsCreatingList(true)}
                      className="mt-5 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
                    >
                      Create your first list
                    </button>
                  </div>
                ) : !visibleTasks.length ? (
                  <div className="px-6 py-14 text-center">
                    <span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <Icon name="check" className="size-5" />
                    </span>
                    <h2 className="mt-4 text-sm font-semibold text-slate-800">
                      {search || filter !== 'all'
                        ? 'No tasks match this view'
                        : 'Nothing on your list yet'}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Add a task above whenever you are ready.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#f0f1ee]">
                    {visibleTasks.map((task) => (
                      <li
                        key={task.id}
                        className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#fcfdfb] sm:px-5"
                      >
                        <button
                          type="button"
                          aria-label={
                            task.isDone
                              ? `Mark ${task.text} as not done`
                              : `Mark ${task.text} as done`
                          }
                          disabled={busyTaskId === task.id}
                          onClick={() => void toggleTask(task)}
                          className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition ${
                            task.isDone
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-slate-300 bg-white text-transparent hover:border-emerald-500'
                          }`}
                        >
                          {task.isDone ? <Icon name="check" className="size-3.5" /> : null}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`break-words text-sm ${
                              task.isDone
                                ? 'text-slate-400 line-through'
                                : 'text-slate-700'
                            }`}
                          >
                            {task.text}
                          </p>
                          {!selectedList ? (
                            <p className="mt-1 text-xs text-slate-400">
                              {task.listName}
                            </p>
                          ) : null}
                        </div>
                        <span
                          className={`hidden rounded-md px-2 py-1 text-[11px] font-medium sm:inline ${
                            task.isDone
                              ? 'bg-slate-100 text-slate-500'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {task.isDone ? 'Done' : 'Open'}
                        </span>
                        <button
                          type="button"
                          aria-label={`Delete ${task.text}`}
                          title="Delete task"
                          disabled={busyTaskId === task.id}
                          onClick={() => void deleteTask(task.id)}
                          className="rounded-lg p-2 text-slate-300 opacity-100 transition hover:bg-rose-50 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                        >
                          <Icon name="trash" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-slate-400">
              Your tasks are saved to your account.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}

function SidebarButton({
  active,
  label,
  count,
  icon,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  icon: 'all' | 'check';
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${
        active
          ? 'bg-emerald-50 font-medium text-emerald-900'
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <Icon name={icon} className="size-4 shrink-0" />
      <span>{label}</span>
      <span className="ml-auto text-xs text-slate-400">{count}</span>
    </button>
  );
}

function FilterButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
        active
          ? 'bg-white text-slate-800 shadow-sm'
          : 'text-slate-500 hover:text-slate-800'
      }`}
    >
      {children}
    </button>
  );
}

function MobileNavButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-lg px-3 py-2 text-sm transition ${
        active
          ? 'bg-emerald-50 font-medium text-emerald-800'
          : 'text-slate-500 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  );
}
