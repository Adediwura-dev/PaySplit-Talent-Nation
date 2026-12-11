import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { notificationsApi, type Notification, type NotificationsPage } from '@/api/notifications'
import type { ApiError } from '@/api/errors'
import type { Pagination } from '@/api/types'
import { normalizeError } from '@/api/errors'
import { idleMutation, withApiError, type Mutation, type ThunkConfig } from '@/app/resource'
import type { AsyncStatus } from '@/features/auth/authSlice'

export const NOTIFICATIONS_PAGE_SIZE = 10

export interface NotificationsState {
  /** Pages loaded so far, newest first (page 1 replaces, later pages append). */
  items: Notification[] | null
  pagination: Pagination | null
  unreadCount: number | null
  status: AsyncStatus
  error: ApiError | null
  loadingMore: boolean
  /** Ids with a mark-as-read request in flight. */
  marking: Record<string, true>
  markAll: Mutation
  /** Snapshots for optimistic updates, keyed by request id. */
  rollback: Record<string, { items: Notification[]; unreadCount: number | null }>
}

export const initialNotificationsState: NotificationsState = {
  items: null,
  pagination: null,
  unreadCount: null,
  status: 'idle',
  error: null,
  loadingMore: false,
  marking: {},
  markAll: idleMutation(),
  rollback: {},
}

export const fetchNotifications = createAsyncThunk<
  NotificationsPage,
  { page?: number } | void,
  ThunkConfig
>(
  'notifications/fetch',
  withApiError((arg) =>
    notificationsApi.list({ page: arg?.page ?? 1, limit: NOTIFICATIONS_PAGE_SIZE }),
  ),
)

/** Optimistic: the item flips to read at once and is restored if the request fails. */
export const markNotificationRead = createAsyncThunk<Notification, string, ThunkConfig>(
  'notifications/markRead',
  withApiError((id) => notificationsApi.markRead(id)),
)

export const markAllNotificationsRead = createAsyncThunk<{ updated: number }, void, ThunkConfig>(
  'notifications/markAllRead',
  withApiError(() => notificationsApi.markAllRead()),
)

function snapshot(state: NotificationsState, requestId: string) {
  if (state.items) {
    // Plain copies: the items are mutated in place right after, and a draft reference would
    // follow them.
    state.rollback[requestId] = {
      items: state.items.map((n) => ({ ...n })),
      unreadCount: state.unreadCount,
    }
  }
}

function restore(state: NotificationsState, requestId: string) {
  const snap = state.rollback[requestId]
  if (snap) {
    state.items = snap.items
    state.unreadCount = snap.unreadCount
    delete state.rollback[requestId]
  }
}

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: initialNotificationsState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (s, a) => {
        const page = a.meta.arg?.page ?? 1
        if (page > 1) s.loadingMore = true
        else {
          s.status = 'loading'
          s.error = null
        }
      })
      .addCase(fetchNotifications.fulfilled, (s, a) => {
        const page = a.meta.arg?.page ?? 1
        if (page > 1 && s.items) {
          const known = new Set(s.items.map((n) => n.id))
          s.items = [...s.items, ...a.payload.data.filter((n) => !known.has(n.id))]
        } else {
          s.items = a.payload.data
        }
        s.pagination = a.payload.pagination
        s.unreadCount = a.payload.unreadCount
        s.status = 'succeeded'
        s.error = null
        s.loadingMore = false
      })
      .addCase(fetchNotifications.rejected, (s, a) => {
        s.loadingMore = false
        s.status = 'failed'
        s.error = a.payload ?? normalizeError(a.error)
      })
      .addCase(markNotificationRead.pending, (s, a) => {
        const id = a.meta.arg
        snapshot(s, a.meta.requestId)
        s.marking[id] = true
        const item = s.items?.find((n) => n.id === id)
        if (item && !item.read) {
          item.read = true
          item.readAt = new Date().toISOString()
          if (s.unreadCount !== null) s.unreadCount = Math.max(0, s.unreadCount - 1)
        }
      })
      .addCase(markNotificationRead.fulfilled, (s, a) => {
        delete s.marking[a.meta.arg]
        delete s.rollback[a.meta.requestId]
        const index = s.items?.findIndex((n) => n.id === a.payload.id) ?? -1
        if (s.items && index >= 0) s.items[index] = a.payload
      })
      .addCase(markNotificationRead.rejected, (s, a) => {
        delete s.marking[a.meta.arg]
        restore(s, a.meta.requestId)
      })
      .addCase(markAllNotificationsRead.pending, (s, a) => {
        snapshot(s, a.meta.requestId)
        s.markAll = { status: 'loading', error: null }
        const now = new Date().toISOString()
        s.items?.forEach((n) => {
          if (!n.read) {
            n.read = true
            n.readAt = now
          }
        })
        s.unreadCount = 0
      })
      .addCase(markAllNotificationsRead.fulfilled, (s, a) => {
        delete s.rollback[a.meta.requestId]
        s.markAll = { status: 'succeeded', error: null }
      })
      .addCase(markAllNotificationsRead.rejected, (s, a) => {
        restore(s, a.meta.requestId)
        s.markAll = { status: 'failed', error: a.payload ?? normalizeError(a.error) }
      })
  },
})

export const notificationsReducer = notificationsSlice.reducer

type WithNotifications = { notifications: NotificationsState }
export const selectNotifications = (state: WithNotifications) => state.notifications
export const selectUnreadCount = (state: WithNotifications) => state.notifications.unreadCount
/** The dashboard hero carousel: the three newest. */
export const selectRecentNotifications = (state: WithNotifications) =>
  state.notifications.items ? state.notifications.items.slice(0, 3) : null
