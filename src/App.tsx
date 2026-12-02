/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Check, ClipboardList, Pencil, Plus, Trash2, X } from 'lucide-react';

// Shape of a single To-Do task
interface Task {
  id: string;
  text: string;
  completed: boolean;
}

type FilterType = 'all' | 'active' | 'completed';

const STORAGE_KEY = 'simple_todo_tasks_v1';

// Load saved tasks from localStorage safely
function loadTasks(): Task[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  // State for the list of tasks
  const [tasks, setTasks] = useState<Task[]>(loadTasks);
  // State for the new task input box
  const [newTaskText, setNewTaskText] = useState('');
  // State for filtering tasks (All, Active, Completed)
  const [filter, setFilter] = useState<FilterType>('all');

  // State for inline editing of an existing task
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const editInputRef = useRef<HTMLInputElement>(null);

  // Save tasks to localStorage whenever the list changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage errors if quota is exceeded or disabled
    }
  }, [tasks]);

  // Focus the edit input automatically when entering edit mode
  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
    }
  }, [editingId]);

  // CREATE: Add a new task to the list
  function handleAddTask(event: React.FormEvent) {
    event.preventDefault();
    const trimmedText = newTaskText.trim();
    if (!trimmedText) return;

    const newTask: Task = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: trimmedText,
      completed: false,
    };

    setTasks((prevTasks) => [newTask, ...prevTasks]);
    setNewTaskText('');
  }

  // UPDATE (Toggle): Mark a task as completed or active
  function handleToggleTask(id: string) {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  }

  // UPDATE (Edit): Enter edit mode for a specific task
  function handleStartEdit(task: Task) {
    setEditingId(task.id);
    setEditingText(task.text);
  }

  // UPDATE (Save): Save the edited task text
  function handleSaveEdit(id: string) {
    const trimmedText = editingText.trim();
    if (!trimmedText) {
      // If emptied out, keep original text and exit edit mode
      handleCancelEdit();
      return;
    }

    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === id ? { ...task, text: trimmedText } : task
      )
    );
    setEditingId(null);
    setEditingText('');
  }

  // Cancel inline editing without saving
  function handleCancelEdit() {
    setEditingId(null);
    setEditingText('');
  }

  // DELETE: Remove a task from the list
  function handleDeleteTask(id: string) {
    if (editingId === id) {
      handleCancelEdit();
    }
    setTasks((prevTasks) => prevTasks.filter((task) => task.id !== id));
  }

  // DELETE (Clear completed): Remove all completed tasks
  function handleClearCompleted() {
    setTasks((prevTasks) => prevTasks.filter((task) => !task.completed));
  }

  // Derived counts and filtered task list (READ)
  const totalCount = tasks.length;
  const completedCount = tasks.filter((task) => task.completed).length;
  const activeCount = totalCount - completedCount;

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'active') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 px-4 py-10 sm:px-6 sm:py-16">
      <main className="mx-auto w-full max-w-2xl">
        {/* Page Heading */}
        <header className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
              To-Do List
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Keep track of your daily tasks, edits, and progress in one place.
            </p>
          </div>

          {/* Clean unboxed task summary */}
          <div className="flex items-center gap-2 text-sm text-slate-500 tabular-nums whitespace-nowrap shrink-0">
            <span>
              {totalCount} {totalCount === 1 ? 'task' : 'tasks'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{completedCount} completed</span>
          </div>
        </header>

        {/* Main Card Container */}
        <section
          aria-label="Task manager"
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          {/* CREATE: Add Task Form */}
          <form
            onSubmit={handleAddTask}
            className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:p-6"
          >
            <label htmlFor="new-task-input" className="sr-only">
              New task description
            </label>
            <input
              id="new-task-input"
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="Add a new task..."
              className="h-11 w-full flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 text-base text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            <button
              type="submit"
              disabled={!newTaskText.trim()}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>

          {/* Filter & Action Toolbar (shown when tasks exist) */}
          {totalCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/50 px-5 py-3 sm:px-6">
              <div
                role="tablist"
                aria-label="Filter tasks"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
              >
                {(['all', 'active', 'completed'] as FilterType[]).map((tab) => {
                  const isActive = filter === tab;
                  const label =
                    tab === 'all'
                      ? `All (${totalCount})`
                      : tab === 'active'
                      ? `Active (${activeCount})`
                      : `Completed (${completedCount})`;

                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setFilter(tab)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearCompleted}
                  className="text-xs font-medium text-slate-500 transition-colors duration-150 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Clear completed
                </button>
              )}
            </div>
          )}

          {/* READ: Task List or Empty State */}
          {filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <ClipboardList className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-base font-semibold text-slate-800">
                {totalCount === 0
                  ? 'No tasks yet'
                  : filter === 'active'
                  ? 'No active tasks'
                  : 'No completed tasks'}
              </p>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                {totalCount === 0
                  ? 'Your to-do list is empty. Type a task above and click Add to get started.'
                  : filter === 'active'
                  ? 'All of your tasks are completed. Great job!'
                  : 'Mark a task as completed to see it listed here.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100" aria-label="Tasks">
              {filteredTasks.map((task) => {
                const isEditing = editingId === task.id;

                return (
                  <li
                    key={task.id}
                    className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-slate-50/90 sm:px-6"
                  >
                    {isEditing ? (
                      /* Inline Edit Mode */
                      <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
                        <label htmlFor={`edit-task-${task.id}`} className="sr-only">
                          Edit task text
                        </label>
                        <input
                          ref={editInputRef}
                          id={`edit-task-${task.id}`}
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveEdit(task.id);
                            } else if (e.key === 'Escape') {
                              handleCancelEdit();
                            }
                          }}
                          className="h-10 w-full flex-1 rounded-lg border border-blue-600 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        />
                        <div className="flex items-center justify-end gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(task.id)}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Cancel</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Standard Read Mode */
                      <>
                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                          {/* Checkbox Toggle */}
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={task.completed}
                            aria-label={
                              task.completed
                                ? `Mark "${task.text}" as incomplete`
                                : `Mark "${task.text}" as completed`
                            }
                            onClick={() => handleToggleTask(task.id)}
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer ${
                              task.completed
                                ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'border-slate-300 bg-white text-transparent hover:border-blue-500'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                          </button>

                          {/* Task Text */}
                          <span
                            onDoubleClick={() => handleStartEdit(task)}
                            className={`min-w-0 flex-1 break-words text-sm sm:text-base transition-colors duration-150 ${
                              task.completed
                                ? 'text-slate-400 line-through'
                                : 'text-slate-800'
                            }`}
                          >
                            {task.text}
                          </span>
                        </div>

                        {/* Edit & Delete Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(task)}
                            aria-label={`Edit "${task.text}"`}
                            title="Edit task"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            aria-label={`Delete "${task.text}"`}
                            title="Delete task"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
