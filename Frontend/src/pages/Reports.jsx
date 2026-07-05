import { useState, useEffect } from 'react'
import { AlertTriangle } from 'lucide-react'
import api from '../services/api'

const Reports = () => {
  const [reports, setReports] = useState([])
  const [formData, setFormData] = useState({ reportedId: '', category: 'abuse', description: '' })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/reports')
        setReports(data.data || [])
      } catch (error) {
        console.error('Failed to load reports', error)
      }
    }
    load()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/reports', formData)
      alert('Report submitted successfully')
      setFormData({ reportedId: '', category: 'abuse', description: '' })
    } catch (error) {
      console.error('Failed to submit report', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
            <p className="text-gray-600">Report inappropriate behavior or suspicious profiles</p>
          </div>
          <div className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Reported User ID</label>
                <input
                  type="text"
                  value={formData.reportedId}
                  onChange={(e) => setFormData({ ...formData, reportedId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="Enter user ID"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="abuse">Abuse</option>
                  <option value="fake_profile">Fake Profile</option>
                  <option value="spam">Spam</option>
                  <option value="harassment">Harassment</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="Describe the issue..."
                />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-red-600 text-white py-2 rounded-lg font-semibold hover:bg-red-700 transition disabled:opacity-50">
                {loading ? 'Submitting...' : 'Submit Report'}
              </button>
            </form>

            <div className="mt-10">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Reports</h3>
              {reports.length === 0 ? (
                <p className="text-gray-500">No reports yet.</p>
              ) : (
                <div className="space-y-3">
                  {reports.map(report => (
                    <div key={report.id} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <AlertTriangle className="h-5 w-5 text-yellow-600" />
                            <div>
                            <p className="font-medium text-gray-900">{report.category}</p>
                            <p className="text-sm text-gray-600">{report.description}</p>
                            <p className="text-xs text-gray-500">{new Date(report.createdAt).toLocaleString()}</p>
                          </div>
                        </div>
                        <span className={`px-2 py-1 text-xs rounded-full ${report.status === 'resolved' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                          {report.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Reports
