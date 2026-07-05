import { useState, useEffect } from 'react'
import { Heart, MessageCircle, Users, Check, X, Send } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api'

const Matches = () => {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('received')
  const [receivedRequests, setReceivedRequests] = useState([])
  const [sentRequests, setSentRequests] = useState([])
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const { data } = await api.get('/interests')
        const interests = data.data || {}
        setReceivedRequests((interests.received || []).map(item => ({
          id: item.id,
          name: `${item.sender?.firstName || ''} ${item.sender?.lastName || ''}`.trim(),
          status: item.status,
          senderId: item.senderId,
        })))
        setSentRequests((interests.sent || []).map(item => ({
          id: item.id,
          name: `${item.receiver?.firstName || ''} ${item.receiver?.lastName || ''}`.trim(),
          status: item.status,
          receiverId: item.receiverId,
        })))
      } catch (error) {
        console.error('Failed to load interests', error)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  useEffect(() => {
    const loadConversations = async () => {
      try {
        const { data } = await api.get('/chat/conversations')
        const chats = data.data || []
        setConversations(chats.map(chat => {
          const other = chat.members?.find(m => m.user?.id !== undefined) || {}
          return {
            id: chat.id,
            name: `${other.user?.firstName || ''} ${other.user?.lastName || ''}`.trim(),
            location: '',
            last_message: chat.messages?.[0]?.content || '',
          }
        }))
      } catch (error) {
        console.error('Failed to load conversations', error)
      }
    }
    loadConversations()
  }, [])

  const handleAccept = async (id) => {
    try {
      await api.put(`/interests/${id}/accept`)
      setReceivedRequests(receivedRequests.map(r => r.id === id ? { ...r, status: 'accepted' } : r))
    } catch (error) {
      console.error('Failed to accept interest', error)
    }
  }

  const handleReject = async (id) => {
    try {
      await api.put(`/interests/${id}/reject`)
      setReceivedRequests(receivedRequests.map(r => r.id === id ? { ...r, status: 'rejected' } : r))
    } catch (error) {
      console.error('Failed to reject interest', error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md">
          <div className="border-b border-gray-200">
            <div className="flex">
              <button
                onClick={() => setActiveTab('received')}
                className={`flex-1 px-6 py-4 text-center font-medium ${activeTab === 'received' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Received ({receivedRequests.length})
              </button>
              <button
                onClick={() => setActiveTab('sent')}
                className={`flex-1 px-6 py-4 text-center font-medium ${activeTab === 'sent' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Sent ({sentRequests.length})
              </button>
              <button
                onClick={() => setActiveTab('conversations')}
                className={`flex-1 px-6 py-4 text-center font-medium ${activeTab === 'conversations' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Conversations ({conversations.length})
              </button>
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'received' && (
              <div className="space-y-4">
                {receivedRequests.length > 0 ? (
                  receivedRequests.map(req => (
                    <div key={req.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="h-16 w-16 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center">
                          <Users className="h-8 w-8 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{req.name}</h3>
                          <span className={`text-xs px-2 py-1 rounded-full ${req.status === 'accepted' ? 'bg-green-100 text-green-600' : req.status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'}`}>
                            {req.status}
                          </span>
                        </div>
                      </div>
                      {req.status === 'pending' && (
                        <div className="flex space-x-2">
                          <button onClick={() => handleAccept(req.id)} className="p-2 bg-green-100 text-green-600 rounded-full hover:bg-green-200 transition">
                            <Check className="h-5 w-5" />
                          </button>
                          <button onClick={() => handleReject(req.id)} className="p-2 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition">
                            <X className="h-5 w-5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <Heart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No received requests</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'sent' && (
              <div className="space-y-4">
                {sentRequests.length > 0 ? (
                  sentRequests.map(req => (
                    <div key={req.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="h-16 w-16 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center">
                          <Users className="h-8 w-8 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{req.name}</h3>
                          <span className={`text-xs px-2 py-1 rounded-full ${req.status === 'accepted' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                            {req.status === 'accepted' ? 'Accepted (Mutual)' : 'Pending'}
                          </span>
                        </div>
                      </div>
                      {req.status === 'accepted' && (
                        <Link to={`/chat?startWith=${req.receiverId}`} state={{ startWith: req.receiverId }} className="flex items-center space-x-2 text-primary-600 hover:text-primary-700">
                          <MessageCircle className="h-5 w-5" />
                          <span>Chat</span>
                        </Link>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <Heart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No sent requests</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'conversations' && (
              <div className="space-y-4">
                {conversations.length > 0 ? (
                  conversations.map(conv => (
                    <div key={conv.id} className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                      <div className="h-16 w-16 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center mr-4">
                        <Users className="h-8 w-8 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{conv.name}</h3>
                        <p className="text-gray-600 text-sm">{conv.location}</p>
                        <p className="text-sm text-gray-500 mt-1">{conv.last_message}</p>
                      </div>
                      <button className="text-primary-600 hover:text-primary-700">
                        <Send className="h-5 w-5" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <MessageCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No conversations yet</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Matches