import { createSlice } from '@reduxjs/toolkit'

function readSavedSession() {
  try {
    return JSON.parse(localStorage.getItem('teamflow-session'))
  } catch {
    return null
  }
}

const savedSession = readSavedSession()

const authSlice = createSlice({
  name: 'auth',
  initialState: { user: savedSession?.user || null, token: savedSession?.token || null },
  reducers: {
    setCredentials(state, action) {
      state.user = action.payload.user
      state.token = action.payload.token
      localStorage.setItem('teamflow-session', JSON.stringify(action.payload))
    },
    logout(state) {
      state.user = null
      state.token = null
      localStorage.removeItem('teamflow-session')
    },
  },
})

export const { logout, setCredentials } = authSlice.actions
export default authSlice.reducer
