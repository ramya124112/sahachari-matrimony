import { useState } from 'react'
import { Heart, Search as SearchIcon, Filter, MapPin } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const Search = () => {
  const { user } = useAuth()
  const [filters, setFilters] = useState({
    religion: '',
    caste: '',
    gender: '',
    maritalStatus: '',
    state: '',
    district: '',
    page: 1,
    limit: 20,
  })
  const [results, setResults] = useState([])
  const [meta, setMeta] = useState(null)
  const [showFilters, setShowFilters] = useState(true)
  const [loading, setLoading] = useState(false)

  const religions = ['Hindu', 'Muslim', 'Christian', 'Sikh', 'Buddhist', 'Jain', 'Other']
  const castes = ['Brahmin', 'Kshatriya', 'Vaishya', 'Shudra', 'Other']
  const states = ['Andhra Pradesh', 'Karnataka', 'Kerala', 'Tamil Nadu', 'Telangana', 'Maharashtra', 'Uttar Pradesh', 'Bihar', 'West Bengal', 'Other']
  const maritalStatuses = [
    { value: 'never_married', label: 'Never Married' },
    { value: 'divorced', label: 'Divorced' },
    { value: 'widowed', label: 'Widowed' },
    { value: 'separated', label: 'Separated' }
  ]

  const handleSearch = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value && key !== 'page' && key !== 'limit') params.append(key, String(value))
      })
      const { data } = await api.get(`/search/profiles?${params.toString()}`)
      setResults(data.data || [])
      setMeta(data.meta || null)
    } catch (error) {
      console.error('Search failed', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSendInterest = async (receiverId) => {
    try {
      await api.post('/interests', { receiverId })
      alert('Interest sent successfully')
    } catch (error) {
      console.error('Failed to send interest', error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Find Your Match</h1>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center space-x-2 bg-white px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50"
          >
            <Filter className="h-4 w-4" />
            <span>{showFilters ? 'Hide Filters' : 'Show Filters'}</span>
          </button>
        </div>

        {showFilters && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <form onSubmit={handleSearch}>
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Mandatory Filters</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Religion *</label>
                    <select
                      name="religion"
                      value={filters.religion}
                      onChange={(e) => setFilters({ ...filters, religion: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">Select Religion</option>
                      {religions.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Caste / Community *</label>
                    <select
                      name="caste"
                      value={filters.caste}
                      onChange={(e) => setFilters({ ...filters, caste: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">Select Caste</option>
                      {castes.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Gender *</label>
                    <select
                      name="gender"
                      value={filters.gender}
                      onChange={(e) => setFilters({ ...filters, gender: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Marital Status *</label>
                    <select
                      name="maritalStatus"
                      value={filters.maritalStatus}
                      onChange={(e) => setFilters({ ...filters, maritalStatus: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">Select Status</option>
                      {maritalStatuses.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Optional Filters</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                    <select
                      name="state"
                      value={filters.state}
                      onChange={(e) => setFilters({ ...filters, state: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">All States</option>
                      {states.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">District</label>
                    <input
                      type="text"
                      name="district"
                      value={filters.district}
                      onChange={(e) => setFilters({ ...filters, district: e.target.value })}
                      placeholder="Enter district"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700 transition disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <SearchIcon className="h-5 w-5" />
                <span>{loading ? 'Searching...' : 'Search Matches'}</span>
              </button>
            </form>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.length > 0 ? (
            results.map(person => (
              <div key={person.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition">
                <div className="h-48 bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center">
                  <Heart className="h-24 w-24 text-white" />
                </div>
                <div className="p-4">
                  <h3 className="text-xl font-semibold text-gray-900">{person.user?.firstName} {person.user?.lastName}</h3>
                  <p className="text-gray-600 mt-1">{person.state}, {person.district}</p>
                  <p className="text-sm text-gray-500 mt-2">{person.religion} • {person.caste}</p>
                  <button 
                    onClick={() => handleSendInterest(person.user?.id)}
                    className="w-full mt-4 bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition"
                  >
                    Send Interest
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <Heart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">Use search filters to find compatible matches</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Search
