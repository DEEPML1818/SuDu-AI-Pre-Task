<script setup>
import { ref, computed, onMounted } from 'vue';

const notes = ref([]);
const loading = ref(true);
const submitting = ref(false);
const errorMessage = ref('');
const searchQuery = ref('');

// Form state
const editingId = ref(null);
const formTitle = ref('');
const formContent = ref('');
const formError = ref('');

// Delete confirmation modal state
const noteToDelete = ref(null);
const deleting = ref(false);

const characterCount = computed(() => formContent.value.length);

const filteredNotes = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();
  if (!query) return notes.value;
  return notes.value.filter(
    (note) =>
      note.title.toLowerCase().includes(query) ||
      note.content.toLowerCase().includes(query)
  );
});

function formatTimestamp(ts) {
  if (!ts) return '';
  // SQLite CURRENT_TIMESTAMP is UTC 'YYYY-MM-DD HH:MM:SS'
  const normalized = ts.includes('T') ? ts : ts.replace(' ', 'T') + 'Z';
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return ts;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

function truncatePreview(text, maxLength = 160) {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '...';
}

async function fetchNotes() {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await fetch('/api/notes');
    if (!res.ok) {
      throw new Error(`Failed to load notes (${res.status})`);
    }
    notes.value = await res.json();
  } catch (err) {
    errorMessage.value = err.message || 'Unable to connect to the server.';
  } finally {
    loading.value = false;
  }
}

function startEdit(note) {
  editingId.value = note.id;
  formTitle.value = note.title;
  formContent.value = note.content;
  formError.value = '';
}

function cancelEdit() {
  editingId.value = null;
  formTitle.value = '';
  formContent.value = '';
  formError.value = '';
}

async function handleSubmit() {
  formError.value = '';
  const title = formTitle.value.trim();
  const content = formContent.value.trim();

  if (!title || !content) {
    formError.value = 'Both title and content are required.';
    return;
  }

  submitting.value = true;
  try {
    const isEditing = editingId.value !== null;
    const url = isEditing ? `/api/notes/${editingId.value}` : '/api/notes';
    const method = isEditing ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, content })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to save note.');
    }

    if (isEditing) {
      notes.value = notes.value.map((n) => (n.id === data.id ? data : n));
      // Re-sort by updated_at DESC, id DESC
      notes.value.sort((a, b) => {
        if (a.updated_at !== b.updated_at) {
          return a.updated_at < b.updated_at ? 1 : -1;
        }
        return b.id - a.id;
      });
    } else {
      notes.value.unshift(data);
    }

    cancelEdit();
  } catch (err) {
    formError.value = err.message || 'An unexpected error occurred.';
  } finally {
    submitting.value = false;
  }
}

function openDeleteModal(note) {
  noteToDelete.value = note;
}

function closeDeleteModal() {
  if (!deleting.value) {
    noteToDelete.value = null;
  }
}

async function confirmDelete() {
  if (!noteToDelete.value) return;
  deleting.value = true;
  errorMessage.value = '';
  try {
    const targetId = noteToDelete.value.id;
    const res = await fetch(`/api/notes/${targetId}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to delete note.');
    }

    notes.value = notes.value.filter((n) => n.id !== targetId);
    if (editingId.value === targetId) {
      cancelEdit();
    }
    noteToDelete.value = null;
  } catch (err) {
    errorMessage.value = err.message || 'Failed to delete note.';
  } finally {
    deleting.value = false;
  }
}

onMounted(fetchNotes);
</script>

<template>
  <div class="min-h-screen bg-slate-950 text-slate-100">
    <!-- Top Header -->
    <header class="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur sticky top-0 z-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
            <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h1 class="text-lg font-semibold tracking-tight text-white">Simple File Management</h1>
            <p class="text-xs text-slate-400">Text-based notes manager</p>
          </div>
        </div>

        <!-- Real-time Search Bar -->
        <div class="relative w-full sm:w-80">
          <svg class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search notes by title or content..."
            class="w-full pl-9 pr-4 py-2 text-sm bg-slate-900 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition"
          />
        </div>
      </div>
    </header>

    <!-- Main Layout -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div v-if="errorMessage" class="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300 flex items-center justify-between">
        <span>{{ errorMessage }}</span>
        <button @click="errorMessage = ''" class="text-red-300 hover:text-white ml-4 text-xs underline">Dismiss</button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <!-- Sidebar Create/Edit Form -->
        <aside class="lg:col-span-4 bg-slate-900/70 border border-slate-800 rounded-xl p-6 shadow-xl lg:sticky lg:top-24">
          <div class="flex items-center justify-between mb-5">
            <h2 class="text-base font-semibold text-white">
              {{ editingId !== null ? `Editing #${editingId}` : 'Create New Note' }}
            </h2>
            <span
              v-if="editingId !== null"
              class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
            >
              Active Edit
            </span>
          </div>

          <form @submit.prevent="handleSubmit" class="space-y-4">
            <div>
              <label for="note-title" class="block text-xs font-medium text-slate-300 mb-1.5">Title</label>
              <input
                id="note-title"
                v-model="formTitle"
                type="text"
                placeholder="Enter note title..."
                class="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition"
              />
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label for="note-content" class="block text-xs font-medium text-slate-300">Content</label>
                <span class="text-xs text-slate-400">{{ characterCount }} chars</span>
              </div>
              <textarea
                id="note-content"
                v-model="formContent"
                rows="7"
                placeholder="Write your note content..."
                class="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition resize-y"
              ></textarea>
            </div>

            <p v-if="formError" class="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2">
              {{ formError }}
            </p>

            <div class="flex items-center gap-3 pt-1">
              <button
                type="submit"
                :disabled="submitting"
                class="flex-1 inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm shadow-indigo-600/30 transition"
              >
                {{ submitting ? 'Saving...' : (editingId !== null ? 'Update Note' : 'Save Note') }}
              </button>
              <button
                v-if="editingId !== null"
                type="button"
                @click="cancelEdit"
                class="px-4 py-2.5 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </aside>

        <!-- Notes Card Grid -->
        <section class="lg:col-span-8">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-sm font-medium text-slate-400">
              Showing {{ filteredNotes.length }} {{ filteredNotes.length === 1 ? 'note' : 'notes' }}
            </h2>
          </div>

          <!-- Loading State -->
          <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div v-for="n in 4" :key="n" class="h-44 rounded-xl bg-slate-900/50 border border-slate-800 animate-pulse"></div>
          </div>

          <!-- Empty State -->
          <div
            v-else-if="filteredNotes.length === 0"
            class="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center"
          >
            <p class="text-slate-300 font-medium">
              {{ searchQuery ? 'No matching notes found' : 'No notes yet' }}
            </p>
            <p class="text-xs text-slate-500 mt-1">
              {{ searchQuery ? 'Try adjusting your search query.' : 'Create your first note using the sidebar form.' }}
            </p>
          </div>

          <!-- Notes Grid -->
          <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <article
              v-for="note in filteredNotes"
              :key="note.id"
              class="group flex flex-col justify-between bg-slate-900/70 border border-slate-800 rounded-xl p-5 hover:border-indigo-500/50 hover:bg-slate-900 hover:-translate-y-0.5 transition-all duration-200 shadow-sm"
            >
              <div>
                <div class="flex items-start justify-between gap-2 mb-2">
                  <h3 class="text-base font-semibold text-white line-clamp-1">
                    {{ note.title }}
                  </h3>
                  <span class="text-[11px] font-mono text-slate-500 shrink-0">#{{ note.id }}</span>
                </div>
                <p class="text-sm text-slate-300/90 whitespace-pre-line break-words leading-relaxed">
                  {{ truncatePreview(note.content) }}
                </p>
              </div>

              <div class="mt-5 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <time class="text-xs text-slate-500">
                  {{ formatTimestamp(note.updated_at) }}
                </time>

                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    @click="startEdit(note)"
                    class="px-2.5 py-1 text-xs font-medium text-indigo-300 bg-indigo-600/15 hover:bg-indigo-600/30 border border-indigo-500/20 rounded-md transition"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    @click="openDeleteModal(note)"
                    class="px-2.5 py-1 text-xs font-medium text-red-300 bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 rounded-md transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          </div>
        </section>
      </div>
    </main>

    <!-- Custom Delete Confirmation Modal -->
    <div
      v-if="noteToDelete"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl">
        <h3 class="text-lg font-semibold text-white">Delete Note</h3>
        <p class="text-sm text-slate-300 mt-2">
          Are you sure you want to delete
          <span class="font-semibold text-white">"{{ noteToDelete.title }}"</span>?
          This action cannot be undone.
        </p>

        <div class="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            @click="closeDeleteModal"
            :disabled="deleting"
            class="px-4 py-2 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="confirmDelete"
            :disabled="deleting"
            class="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 rounded-lg transition"
          >
            {{ deleting ? 'Deleting...' : 'Delete' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
