import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { User, Mail, Phone, Calendar, MapPin, Edit2, Save, Camera, BookOpen, Briefcase, Ruler, Heart } from 'lucide-react'
import api from '../services/api'

const Profile = () => {
  const { user, updateUser } = useAuth()
  const [editing, setEditing] = useState(false)
  const [activeTab, setActiveTab] = useState('personal')
  const [loading, setLoading] = useState(false)
  const [profile, setProfile] = useState({
    id: '',
    userId: '',
    religion: '',
    caste: '',
    state: '',
    district: '',
    village: '',
    motherTongue: '',
    heightCm: '',
    maritalStatus: '',
    education: '',
    occupation: '',
    annualIncome: '',
    lifestyle: '',
    aboutMe: '',
    visibility: 'public',
    status: 'active',
  })
  const [preferences, setPreferences] = useState({
    id: '',
    userId: '',
    religionIds: [],
    casteIds: [],
    ageMin: '',
    ageMax: '',
    gender: '',
    maritalStatusIds: [],
    education: '',
    occupation: '',
    annualIncomeMin: '',
    annualIncomeMax: '',
    heightMinCm: '',
    heightMaxCm: '',
    motherTongue: '',
    locationRadiusKm: '',
    lifestyle: '',
  })

  const religions = ['Hindu', 'Muslim', 'Christian', 'Sikh', 'Buddhist', 'Jain', 'Other']
  const castes = ['Brahmin', 'Kshatriya', 'Vaishya', 'Shudra', 'Other']
  const states = ['Andhra Pradesh', 'Karnataka', 'Kerala', 'Tamil Nadu', 'Telangana', 'Maharashtra', 'Uttar Pradesh', 'Bihar', 'West Bengal', 'Other']
  const motherTongues = ['Hindi', 'English', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Marathi', 'Bengali', 'Urdu', 'Other']
  const maritalStatuses = [
    { value: 'never_married', label: 'Never Married' },
    { value: 'divorced', label: 'Divorced' },
    { value: 'widowed', label: 'Widowed' },
    { value: 'separated', label: 'Separated' }
  ]

  useEffect(() => {
    let isMounted = true
    const load = async () => {
      try {
        const [profileRes, prefRes] = await Promise.all([
          api.get('/profiles/me'),
          api.get('/profiles/me/preferences').catch(() => ({ data: { data: null } }))
        ])
        if (!isMounted) return
        const p = profileRes.data.data || {}
        setProfile({
          id: p.id || '',
          userId: p.userId || user?.id || '',
          religion: p.religion || '',
          caste: p.caste || '',
          state: p.state || '',
          district: p.district || '',
          village: p.village || '',
          motherTongue: p.motherTongue || '',
          heightCm: p.heightCm ?? '',
          maritalStatus: p.maritalStatus || '',
          education: p.education || '',
          occupation: p.occupation || '',
          annualIncome: p.annualIncome ?? '',
          lifestyle: p.lifestyle || '',
          aboutMe: p.aboutMe || '',
          visibility: p.visibility || 'public',
          status: p.status || 'active',
        })
        const pref = prefRes.data.data || {}
        setPreferences({
          id: pref.id || '',
          userId: pref.userId || user?.id || '',
          religionIds: pref.religionIds || [],
          casteIds: pref.casteIds || [],
          ageMin: pref.ageMin ?? '',
          ageMax: pref.ageMax ?? '',
          gender: pref.gender || '',
          maritalStatusIds: pref.maritalStatusIds || [],
          education: pref.education || '',
          occupation: pref.occupation || '',
          annualIncomeMin: pref.annualIncomeMin ?? '',
          annualIncomeMax: pref.annualIncomeMax ?? '',
          heightMinCm: pref.heightMinCm ?? '',
          heightMaxCm: pref.heightMaxCm ?? '',
          motherTongue: pref.motherTongue || '',
          locationRadiusKm: pref.locationRadiusKm ?? '',
          lifestyle: pref.lifestyle || '',
        })
      } catch (error) {
        console.error('Failed to load profile', error)
      }
    }
    load()
    return () => { isMounted = false }
  }, [user])

  const handleChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value })
  }

  const handlePreferenceChange = (e) => {
    setPreferences({ ...preferences, [e.target.name]: e.target.value })
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      await api.put('/profiles/me', profile)
      await api.put('/profiles/me/preferences', preferences)
      setEditing(false)
    } catch (error) {
      console.error('Failed to update profile', error)
    } finally {
      setLoading(false)
    }
  }

  const displayName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : ''

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6 border-b border-gray-200 flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
            <button
              onClick={() => editing ? handleSave() : setEditing(true)}
              disabled={loading}
              className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition disabled:opacity-50"
            >
              {editing ? <Save className="h-4 w-4" /> : <Edit2 className="h-4 w-4" />}
              <span>{editing ? 'Save Profile' : 'Edit Profile'}</span>
            </button>
          </div>

          <div className="p-6">
            <div className="flex flex-col lg:flex-row gap-8">
              <div className="flex flex-col items-center">
                <div className="relative">
                  <img
                    src={profile.profilePhoto || 'https://via.placeholder.com/150'}
                    alt="Profile"
                    className="h-48 w-48 rounded-full object-cover border-4 border-primary-100"
                  />
                  {editing && (
                    <button className="absolute bottom-0 right-0 bg-primary-600 p-2 rounded-full text-white hover:bg-primary-700 transition">
                      <Camera className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-4 text-sm text-gray-500">Profile Photo</p>
                {user?.isVerified && (
                  <span className="mt-2 bg-green-100 text-green-600 px-3 py-1 rounded-full text-xs font-medium">
                    Verified Profile
                  </span>
                )}
                <p className="mt-2 text-sm text-gray-700 font-medium">{displayName}</p>
                <p className="text-xs text-gray-500">{user?.email}</p>
              </div>

              <div className="flex-1">
                <div className="flex border-b border-gray-200 mb-6">
                  <button
                    onClick={() => setActiveTab('personal')}
                    className={`px-4 py-2 font-medium ${activeTab === 'personal' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-600'}`}
                  >
                    Personal Details
                  </button>
                  <button
                    onClick={() => setActiveTab('preferences')}
                    className={`px-4 py-2 font-medium ${activeTab === 'preferences' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-600'}`}
                  >
                    Partner Preferences
                  </button>
                </div>

                {activeTab === 'personal' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                      <input
                        type="text"
                        value={user?.firstName || ''}
                        disabled
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                      <input
                        type="text"
                        value={user?.lastName || ''}
                        disabled
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Religion</label>
                      <select
                        name="religion"
                        value={profile.religion}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      >
                        <option value="">Select Religion</option>
                        {religions.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Caste / Community</label>
                      <select
                        name="caste"
                        value={profile.caste}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      >
                        <option value="">Select Caste</option>
                        {castes.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                      <select
                        name="state"
                        value={profile.state}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      >
                        <option value="">Select State</option>
                        {states.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">District</label>
                      <input
                        type="text"
                        name="district"
                        value={profile.district}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Village / Town</label>
                      <input
                        type="text"
                        name="village"
                        value={profile.village}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Mother Tongue</label>
                      <select
                        name="motherTongue"
                        value={profile.motherTongue}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      >
                        <option value="">Select Language</option>
                        {motherTongues.map(m => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Height (cm)</label>
                      <input
                        type="number"
                        name="heightCm"
                        value={profile.heightCm}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Marital Status</label>
                      <select
                        name="maritalStatus"
                        value={profile.maritalStatus}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      >
                        <option value="">Select Status</option>
                        {maritalStatuses.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Education</label>
                      <div className="relative">
                        <BookOpen className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          type="text"
                          name="education"
                          value={profile.education}
                          onChange={handleChange}
                          disabled={!editing}
                          placeholder="e.g., B.E., M.Sc."
                          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Occupation</label>
                      <div className="relative">
                        <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          type="text"
                          name="occupation"
                          value={profile.occupation}
                          onChange={handleChange}
                          disabled={!editing}
                          placeholder="Your profession"
                          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Annual Income (₹)</label>
                      <input
                        type="number"
                        name="annualIncome"
                        value={profile.annualIncome}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">About Me</label>
                      <textarea
                        name="aboutMe"
                        value={profile.aboutMe}
                        onChange={handleChange}
                        disabled={!editing}
                        rows="3"
                        placeholder="Tell us about yourself..."
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'preferences' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Religion</label>
                      <select
                        name="religionIds"
                        value={preferences.religionIds?.[0] || ''}
                        onChange={(e) => setPreferences({ ...preferences, religionIds: e.target.value ? [e.target.value] : [] })}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      >
                        <option value="">Any Religion</option>
                        {religions.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Caste</label>
                      <select
                        name="casteIds"
                        value={preferences.casteIds?.[0] || ''}
                        onChange={(e) => setPreferences({ ...preferences, casteIds: e.target.value ? [e.target.value] : [] })}
                        disabled={!editing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      >
                        <option value="">Any Caste</option>
                        {castes.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Age Range</label>
                      <div className="flex space-x-2">
                        <input
                          type="number"
                          name="ageMin"
                          value={preferences.ageMin}
                          onChange={handlePreferenceChange}
                          disabled={!editing}
                          placeholder="Min"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                        />
                        <input
                          type="number"
                          name="ageMax"
                          value={preferences.ageMax}
                          onChange={handlePreferenceChange}
                          disabled={!editing}
                          placeholder="Max"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Education</label>
                      <input
                        type="text"
                        name="education"
                        value={preferences.education}
                        onChange={handlePreferenceChange}
                        disabled={!editing}
                        placeholder="e.g., B.E., M.Sc."
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Occupation</label>
                      <input
                        type="text"
                        name="occupation"
                        value={preferences.occupation}
                        onChange={handlePreferenceChange}
                        disabled={!editing}
                        placeholder="Preferred profession"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Location</label>
                      <input
                        type="text"
                        name="locationRadiusKm"
                        value={preferences.locationRadiusKm}
                        onChange={handlePreferenceChange}
                        disabled={!editing}
                        placeholder="Preferred district or state"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile
