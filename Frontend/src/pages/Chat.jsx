import { useState, useEffect } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const Chat = () => {
  const { user } = useAuth()
  const location = useLocation()
  const [conversations, setConversations] = useState([])
  const [selectedChatId, setSelectedChatId] = useState(null)
  const [selectedReceiverId, setSelectedReceiverId] = useState(null)
  const [messages, setMessages] = useState([])
  const [messageText, setMessageText] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const loadConversations = async () => {
      try {
        const { data } = await api.get('/chat/conversations')
        const chats = data.data || []
        setConversations(chats)
        if (chats.length > 0 && !selectedChatId) {
          setSelectedChatId(chats[0].id)
        }
      } catch (error) {
        console.error('Failed to load conversations', error)
      }
    }
    loadConversations()
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const startWith = params.get('startWith')
    if (startWith) {
      setSelectedReceiverId(startWith)
      const existingChat = conversations.find(c => 
        c.members?.some(m => m.userId === startWith)
      )
      if (existingChat) {
        setSelectedChatId(existingChat.id)
      }
    }
  }, [location.search, conversations])

  useEffect(() => {
    const loadMessages = async () => {
      if (!selectedChatId) return
      try {
        const { data } = await api.get(`/chat/conversations/${selectedChatId}/messages`)
        setMessages(data.data || [])
      } catch (error) {
        console.error('Failed to load messages', error)
      }
    }
    loadMessages()
  }, [selectedChatId])

  const handleSendMessage = async () => {
    if (!messageText.trim()) return
    setLoading(true)
    try {
      if (selectedChatId) {
        const { data } = await api.post(`/chat/conversations/${selectedChatId}/messages`, { content: messageText })
        setMessages([...messages, data.data])
      } else if (selectedReceiverId) {
        const { data } = await api.post('/chat/messages', { receiverId: selectedReceiverId, content: messageText })
        const newChat = await api.get('/chat/conversations')
        setConversations(newChat.data.data || [])
        setSelectedChatId(data.data.chatId)
        setMessages([data.data])
      }
      setMessageText('')
    } catch (error) {
      console.error('Failed to send message', error)
    } finally {
      setLoading(false)
    }
  }

  const selectedChat = conversations.find(c => c.id === selectedChatId)

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md overflow-hidden" style={{ height: '600px' }}>
          <div className="flex h-full">
            <div className="w-1/3 border-r border-gray-200 overflow-y-auto">
              <div className="p-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Conversations</h2>
              </div>
              {conversations.length === 0 && (
                <div className="p-4 text-gray-500 text-center">No conversations yet</div>
              )}
              {conversations.map(conv => (
                <div
                  key={conv.id}
                  onClick={() => setSelectedChatId(conv.id)}
                  className={`p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 ${selectedChatId === conv.id ? 'bg-primary-50' : ''}`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="h-10 w-10 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center text-white font-semibold">
                      {conv.members?.[0]?.user?.firstName?.[0] || '?'}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {conv.members?.map(m => `${m.user?.firstName || ''} ${m.user?.lastName || ''}`.trim()).join(', ')}
                      </p>
                      <p className="text-sm text-gray-500 truncate">{conv.messages?.[0]?.content || 'Start chatting'}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="w-2/3 flex flex-col">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">
                  {selectedChat ? (selectedChat.members?.map(m => `${m.user?.firstName || ''} ${m.user?.lastName || ''}`.trim()).join(', ') || 'Chat') : 'Select a conversation'}
                </h3>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map(msg => (
                  <div key={msg.id} className={`flex ${msg.senderId === user?.id ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs px-4 py-2 rounded-lg ${msg.senderId === user?.id ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-900'}`}>
                      <p className="text-sm">{msg.content}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 border-t border-gray-200">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={loading || !messageText.trim()}
                    className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition disabled:opacity-50"
                  >
                    <Send className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Chat
