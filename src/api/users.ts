import { client } from './client'
import type { Income } from './setup'
import type { Kobo } from '@/lib/money'
import type { Onboarding, User } from './types'

export type NotificationChannel = 'push' | 'sms' | 'email'
export type NotificationTopic =
  'salaryReceived' | 'splitCompleted' | 'transferUpdates' | 'accountUpdates'
export type ChannelPreferences = Record<NotificationTopic, boolean>

/** docs/api-samples/users.me.notification-preferences.json */
export interface NotificationPreferences {
  preferences: Record<NotificationChannel, ChannelPreferences>
  /** Plain-language description of each topic, from the API (the frame's copy is lorem ipsum). */
  topics: Record<NotificationTopic, string>
  /** Channels that are actually delivered today (`["email"]` on the sandbox). */
  deliveredChannels: NotificationChannel[]
}

/** PUT is partial: only the channels / topics sent change. */
export type UpdateNotificationPreferencesInput = Partial<
  Record<NotificationChannel, Partial<ChannelPreferences>>
>

export interface ProfileSalaryAccount {
  status: 'not_issued' | 'pending' | 'active' | string
  accountNumber: string | null
  maskedAccountNumber: string | null
  bankName: string | null
  accountName: string | null
  balance: Kobo
  currency: string
  actionRequired: string | null
}

/** docs/api-samples/users.me.profile.approved.json (also the PATCH /users/me response). */
export interface Profile {
  user: User
  /** "USER…" id shown with a copy button. */
  accountId: string
  memberSince: string
  tier: number
  /** True once KYC is approved: first / last name can no longer change (409 NAME_LOCKED). */
  namesLocked: boolean
  salaryAccount: ProfileSalaryAccount
  income: Income | null
  security: { passwordLastUpdated: string | null }
  notificationPreferences: NotificationPreferences
  onboarding: Onboarding
}

export interface UpdatePersonalDetailsInput {
  firstName?: string
  lastName?: string
  /** International format, or local format for the KYC country (422 INVALID_PHONE otherwise). */
  phoneNumber?: string
}

/** Contract: PNG, JPG or WebP, max 5MB (413 above; 422 INVALID_IMAGE for other types). */
export const PROFILE_IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const PROFILE_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const

export interface ProfileImageResponse {
  message: string
  profileImageUrl: string | null
}

export const usersApi = {
  profile: () => client.get<Profile>('/users/me/profile').then((r) => r.data),
  /** 409 NAME_LOCKED after KYC approval; 422 INVALID_PHONE. Returns the full profile. */
  updatePersonalDetails: (input: UpdatePersonalDetailsInput) =>
    client.patch<Profile>('/users/me', input).then((r) => r.data),
  notificationPreferences: () =>
    client.get<NotificationPreferences>('/users/me/notification-preferences').then((r) => r.data),
  updateNotificationPreferences: (input: UpdateNotificationPreferencesInput) =>
    client
      .put<NotificationPreferences>('/users/me/notification-preferences', input)
      .then((r) => r.data),
  /** docs/api-samples/users.me.profile-image.put.json: multipart field `image`. */
  uploadProfileImage: (file: File) => {
    const body = new FormData()
    body.append('image', file, file.name)
    return client.put<ProfileImageResponse>('/users/me/profile-image', body).then((r) => r.data)
  },
  removeProfileImage: () =>
    client.delete<ProfileImageResponse>('/users/me/profile-image').then((r) => r.data),
}
