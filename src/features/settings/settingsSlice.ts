import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { setupApi, type Income, type UpsertIncomeInput } from '@/api/setup'
import { splitRulesApi } from '@/api/splitRules'
import {
  usersApi,
  type NotificationChannel,
  type NotificationPreferences,
  type NotificationTopic,
  type Profile,
  type UpdatePersonalDetailsInput,
} from '@/api/users'
import {
  idleMutation,
  idleResource,
  setFailed,
  setPending,
  setSucceeded,
  withApiError,
  type Mutation,
  type Resource,
  type ThunkConfig,
} from '@/app/resource'
import { normalizeError } from '@/api/errors'
import { updateOnboarding, updateUser } from '@/features/auth/authSlice'

export interface SettingsState {
  profile: Resource<Profile>
  personal: Mutation
  income: Mutation
  /** After the last save: existing rules plan more than the new salary (null = unknown). */
  incomeOverAllocated: boolean | null
  /** Toggle key ("channel.topic") → request in flight; the value flips optimistically. */
  togglesPending: Record<string, true>
  /** Previous values for optimistic toggles, keyed by request id. */
  toggleRollback: Record<
    string,
    { channel: NotificationChannel; topic: NotificationTopic; value: boolean }
  >
  image: Mutation
}

export const initialSettingsState: SettingsState = {
  profile: idleResource(),
  personal: idleMutation(),
  income: idleMutation(),
  incomeOverAllocated: null,
  togglesPending: {},
  toggleRollback: {},
  image: idleMutation(),
}

export const fetchProfile = createAsyncThunk<Profile, void, ThunkConfig>(
  'settings/fetchProfile',
  withApiError(() => usersApi.profile()),
)

export const updatePersonalDetails = createAsyncThunk<
  Profile,
  UpdatePersonalDetailsInput,
  ThunkConfig
>(
  'settings/updatePersonalDetails',
  withApiError(async (input, { dispatch }) => {
    const profile = await usersApi.updatePersonalDetails(input)
    dispatch(updateUser(profile.user))
    return profile
  }),
)

export interface SaveIncomeResult {
  income: Income
  /** From GET /split-rules/summary after saving: existing rules now plan more than the salary. */
  overAllocated: boolean | null
}

export const saveIncome = createAsyncThunk<SaveIncomeResult, UpsertIncomeInput, ThunkConfig>(
  'settings/saveIncome',
  withApiError(async (input, { dispatch }) => {
    const { income, onboarding } = await setupApi.upsertIncome(input)
    dispatch(updateOnboarding(onboarding))
    let overAllocated: boolean | null = null
    try {
      overAllocated = (await splitRulesApi.summary()).overAllocated
    } catch {
      // The warning is best-effort; the income itself was saved.
    }
    return { income, overAllocated }
  }),
)

export interface ToggleArgs {
  channel: NotificationChannel
  topic: NotificationTopic
  value: boolean
}

/** Optimistic: the switch flips at once and is rolled back if the PUT fails. */
export const toggleNotificationPreference = createAsyncThunk<
  NotificationPreferences,
  ToggleArgs,
  ThunkConfig
>(
  'settings/togglePreference',
  withApiError(({ channel, topic, value }) =>
    usersApi.updateNotificationPreferences({ [channel]: { [topic]: value } }),
  ),
)

export const uploadProfileImage = createAsyncThunk<string | null, File, ThunkConfig>(
  'settings/uploadProfileImage',
  withApiError(async (file, { dispatch, getState }) => {
    const { profileImageUrl } = await usersApi.uploadProfileImage(file)
    const user = (getState() as { auth: { user: Profile['user'] | null } }).auth.user
    if (user) dispatch(updateUser({ ...user, profileImageUrl }))
    return profileImageUrl
  }),
)

export const removeProfileImage = createAsyncThunk<void, void, ThunkConfig>(
  'settings/removeProfileImage',
  withApiError(async (_, { dispatch, getState }) => {
    await usersApi.removeProfileImage()
    const user = (getState() as { auth: { user: Profile['user'] | null } }).auth.user
    if (user) dispatch(updateUser({ ...user, profileImageUrl: null }))
  }),
)

const toggleKey = (channel: string, topic: string) => `${channel}.${topic}`

const settingsSlice = createSlice({
  name: 'settings',
  initialState: initialSettingsState,
  reducers: {
    clearSettingsMutations(state) {
      state.personal = idleMutation()
      state.income = idleMutation()
      state.image = idleMutation()
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfile.pending, (s) => setPending(s.profile))
      .addCase(fetchProfile.fulfilled, (s, a) => setSucceeded(s.profile, a.payload))
      .addCase(fetchProfile.rejected, (s, a) => setFailed(s.profile, a.payload, a.error))

      .addCase(updatePersonalDetails.pending, (s) => {
        s.personal = { status: 'loading', error: null }
      })
      .addCase(updatePersonalDetails.fulfilled, (s, a) => {
        s.personal = { status: 'succeeded', error: null }
        setSucceeded(s.profile, a.payload)
      })
      .addCase(updatePersonalDetails.rejected, (s, a) => {
        s.personal = { status: 'failed', error: a.payload ?? normalizeError(a.error) }
      })

      .addCase(saveIncome.pending, (s) => {
        s.income = { status: 'loading', error: null }
      })
      .addCase(saveIncome.fulfilled, (s, a) => {
        s.income = { status: 'succeeded', error: null }
        s.incomeOverAllocated = a.payload.overAllocated
        if (s.profile.data) s.profile.data.income = a.payload.income
      })
      .addCase(saveIncome.rejected, (s, a) => {
        s.income = { status: 'failed', error: a.payload ?? normalizeError(a.error) }
      })

      .addCase(toggleNotificationPreference.pending, (s, a) => {
        const { channel, topic, value } = a.meta.arg
        const prefs = s.profile.data?.notificationPreferences.preferences
        if (!prefs) return
        s.toggleRollback[a.meta.requestId] = { channel, topic, value: prefs[channel][topic] }
        prefs[channel][topic] = value
        s.togglesPending[toggleKey(channel, topic)] = true
      })
      .addCase(toggleNotificationPreference.fulfilled, (s, a) => {
        delete s.toggleRollback[a.meta.requestId]
        delete s.togglesPending[toggleKey(a.meta.arg.channel, a.meta.arg.topic)]
        if (s.profile.data) s.profile.data.notificationPreferences = a.payload
      })
      .addCase(toggleNotificationPreference.rejected, (s, a) => {
        delete s.togglesPending[toggleKey(a.meta.arg.channel, a.meta.arg.topic)]
        const previous = s.toggleRollback[a.meta.requestId]
        delete s.toggleRollback[a.meta.requestId]
        const prefs = s.profile.data?.notificationPreferences.preferences
        if (previous && prefs) prefs[previous.channel][previous.topic] = previous.value
      })

      .addCase(uploadProfileImage.pending, (s) => {
        s.image = { status: 'loading', error: null }
      })
      .addCase(uploadProfileImage.fulfilled, (s, a) => {
        s.image = { status: 'succeeded', error: null }
        if (s.profile.data) s.profile.data.user.profileImageUrl = a.payload
      })
      .addCase(uploadProfileImage.rejected, (s, a) => {
        s.image = { status: 'failed', error: a.payload ?? normalizeError(a.error) }
      })
      .addCase(removeProfileImage.pending, (s) => {
        s.image = { status: 'loading', error: null }
      })
      .addCase(removeProfileImage.fulfilled, (s) => {
        s.image = { status: 'succeeded', error: null }
        if (s.profile.data) s.profile.data.user.profileImageUrl = null
      })
      .addCase(removeProfileImage.rejected, (s, a) => {
        s.image = { status: 'failed', error: a.payload ?? normalizeError(a.error) }
      })
  },
})

export const { clearSettingsMutations } = settingsSlice.actions
export const settingsReducer = settingsSlice.reducer

type WithSettings = { settings: SettingsState }
export const selectProfile = (state: WithSettings) => state.settings.profile
export const selectPersonalMutation = (state: WithSettings) => state.settings.personal
export const selectIncomeMutation = (state: WithSettings) => state.settings.income
export const selectIncomeOverAllocated = (state: WithSettings) => state.settings.incomeOverAllocated
export const selectTogglesPending = (state: WithSettings) => state.settings.togglesPending
export const selectImageMutation = (state: WithSettings) => state.settings.image
