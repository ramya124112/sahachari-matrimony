import { useState, useEffect } from 'react'
import { Shield, X } from 'lucide-react'
import api from '../services/api'

const Blocks = () => {
  const [blocks, setBlocks] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const { data } = await api.get('/blocks')
        setBlocks(data.data || [])
      } catch (error) {
        console.error('Failed to load blocks', error)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleUnblock = async (id) => {
    try {
      await api.delete(`/blocks/${id}`)
      setBlocks(blocks.filter(b => b.id !== id))
    } catch (error) {
      console.error('Failed to unblock', error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900">Blocked Users</h1>
            <p className="text-gray-600">Manage users you have blocked</p>
          </div>
          <div className="p-6">
            {loading ? (
              <p className="text-gray-500">Loading...</p>
            ) : blocks.length === 0 ? (
              <div className="text-center py-12 text-gray-500">No blocked users.</div>
            ) : (
              <div className="space-y-3">
                {blocks.map(block => (
                  <div key={block.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="bg-primary-100 p-2 rounded-full">
                        <Shield className="h-5 w-5 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {block.blocked?.firstName} {block.blocked?.lastName}
                        </p>
                        <p className="text-sm text-gray-500">{block.reason || 'No reason provided'}</p>
                      </div>
                    </div>
                    <button onClick={() => handleUnblock(block.id)} className="text-red-600 hover:text-red-700 font-medium flex items-center space-x-1">
                      <X className="h-4 w-4" />
                      <span>Unblock</span>
                    </button>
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

export default Blocks
