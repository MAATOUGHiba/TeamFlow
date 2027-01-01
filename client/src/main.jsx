import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider, useDispatch } from 'react-redux'
import { logout } from './features/auth/authSlice.js'
import store from './store.js'
import './index.css'
import App from './App.jsx'

function SessionEvents() {
  const dispatch = useDispatch()

  useEffect(() => {
    function handleUnauthorized() {
      dispatch(logout())
    }

    window.addEventListener('teamflow:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('teamflow:unauthorized', handleUnauthorized)
  }, [dispatch])

  return <App />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <SessionEvents />
    </Provider>
  </StrictMode>,
)
