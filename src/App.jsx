import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

function App() {
  const [sightings, setSightings] = useState([])
  const [birdName, setBirdName] = useState('')
  const [spottedDate, setSpottedDate] = useState('')
  const [notes, setNotes] = useState('')
  const [photo, setPhoto] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [location, setLocation] = useState('')
  const [coordinates, setCoordinates] = useState('')
  const [locationResults, setLocationResults] = useState([])
  const [showLocationDropdown, setShowLocationDropdown] = useState(false)

  // Filter and sort sightings
  const filteredSightings = sightings
    .filter(s => s.bird_name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      if (sortOrder === 'newest') return new Date(b.spotted_date) - new Date(a.spotted_date)
      return new Date(a.spotted_date) - new Date(b.spotted_date)
    })

  async function fetchSightings() {
    const { data, error } = await supabase
      .from('sightings')
      .select('*')
      .order('spotted_date', { ascending: false })

    if (error) {
      console.log('Error:', error)
    } else {
      setSightings(data)
    }
  }

  useEffect(() => {
    fetchSightings()
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()

    if (!birdName) {
      alert('Please enter a bird name!')
      return
    }

    setLoading(true)
    let imageUrl = null

    if (photo) {
      const fileExt = photo.name.split('.').pop()
      const fileName = `${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase
        .storage
        .from('bird-photos')
        .upload(fileName, photo)

      if (uploadError) {
        console.log('Upload error:', uploadError)
        alert('Photo upload failed!')
        setLoading(false)
        return
      }

      const { data: urlData } = supabase
        .storage
        .from('bird-photos')
        .getPublicUrl(fileName)

      imageUrl = urlData.publicUrl
    }

    const { error } = await supabase
      .from('sightings')
      .insert([{
        bird_name: birdName,
        spotted_date: spottedDate,
        notes: notes,
        image_url: imageUrl,
        location: location || null,
        coordinates: coordinates || null
      }])

    if (error) {
      console.log('Error:', error)
      alert('Something went wrong!')
    } else {
      logEvent('sighting_added', birdName)
      setBirdName('')
      setSpottedDate('')
      setNotes('')
      setPhoto(null)
      setLocation('')
      setCoordinates('')
      setShowForm(false)
      fetchSightings()
    }

    setLoading(false)
  }

  // Log analytics events
  async function logEvent(eventType, eventData = '') {
    await supabase
      .from('events')
      .insert([{ event_type: eventType, event_data: eventData }])
  }

  // Delete a sighting
  async function handleDelete(sighting) {
    setDeleteTarget(sighting)
  }

  async function confirmDelete() {
    if (!deleteTarget) return

    const { error } = await supabase
      .from('sightings')
      .delete()
      .eq('id', deleteTarget.id)

    if (error) {
      console.log('Delete error:', error)
    } else {
      logEvent('sighting_deleted', deleteTarget.bird_name)
      fetchSightings()
    }

    setDeleteTarget(null)
  }

  // Location autocomplete using LocationIQ
  let locationTimer = null
  function handleLocationInput(value) {
    setLocation(value)
    setCoordinates('')

    if (locationTimer) clearTimeout(locationTimer)

    if (value.length < 3) {
      setLocationResults([])
      setShowLocationDropdown(false)
      return
    }

    locationTimer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://api.locationiq.com/v1/autocomplete?key=pk.3f39895add1e6d549a8c41abcada4488&q=${encodeURIComponent(value)}&limit=5&format=json`
        )
        const data = await res.json()
        if (Array.isArray(data)) {
          setLocationResults(data)
          setShowLocationDropdown(true)
        }
      } catch (err) {
        console.log('Location search error:', err)
      }
    }, 400)
  }

  function selectLocation(place) {
    setLocation(place.display_name)
    setCoordinates(`${place.lat},${place.lon}`)
    setLocationResults([])
    setShowLocationDropdown(false)
  }

  // Random rotation for scrapbook feel
  function getCardStyle(index) {
    const rotations = [-2, 1.5, -1, 2, -1.5, 0.8, -0.5, 1.8]
    const rotation = rotations[index % rotations.length]
    return {
      transform: `rotate(${rotation}deg)`,
    }
  }

  function formatDate(dateStr) {
    if (!dateStr) return ''
    const date = new Date(dateStr + 'T00:00:00')
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&family=Google+Sans+Display:wght@400;500;700&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Product+Sans:wght@400;700&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap');

        :root {
          --coral: #FF6B6B;
          --sunshine: #FFD93D;
          --sky: #6EC6FF;
          --mint: #4ECDC4;
          --grape: #A66CFF;
          --peach: #FFB084;
          --bg: #121218;
          --surface: #1E1E26;
          --surface-light: #2A2A34;
          --ink: #F0EEEE;
          --ink-muted: #9A9AAA;
          --border: #3A3A46;
          --tape: rgba(255, 255, 255, 0.08);
        }

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          background-color: var(--bg);
          background-image:
            radial-gradient(circle at 20% 50%, rgba(78, 205, 196, 0.05) 0%, transparent 50%),
            radial-gradient(circle at 80% 20%, rgba(255, 107, 107, 0.05) 0%, transparent 50%),
            radial-gradient(circle at 50% 80%, rgba(166, 108, 255, 0.05) 0%, transparent 50%);
          min-height: 100vh;
        }

        .app {
          max-width: 900px;
          margin: 0 auto;
          padding: 24px 16px 60px;
        }

        /* ---- HEADER ---- */
        .header {
          text-align: center;
          margin-bottom: 40px;
          position: relative;
        }

        .header h1 {
          font-family: 'Outfit', sans-serif;
          font-size: 52px;
          font-weight: 700;
          color: var(--ink);
          line-height: 1;
          letter-spacing: -0.02em;
        }

        .header h1 span {
          color: var(--coral);
        }

        .header .tagline {
          font-family: 'Outfit', sans-serif;
          font-size: 15px;
          font-weight: 400;
          color: var(--ink-muted);
          margin-top: 8px;
          letter-spacing: 0.02em;
        }

        /* ---- STATS BAR ---- */
        .stats-bar {
          display: flex;
          justify-content: center;
          gap: 12px;
          margin-bottom: 32px;
          flex-wrap: wrap;
        }

        .stat-chip {
          background: var(--surface);
          border: 2px dashed var(--border);
          border-radius: 20px;
          padding: 6px 16px;
          font-family: 'Outfit', sans-serif;
          font-size: 14px;
          font-weight: 500;
          color: var(--ink);
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .stat-chip .num {
          font-family: 'Outfit', sans-serif;
          font-size: 20px;
          font-weight: 700;
          color: var(--coral);
        }

        /* ---- LOG BUTTON ---- */
        .log-btn {
          display: block;
          margin: 0 auto 32px;
          background: var(--coral);
          color: white;
          border: none;
          border-radius: 40px;
          padding: 14px 36px;
          font-family: 'Outfit', sans-serif;
          font-size: 18px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 4px 4px 0 rgba(255, 107, 107, 0.3);
          letter-spacing: 0.02em;
        }

        .log-btn:hover {
          transform: translate(-2px, -2px);
          box-shadow: 6px 6px 0 rgba(255, 107, 107, 0.4);
        }

        .log-btn:active {
          transform: translate(2px, 2px);
          box-shadow: 2px 2px 0 rgba(255, 107, 107, 0.2);
        }

        /* ---- FORM OVERLAY ---- */
        .form-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(6px);
          z-index: 100;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .form-card {
          background: var(--surface);
          border: 2px solid var(--border);
          border-radius: 20px;
          padding: 32px 28px;
          width: 100%;
          max-width: 440px;
          position: relative;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
          animation: popIn 0.3s ease;
        }

        @keyframes popIn {
          from { transform: scale(0.9); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }

        .form-card h2 {
          font-family: 'Outfit', sans-serif;
          font-size: 28px;
          font-weight: 700;
          color: var(--ink);
          margin-bottom: 20px;
          text-align: center;
        }

        .form-close {
          position: absolute;
          top: 14px;
          right: 16px;
          background: none;
          border: none;
          font-size: 24px;
          cursor: pointer;
          color: var(--ink-muted);
          transition: color 0.15s;
        }

        .form-close:hover {
          color: var(--coral);
        }

        .field {
          margin-bottom: 16px;
        }

        .field label {
          display: block;
          font-family: 'Outfit', sans-serif;
          font-size: 13px;
          font-weight: 600;
          color: var(--ink-muted);
          margin-bottom: 5px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .field input[type="text"],
        .field input[type="date"],
        .field textarea {
          width: 100%;
          padding: 10px 14px;
          border: 2px solid var(--border);
          border-radius: 12px;
          font-family: 'Outfit', sans-serif;
          font-size: 15px;
          color: var(--ink);
          background: var(--surface-light);
          transition: border-color 0.15s;
          outline: none;
        }

        .field input:focus,
        .field textarea:focus {
          border-color: var(--sky);
        }

        .field textarea {
          resize: vertical;
          min-height: 70px;
        }

        .location-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: var(--surface-light);
          border: 2px solid var(--border);
          border-top: none;
          border-radius: 0 0 12px 12px;
          max-height: 180px;
          overflow-y: auto;
          z-index: 10;
        }

        .location-option {
          padding: 10px 14px;
          font-family: 'Outfit', sans-serif;
          font-size: 13px;
          color: var(--ink);
          cursor: pointer;
          transition: background 0.1s;
          line-height: 1.4;
          border-bottom: 1px solid var(--border);
        }

        .location-option:last-child {
          border-bottom: none;
        }

        .location-option:hover {
          background: rgba(110, 198, 255, 0.1);
        }

        .field input[type="file"] {
          font-family: 'Outfit', sans-serif;
          font-size: 13px;
          color: var(--ink-muted);
        }

        .submit-btn {
          width: 100%;
          background: var(--mint);
          color: var(--bg);
          border: 2px solid var(--mint);
          border-radius: 14px;
          padding: 12px;
          font-family: 'Outfit', sans-serif;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
          box-shadow: 0 4px 12px rgba(78, 205, 196, 0.3);
          margin-top: 4px;
        }

        .submit-btn:hover {
          background: var(--sunshine);
          border-color: var(--sunshine);
          box-shadow: 0 4px 16px rgba(255, 217, 61, 0.3);
        }

        .submit-btn:active {
          transform: translateY(1px);
          box-shadow: 0 2px 8px rgba(78, 205, 196, 0.2);
        }

        .submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        /* ---- BIRD CARDS GRID ---- */
        .search-bar {
          display: flex;
          gap: 10px;
          margin-bottom: 24px;
          max-width: 500px;
          margin-left: auto;
          margin-right: auto;
        }

        .search-input {
          flex: 1;
          padding: 10px 16px;
          border: 2px solid var(--border);
          border-radius: 14px;
          font-family: 'Outfit', sans-serif;
          font-size: 15px;
          color: var(--ink);
          background: var(--surface);
          outline: none;
          transition: border-color 0.15s;
        }

        .search-input:focus {
          border-color: var(--sky);
        }

        .search-input::placeholder {
          color: var(--ink-muted);
        }

        .sort-btn {
          padding: 10px 16px;
          border: 2px solid var(--border);
          border-radius: 14px;
          font-family: 'Outfit', sans-serif;
          font-size: 13px;
          font-weight: 600;
          color: var(--ink-muted);
          background: var(--surface);
          cursor: pointer;
          transition: all 0.15s;
          white-space: nowrap;
        }

        .sort-btn:hover {
          border-color: var(--grape);
          color: var(--ink);
        }

        .no-results {
          text-align: center;
          padding: 40px 20px;
          font-family: 'Outfit', sans-serif;
          color: var(--ink-muted);
          font-size: 15px;
        }

        .cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: 28px;
          padding: 8px;
        }

        .bird-card {
          background: var(--surface);
          border: 2px solid var(--border);
          border-radius: 16px;
          overflow: hidden;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          cursor: default;
          position: relative;
        }

        .bird-card:hover {
          transform: rotate(0deg) scale(1.03) !important;
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.4);
          z-index: 2;
          border-color: var(--ink-muted);
        }

        /* Tape decoration on cards */
        .bird-card::before {
          content: '';
          position: absolute;
          top: -6px;
          left: 50%;
          transform: translateX(-50%) rotate(-2deg);
          width: 60px;
          height: 22px;
          background: var(--tape);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 2px;
          z-index: 3;
        }

        .card-image-wrap {
          width: 100%;
          aspect-ratio: 4/3;
          overflow: hidden;
          background: linear-gradient(135deg, #1a1a22, #252530);
          display: flex;
          align-items: center;
          justify-content: center;
          border-bottom: 2px solid var(--border);
          position: relative;
        }

        .card-image-wrap img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .card-placeholder {
          font-size: 48px;
          opacity: 0.3;
        }

        .card-body {
          padding: 14px 16px 16px;
        }

        .card-bird-name {
          font-family: 'Outfit', sans-serif;
          font-size: 22px;
          font-weight: 700;
          color: var(--ink);
          line-height: 1.2;
        }

        .card-date {
          font-family: 'Outfit', sans-serif;
          font-size: 12px;
          font-weight: 500;
          color: var(--ink-muted);
          margin-top: 4px;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .card-notes {
          font-family: 'Outfit', sans-serif;
          font-size: 13px;
          color: var(--ink-muted);
          margin-top: 8px;
          line-height: 1.5;
          font-style: italic;
        }

        .card-delete {
          position: absolute;
          top: 10px;
          right: 10px;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          border: none;
          background: rgba(0, 0, 0, 0.6);
          color: #ff8888;
          font-size: 14px;
          cursor: pointer;
          opacity: 0;
          transition: opacity 0.15s, background 0.15s;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 4;
        }

        .bird-card:hover .card-delete {
          opacity: 1;
        }

        .card-delete:hover {
          background: var(--coral);
          color: white;
        }

        /* ---- DELETE MODAL ---- */
        .delete-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(6px);
          z-index: 200;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: fadeIn 0.15s ease;
        }

        .delete-modal {
          background: var(--surface);
          border: 2px solid var(--border);
          border-radius: 20px;
          padding: 28px 24px;
          width: 100%;
          max-width: 360px;
          text-align: center;
          animation: popIn 0.2s ease;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        }

        .delete-modal-emoji {
          font-size: 40px;
          margin-bottom: 12px;
        }

        .delete-modal h3 {
          font-family: 'Outfit', sans-serif;
          font-size: 20px;
          font-weight: 700;
          color: var(--ink);
          margin-bottom: 6px;
        }

        .delete-modal p {
          font-family: 'Outfit', sans-serif;
          font-size: 14px;
          color: var(--ink-muted);
          margin-bottom: 20px;
          line-height: 1.5;
        }

        .delete-modal-actions {
          display: flex;
          gap: 10px;
        }

        .delete-modal-actions button {
          flex: 1;
          padding: 10px;
          border-radius: 12px;
          font-family: 'Outfit', sans-serif;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
        }

        .btn-cancel {
          background: var(--surface-light);
          border: 2px solid var(--border);
          color: var(--ink);
        }

        .btn-cancel:hover {
          border-color: var(--ink-muted);
        }

        .btn-confirm-delete {
          background: var(--coral);
          border: 2px solid var(--coral);
          color: white;
        }

        .btn-confirm-delete:hover {
          background: #e55555;
          border-color: #e55555;
        }

        /* Color accent strips on cards */
        .bird-card:nth-child(5n+1) .card-body { border-top: 4px solid var(--coral); }
        .bird-card:nth-child(5n+2) .card-body { border-top: 4px solid var(--sunshine); }
        .bird-card:nth-child(5n+3) .card-body { border-top: 4px solid var(--sky); }
        .bird-card:nth-child(5n+4) .card-body { border-top: 4px solid var(--mint); }
        .bird-card:nth-child(5n+5) .card-body { border-top: 4px solid var(--grape); }

        /* ---- EMPTY STATE ---- */
        .empty-state {
          text-align: center;
          padding: 60px 20px;
        }

        .empty-state .empty-bird {
          font-size: 64px;
          margin-bottom: 12px;
        }

        .empty-state h3 {
          font-family: 'Outfit', sans-serif;
          font-size: 24px;
          font-weight: 700;
          color: var(--ink);
        }

        .empty-state p {
          font-family: 'Outfit', sans-serif;
          font-size: 14px;
          color: var(--ink-muted);
          margin-top: 6px;
        }

        /* ---- RESPONSIVE ---- */
        @media (max-width: 600px) {
          .header h1 { font-size: 42px; }
          .cards-grid {
            grid-template-columns: 1fr;
            gap: 24px;
          }
          .bird-card { transform: rotate(0deg) !important; }
          .form-card { padding: 24px 20px; }
        }
      `}</style>

      <div className="app">
        {/* Header */}
        <header className="header">
          <h1>Bird<span>Log</span></h1>
          <p className="tagline">your personal bird-watching journal</p>
        </header>

        {/* Stats */}
        {sightings.length > 0 && (
          <div className="stats-bar">
            <div className="stat-chip">
              <span className="num">{sightings.length}</span> sightings
            </div>
            <div className="stat-chip">
              <span className="num">{new Set(sightings.map(s => s.bird_name.toLowerCase())).size}</span> species
            </div>
            <div className="stat-chip">
              📸 <span className="num">{sightings.filter(s => s.image_url).length}</span> with photos
            </div>
          </div>
        )}

        {/* Log Button */}
        <button className="log-btn" onClick={() => setShowForm(true)}>
          + Log a Sighting
        </button>

        {/* Form Overlay */}
        {showForm && (
          <div className="form-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowForm(false) }}>
            <div className="form-card">
              <button className="form-close" onClick={() => setShowForm(false)}>✕</button>
              <h2>Spotted a bird!</h2>
              <form onSubmit={handleSubmit}>
                <div className="field">
                  <label>Bird Name *</label>
                  <input
                    type="text"
                    value={birdName}
                    onChange={(e) => setBirdName(e.target.value)}
                    placeholder="e.g. Indian Robin"
                  />
                </div>
                <div className="field">
                  <label>Date</label>
                  <input
                    type="date"
                    value={spottedDate}
                    onChange={(e) => setSpottedDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Notes</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Where did you see it? What was it doing?"
                  />
                </div>
                <div className="field" style={{ position: 'relative' }}>
                  <label>Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => handleLocationInput(e.target.value)}
                    placeholder="Start typing a place..."
                    autoComplete="off"
                  />
                  {showLocationDropdown && locationResults.length > 0 && (
                    <div className="location-dropdown">
                      {locationResults.map((place, i) => (
                        <div
                          key={i}
                          className="location-option"
                          onClick={() => selectLocation(place)}
                        >
                          📍 {place.display_name}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="field">
                  <label>Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setPhoto(e.target.files[0])}
                  />
                </div>
                <button type="submit" className="submit-btn" disabled={loading}>
                  {loading ? '✨ Logging...' : '🪶 Log Sighting'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Search + Sort */}
        {sightings.length > 0 && (
          <div className="search-bar">
            <input
              className="search-input"
              type="text"
              placeholder="🔍 Search birds..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              className="sort-btn"
              onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
            >
              {sortOrder === 'newest' ? '↓ Newest' : '↑ Oldest'}
            </button>
          </div>
        )}

        {/* Bird Cards */}
        {sightings.length === 0 ? (
          <div className="empty-state">
            <div className="empty-bird">🪹</div>
            <h3>No sightings yet!</h3>
            <p>Go outside, spot a bird, and log your first sighting.</p>
          </div>
        ) : filteredSightings.length === 0 ? (
          <div className="no-results">No birds matching "{searchQuery}" 🤔</div>
        ) : (
          <div className="cards-grid">
            {filteredSightings.map((s, index) => (
              <div className="bird-card" key={s.id} style={getCardStyle(index)}>
                <button className="card-delete" onClick={() => handleDelete(s)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                </button>
                <div className="card-image-wrap">
                  {s.image_url ? (
                    <img src={s.image_url} alt={s.bird_name} />
                  ) : (
                    <span className="card-placeholder">🐦</span>
                  )}
                </div>
                <div className="card-body">
                  <div className="card-bird-name">{s.bird_name}</div>
                  <div className="card-date">📅 {formatDate(s.spotted_date)}</div>
                  {s.location && <div className="card-date">📍 {s.location.split(',').slice(0, 3).join(',')}</div>}
                  {s.notes && <div className="card-notes">"{s.notes}"</div>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteTarget && (
          <div className="delete-overlay" onClick={(e) => { if (e.target === e.currentTarget) setDeleteTarget(null) }}>
            <div className="delete-modal">
              <div className="delete-modal-emoji">👋</div>
              <h3>Remove this sighting?</h3>
              <p>"{deleteTarget.bird_name}" will be removed from your log. This can't be undone.</p>
              <div className="delete-modal-actions">
                <button className="btn-cancel" onClick={() => setDeleteTarget(null)}>Keep it</button>
                <button className="btn-confirm-delete" onClick={confirmDelete}>Remove</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

export default App
