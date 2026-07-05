import { useState, useEffect } from 'react'
import { Bell, Check } from 'lucide-react'
import api from '../services/api'

const Notifications = () => {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const { data } = await api.get('/notifications')
        setNotifications(data.data || [])
      } catch (error) {
        console.error('Failed to load notifications', error)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`)
      setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n))
    } catch (error) {
      console.error('Failed to mark notification read', error)
    }
  }

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all')
      setNotifications(notifications.map(n => ({ ...n, read: true })))
    } catch (error) {
      console.error('Failed to mark all notifications read', error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6 border-b border-gray-200 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
              <p className="text-gray-600">Stay updated with your matches and interests</p>
            </div>
            <button onClick={markAllRead} className="text-primary-600 hover:text-primary-700 font-medium flex items-center space-x-1">
              <Check className="h-4 w-4" />
              <span>Mark all read</span>
            </button>
          </div>
          <div className="p-6">
            {loading ? (
              <p className="text-gray-500">Loading...</p>
            ) : notifications.length === 0 ? (
              <div className="text-center py-12 text-gray-500">No notifications yet.</div>
            ) : (
              <div className="space-y-3">
                {notifications.map(notification => (
                  <div
                    key={notification.id}
                    className={`p-4 border rounded-lg ${notification.read ? 'bg-white border-gray-200' : 'bg-primary-50 border-primary-200'}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3">
                        <div className="bg-primary-100 p-2 rounded-full">
                          <Bell className="h-5 w-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{notification.title}</p>
                          <p className="text-sm text-gray-600">{notification.body}</p>
                          <p className="text-xs text-gray-500 mt-1">{new Date(notification.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                      {!notification.read && (
                        <button onClick={() => markRead(notification.id)} className="text-primary-600 hover:text-primary-700 text-sm">
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Notifications
