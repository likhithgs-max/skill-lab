import { useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'
import './App.css'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { id: 'lost', label: 'Lost items', icon: 'search' },
  { id: 'found', label: 'Found items', icon: 'box' },
  { id: 'matching', label: 'Smart matches', icon: 'sparkles' },
  { id: 'saved', label: 'Saved items', icon: 'bookmark' },
]

function mapDatabaseItem(row) {
  const date = new Date(`${row.occurred_at}T00:00:00`)
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    type: row.type,
    category: row.category,
    location: row.location,
    date: Number.isNaN(date.getTime()) ? row.occurred_at : date.toLocaleDateString(),
    description: row.description,
    image: row.image_url,
    tags: row.tags || [],
    recovered: row.recovered,
  }
}

function Icon({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5M3 8v9l9 5 9-5V8M12 13v9" /></>,
    sparkles: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z" /></>,
    bookmark: <><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    heart: <path d="M20.8 8.6c0 5.1-8.8 10.1-8.8 10.1S3.2 13.7 3.2 8.6a4.6 4.6 0 0 1 8.8-1.8 4.6 4.6 0 0 1 8.8 1.8Z" />,
    check: <path d="m5 12 4 4L19 6" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  }
  return <svg {...common}>{paths[name] || paths.sparkles}</svg>
}

function ItemCard({ item, saved, onSave, onOpen }) {
  return (
    <article className="item-card">
      <button className="item-photo" onClick={() => onOpen(item)} aria-label={`View ${item.title}`}>
        {item.image
          ? <img src={item.image} alt={item.title} onError={(event) => { event.currentTarget.style.display = 'none' }} />
          : <span className="item-photo-placeholder" aria-hidden="true"><Icon name="box" size={30} /></span>}
        <span className={`item-badge ${item.type}`}>{item.type === 'lost' ? 'Lost' : 'Found'}</span>
      </button>
      <div className="item-card-body">
        <div className="item-meta-row"><span>{item.category}</span><button className={`save-button ${saved ? 'is-saved' : ''}`} onClick={() => onSave(item.id)} aria-label={saved ? 'Remove from saved items' : 'Save item'}><Icon name="bookmark" size={18} /></button></div>
        <button className="item-title" onClick={() => onOpen(item)}>{item.title}</button>
        <p className="item-description">{item.description}</p>
        <div className="item-card-footer"><span><Icon name="pin" size={15} />{item.location}</span><span><Icon name="calendar" size={15} />{item.date}</span></div>
      </div>
    </article>
  )
}

function App() {
  const [items, setItems] = useState([])
  const [savedIds, setSavedIds] = useState([])
  const [page, setPage] = useState('home')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All categories')
  const [location, setLocation] = useState('All locations')
  const [selectedItem, setSelectedItem] = useState(null)
  const [notice, setNotice] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [authUser, setAuthUser] = useState(null)
  const [authBusy, setAuthBusy] = useState(false)
  const [reportBusy, setReportBusy] = useState(false)
  const [dataLoading, setDataLoading] = useState(isSupabaseConfigured)
  const [incomingClaims, setIncomingClaims] = useState([])
  const [claimedIds, setClaimedIds] = useState([])

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined

    let active = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error
      if (active) setAuthUser(data.session?.user ?? null)
    }).catch((error) => {
      console.error('Unable to restore the Supabase session.', error)
      if (active) setNotice('Could not restore your sign-in session. Please try signing in again.')
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setAuthUser(session?.user ?? null)
        if (!session?.user) {
          setSavedIds([])
          setIncomingClaims([])
          setClaimedIds([])
        }
      }
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined

    let active = true
    supabase.from('items').select('*').order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) throw error
        if (active) setItems(data.map(mapDatabaseItem))
      })
      .catch((error) => {
        console.error('Unable to load item reports from Supabase.', error)
        if (active) setNotice('Could not load campus reports from Supabase. Check your connection and database setup.')
      })
      .finally(() => { if (active) setDataLoading(false) })

    const channel = supabase.channel('campus-item-reports')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, (payload) => {
        if (!active) return
        if (payload.eventType === 'DELETE') {
          setItems((current) => current.filter((item) => item.id !== payload.old.id))
        } else {
          const updated = mapDatabaseItem(payload.new)
          setItems((current) => [updated, ...current.filter((item) => item.id !== updated.id)])
        }
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.error(`Supabase item updates subscription failed: ${status}`)
          if (active) setNotice('Live report updates are unavailable. Reload this page to refresh reports.')
        }
      })

    return () => {
      active = false
      channel.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !authUser) return undefined

    let active = true
    Promise.all([
      supabase.from('saved_items').select('item_id').eq('user_id', authUser.id),
      supabase.from('item_claims').select('item_id').eq('claimant_id', authUser.id),
      supabase.from('item_claims')
        .select('id,item_id,claimant_email,message,created_at,items!inner(title,owner_id)')
        .eq('items.owner_id', authUser.id)
        .order('created_at', { ascending: false }),
    ]).then(([savedResult, claimedResult, claimsResult]) => {
      for (const result of [savedResult, claimedResult, claimsResult]) {
        if (result.error) throw result.error
      }
      if (!active) return
      setSavedIds(savedResult.data.map((row) => row.item_id))
      setClaimedIds(claimedResult.data.map((row) => row.item_id))
      setIncomingClaims(claimsResult.data)
    }).catch((error) => {
      console.error('Unable to load your saved items or claims from Supabase.', error)
      if (active) setNotice('Your reports loaded, but saved items or claim requests could not be loaded.')
    })

    return () => { active = false }
  }, [authUser])

  const activeItems = useMemo(() => items.filter((item) => !item.recovered), [items])
  const categories = useMemo(() => ['All categories', ...new Set(items.map((item) => item.category))], [items])
  const locations = useMemo(() => ['All locations', ...new Set(items.map((item) => item.location.split(' · ')[0]))], [items])
  const filteredItems = useMemo(() => activeItems.filter((item) => {
    const text = `${item.title} ${item.description} ${item.category} ${item.location} ${item.tags?.join(' ')}`.toLowerCase()
    const typeMatches = page === 'lost' ? item.type === 'lost' : page === 'found' ? item.type === 'found' : true
    return typeMatches && text.includes(search.toLowerCase()) && (category === 'All categories' || item.category === category) && (location === 'All locations' || item.location.startsWith(location))
  }), [activeItems, category, location, page, search])

  function navigate(nextPage) {
    setPage(nextPage)
    setSearch('')
    setCategory('All categories')
    setLocation('All locations')
    setSelectedItem(null)
    setNotice('')
    setMobileMenu(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function getAuthErrorMessage(error) {
    const messages = {
      email_address_invalid: 'Enter a valid college email address.',
      email_not_confirmed: 'Email confirmation is enabled in Supabase. Disable Confirm email in Authentication settings to allow sign-in without verification.',
      invalid_credentials: 'That email and password combination was not recognized.',
      over_request_rate_limit: 'Too many attempts. Please wait a moment before trying again.',
      user_already_exists: 'An account already exists for this email. Try signing in instead.',
      weak_password: 'Choose a stronger password with at least 6 characters.',
    }

    return messages[error.code] || error.message || 'Authentication could not be completed. Check your details and try again.'
  }

  async function submitAuth(event) {
    event.preventDefault()
    setNotice('')
    setAuthBusy(true)

    const formData = new FormData(event.currentTarget)
    const email = formData.get('email').trim()
    const password = formData.get('password')

    try {
      if (!supabase) throw new Error('Supabase is not configured. Add the project URL and publishable key to .env.')

      if (page === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        })
        if (error) throw error
        if (!data.session) {
          setNotice('Account created, but Supabase is still requiring email confirmation. Disable Confirm email in Authentication settings, then sign in again.')
          return
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }

      navigate('dashboard')
    } catch (error) {
      console.error('Supabase authentication failed.', error)
      setNotice(getAuthErrorMessage(error))
    } finally {
      setAuthBusy(false)
    }
  }

  async function logout() {
    try {
      if (!supabase) throw new Error('Supabase is not configured.')
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      setAuthUser(null)
      setSavedIds([])
      setIncomingClaims([])
      setClaimedIds([])
      navigate('home')
    } catch (error) {
      console.error('Unable to sign out from Supabase.', error)
      setNotice('Could not sign out. Please try again.')
    }
  }

  async function toggleSaved(id) {
    if (!authUser) {
      navigate('login')
      setNotice('Sign in to save items to your account.')
      return
    }

    try {
      const result = savedIds.includes(id)
        ? await supabase.from('saved_items').delete().eq('user_id', authUser.id).eq('item_id', id)
        : await supabase.from('saved_items').insert({ user_id: authUser.id, item_id: id })
      if (result.error) throw result.error
      setSavedIds((current) => current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id])
      setNotice(savedIds.includes(id) ? 'Removed from your saved items.' : 'Saved to your account.')
    } catch (error) {
      console.error('Unable to update saved item in Supabase.', error)
      setNotice('Could not update your saved items. Please try again.')
    }
  }

  async function addItem(event) {
    event.preventDefault()
    if (!authUser) {
      navigate('login')
      setNotice('Sign in before publishing an item report.')
      return
    }

    const formData = new FormData(event.currentTarget)
    const type = page === 'report-found' ? 'found' : 'lost'
    const title = formData.get('title').trim()
    const description = formData.get('description').trim()
    const imageFile = formData.get('image')

    if (imageFile.size && !['image/jpeg', 'image/png', 'image/webp'].includes(imageFile.type)) {
      setNotice('Choose a JPEG, PNG, or WebP image.')
      return
    }

    if (imageFile.size > 5 * 1024 * 1024) {
      setNotice('Choose an image smaller than 5 MB.')
      return
    }

    let uploadedImagePath
    setReportBusy(true)
    try {
      let imageUrl = null
      if (imageFile.size) {
        const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[imageFile.type]
        const imagePath = `${authUser.id}/${crypto.randomUUID()}.${extension}`
        const { error: uploadError } = await supabase.storage.from('item-images').upload(imagePath, imageFile, {
          contentType: imageFile.type,
          upsert: false,
        })
        if (uploadError) throw uploadError
        uploadedImagePath = imagePath
        imageUrl = supabase.storage.from('item-images').getPublicUrl(imagePath).data.publicUrl
      }

      const { data, error } = await supabase.from('items').insert({
        owner_id: authUser.id,
        title,
        type,
        category: formData.get('category'),
        location: `${formData.get('location').trim()} · ${formData.get('spot').trim() || 'Campus'}`,
        occurred_at: formData.get('date'),
        description,
        image_url: imageUrl,
        tags: `${title} ${description}`.toLowerCase().split(/\W+/).filter(Boolean),
      }).select('*').single()
      if (error) throw error

      setItems((current) => [mapDatabaseItem(data), ...current])
      setNotice('Your report is now published for the campus community.')
      setPage('dashboard')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      console.error('Unable to publish item report to Supabase.', error)
      setNotice('Could not publish your report. Check your connection, image size, and Supabase setup, then try again.')
      if (uploadedImagePath) {
        const { error: cleanupError } = await supabase.storage.from('item-images').remove([uploadedImagePath])
        if (cleanupError) console.error('Unable to clean up the uploaded photo after report creation failed.', cleanupError)
      }
    } finally {
      setReportBusy(false)
    }
  }

  async function requestClaim(item, formData) {
    if (!authUser) {
      setSelectedItem(null)
      navigate('login')
      setNotice('Sign in before sending an item claim.')
      return
    }

    try {
      const { error } = await supabase.from('item_claims').insert({
        item_id: item.id,
        claimant_id: authUser.id,
        claimant_email: formData.get('email').trim(),
        message: formData.get('message').trim(),
      })
      if (error) throw error
      setClaimedIds((current) => [...current, item.id])
      setSelectedItem(null)
      setNotice('Your claim was sent to the student who reported this item.')
    } catch (error) {
      console.error('Unable to submit item claim to Supabase.', error)
      setNotice(error.code === '23505' ? 'You have already sent a claim for this item.' : 'Could not send your claim. Please check the form and try again.')
    }
  }

  async function markRecovered(id) {
    if (!authUser) {
      navigate('login')
      setNotice('Sign in to update your item reports.')
      return
    }

    try {
      const { data, error } = await supabase.from('items').update({ recovered: true })
        .eq('id', id).eq('owner_id', authUser.id).select('*').single()
      if (error) throw error
      setItems((current) => current.map((item) => item.id === id ? mapDatabaseItem(data) : item))
      setNotice('Marked as recovered. It is now in your recovered items.')
    } catch (error) {
      console.error('Unable to update recovered item in Supabase.', error)
      setNotice('Could not update this report. Only the student who posted it can mark it recovered.')
    }
  }

  function matchesFor(item) {
    const stopWords = new Set(['about', 'after', 'again', 'also', 'and', 'are', 'around', 'because', 'beside', 'could', 'found', 'from', 'have', 'inside', 'into', 'near', 'only', 'some', 'that', 'the', 'their', 'there', 'this', 'with', 'would', 'your'])
    const wordsFor = (entry) => new Set(`${entry.title} ${entry.description} ${entry.category} ${entry.location} ${entry.tags?.join(' ')}`.toLowerCase().split(/\W+/).filter((word) => word.length > 2 && !stopWords.has(word)).map((word) => word.endsWith('s') ? word.slice(0, -1) : word))
    const sourceWords = wordsFor(item)
    const sourceArea = item.location.split(' · ')[0].toLowerCase()

    return activeItems.flatMap((other) => {
      if (other.id === item.id || other.type === item.type) return []
      const otherWords = wordsFor(other)
      const sharedWords = [...sourceWords].filter((word) => otherWords.has(word))
      const sameCategory = item.category === other.category
      const sameArea = sourceArea === other.location.split(' · ')[0].toLowerCase()
      if (!sharedWords.length && !sameCategory && !sameArea) return []
      const score = Math.min(98, 42 + Math.min(sharedWords.length, 3) * 13 + (sameCategory ? 20 : 0) + (sameArea ? 18 : 0))
      return [{ item: other, score }]
    }).sort((a, b) => b.score - a.score)
  }

  function Header() {
    return (
      <header className="topbar">
        <button className="brand" onClick={() => navigate('home')} aria-label="CampusFind home"><span className="brand-symbol"><Icon name="search" size={19} /></span><span>Campus<span className="brand-accent">Find</span></span></button>
        <nav className={`top-nav ${mobileMenu ? 'open' : ''}`} aria-label="Main navigation">
          <button className={page === 'home' ? 'active' : ''} onClick={() => navigate('home')}>Home</button>
          <button className={page === 'lost' || page === 'found' ? 'active' : ''} onClick={() => navigate('lost')}>Browse items</button>
          <button className={page === 'matching' ? 'active' : ''} onClick={() => navigate('matching')}>Smart matches</button>
        </nav>
        <div className="top-actions"><button className="text-button" onClick={() => authUser ? logout() : navigate('login')}>{authUser ? 'Sign out' : 'Sign in'}</button><button className="button button-primary top-report" onClick={() => navigate('report-lost')}><Icon name="plus" size={17} /> Report an item</button></div>
        <button className="mobile-menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label={mobileMenu ? 'Close menu' : 'Open menu'}><Icon name={mobileMenu ? 'close' : 'menu'} /></button>
      </header>
    )
  }

  function Sidebar() {
    return (
      <aside className="sidebar">
        <span className="sidebar-label">YOUR CAMPUS</span>
        {navItems.map((item) => <button key={item.id} className={`side-link ${page === item.id ? 'selected' : ''}`} onClick={() => navigate(item.id)}><Icon name={item.icon} size={19} />{item.label}{item.id === 'saved' && savedIds.length > 0 && <span className="side-count">{savedIds.length}</span>}</button>)}
        <span className="sidebar-label sidebar-label-spaced">CONTRIBUTE</span>
        <button className={`side-link ${page === 'report-lost' ? 'selected' : ''}`} onClick={() => navigate('report-lost')}><Icon name="search" size={19} />Report lost item</button>
        <button className={`side-link ${page === 'report-found' ? 'selected' : ''}`} onClick={() => navigate('report-found')}><Icon name="plus" size={19} />Report found item</button>
        <div className="sidebar-help"><div className="help-icon"><Icon name="shield" size={19} /></div><strong>Keep it safe</strong><p>Meet in a public campus place to return an item.</p><button onClick={() => setNotice('Choose a staffed campus location such as the library desk or student services office for item handovers.')}>Safety tips <Icon name="arrow" size={14} /></button></div>
        <button className="profile-link" onClick={() => authUser ? logout() : navigate('login')}><span className="avatar">{authUser ? (authUser.email?.[0] || 'S').toUpperCase() : 'S'}</span><span><strong>{authUser?.displayName || authUser?.email || 'Student portal'}</strong><small>{authUser ? 'Sign out of your account' : 'Sign in to your account'}</small></span><Icon name={authUser ? 'logout' : 'chevron'} size={17} /></button>
      </aside>
    )
  }

  function Filters() {
    return <div className="filter-row">
      <label className="search-field"><Icon name="search" size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by item, keyword or description..." aria-label="Search items" /></label>
      <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">{categories.map((entry) => <option key={entry}>{entry}</option>)}</select>
      <select value={location} onChange={(event) => setLocation(event.target.value)} aria-label="Filter by location">{locations.map((entry) => <option key={entry}>{entry}</option>)}</select>
    </div>
  }

  function ListingGrid({ list = filteredItems }) {
    if (dataLoading) return <div className="empty-state"><span className="empty-icon"><Icon name="search" size={25} /></span><h3>Loading campus reports</h3><p>Connecting to Supabase…</p></div>
    return list.length ? <div className="items-grid">{list.map((item) => <ItemCard key={item.id} item={item} saved={savedIds.includes(item.id)} onSave={toggleSaved} onOpen={setSelectedItem} />)}</div> : <div className="empty-state"><span className="empty-icon"><Icon name="search" size={25} /></span><h3>No items found</h3><p>Try a different search or clear one of your filters.</p><button className="button button-outline" onClick={() => { setSearch(''); setCategory('All categories'); setLocation('All locations') }}>Clear filters</button></div>
  }

  function PageHeader({ eyebrow, title, description, action }) {
    return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>
  }

  function HomePage() {
    const recent = activeItems.slice(0, 3)
    return <>
      <section className="hero-panel">
        <div className="hero-copy"><span className="hero-pill"><span className="live-dot" /> YOUR CAMPUS, CONNECTED</span><h1>Lost something?<br /><em>Let’s find it.</em></h1><p>A little help from your campus community can bring your belongings back where they belong.</p>
          <form className="hero-search" onSubmit={(event) => { event.preventDefault(); setCategory('All categories'); setLocation('All locations'); setPage('lost'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Icon name="search" size={20} /><input aria-label="Search for an item" placeholder="Try “blue water bottle”" value={search} onChange={(event) => setSearch(event.target.value)} /><button className="button button-primary">Search <Icon name="arrow" size={16} /></button></form>
          <div className="hero-shortcuts"><button onClick={() => navigate('report-lost')}><span className="shortcut-icon"><Icon name="search" size={18} /></span><span><strong>I lost something</strong><small>Post a lost item</small></span><Icon name="chevron" size={17} /></button><button onClick={() => navigate('report-found')}><span className="shortcut-icon mint"><Icon name="plus" size={18} /></span><span><strong>I found something</strong><small>Help someone find it</small></span><Icon name="chevron" size={17} /></button></div>
        </div>
        <div className="hero-art" aria-hidden="true"><div className="hero-art-halo"></div><div className="hero-photo"><img src="/images/campus-college.png" alt="" /><div className="floating-note"><span className="note-icon"><Icon name="heart" size={17} /></span><span><strong>Good things find their way back.</strong><small>Powered by your community</small></span></div><div className="floating-count"><strong>{activeItems.length}</strong><span>active reports</span></div></div></div>
      </section>
      <div className="stat-strip"><div><span className="stat-icon blue"><Icon name="search" size={19} /></span><span><strong>{items.filter((item) => item.type === 'lost' && !item.recovered).length}</strong><small>Lost reports</small></span></div><div><span className="stat-icon green"><Icon name="box" size={19} /></span><span><strong>{items.filter((item) => item.type === 'found' && !item.recovered).length}</strong><small>Found items</small></span></div><div><span className="stat-icon peach"><Icon name="heart" size={19} /></span><span><strong>{items.filter((item) => item.recovered).length + 128}</strong><small>Items reunited</small></span></div><div className="stat-note"><span className="live-dot" /> A kinder campus starts with us</div></div>
      <section className="home-listings"><div className="section-title"><div><span className="eyebrow">FRESH ON CAMPUS</span><h2>Recently reported</h2></div><button className="inline-link" onClick={() => navigate('lost')}>Browse all items <Icon name="arrow" size={16} /></button></div><div className="items-grid home-cards">{recent.map((item) => <ItemCard key={item.id} item={item} saved={savedIds.includes(item.id)} onSave={toggleSaved} onOpen={setSelectedItem} />)}</div><div className="home-footer-callout"><span className="callout-icon"><Icon name="sparkles" size={22} /></span><div><strong>Could your lost item be waiting here?</strong><p>Browse reports and find a possible match in seconds.</p></div><button className="button button-dark" onClick={() => navigate('matching')}>Find a match <Icon name="arrow" size={16} /></button></div></section>
      <section className="how-it-works"><div className="section-title"><div><span className="eyebrow">SIMPLE AS 1, 2, 3</span><h2>A small post can make someone’s day.</h2></div></div><div className="steps-grid">{[['01', 'Share the details', 'Add a photo, where it happened and a few helpful clues.'], ['02', 'Find a connection', 'Search listings or let smart matching point you in the right direction.'], ['03', 'Make the reunion', 'Connect safely and mark the item as back where it belongs.']].map(([number, title, body]) => <div className="step-card" key={number}><span>{number}</span><h3>{title}</h3><p>{body}</p></div>)}</div></section>
    </>
  }

  function DashboardPage() {
    if (!authUser) {
      return <div className="workspace-page">{PageHeader({ eyebrow: 'YOUR CAMPUS AT A GLANCE', title: 'Student dashboard', description: 'Sign in to manage your reports, saved items, and claim requests.', action: <button className="button button-primary" onClick={() => navigate('login')}>Sign in <Icon name="arrow" size={16} /></button> })}<div className="empty-state"><span className="empty-icon"><Icon name="user" size={25} /></span><h3>Your campus account</h3><p>Your dashboard is available after you sign in.</p><button className="button button-primary" onClick={() => navigate('login')}>Sign in</button></div></div>
    }

    const ownReports = items.filter((item) => item.ownerId === authUser.id)
    const lostCount = ownReports.filter((item) => item.type === 'lost' && !item.recovered).length
    const foundCount = ownReports.filter((item) => item.type === 'found' && !item.recovered).length
    const recovered = ownReports.filter((item) => item.recovered)
    return <div className="workspace-page">{PageHeader({ eyebrow: 'YOUR CAMPUS AT A GLANCE', title: 'Welcome back, student', description: 'Here’s what’s happening across your campus today.', action: <button className="button button-primary" onClick={() => navigate('report-lost')}><Icon name="plus" size={17} /> Post a report</button> })}
      {notice && <div className="notice-banner"><Icon name="check" size={18} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><Icon name="close" size={16} /></button></div>}
      <div className="dashboard-stats"><div><span className="stat-icon blue"><Icon name="search" size={19} /></span><span><strong>{lostCount}</strong><small>Active lost reports</small></span><button onClick={() => navigate('lost')}><Icon name="arrow" size={16} /></button></div><div><span className="stat-icon green"><Icon name="box" size={19} /></span><span><strong>{foundCount}</strong><small>Items waiting to be claimed</small></span><button onClick={() => navigate('found')}><Icon name="arrow" size={16} /></button></div><div><span className="stat-icon peach"><Icon name="heart" size={19} /></span><span><strong>{recovered.length}</strong><small>Successfully recovered</small></span></div><div><span className="stat-icon lavender"><Icon name="bookmark" size={19} /></span><span><strong>{savedIds.length}</strong><small>Saved for later</small></span><button onClick={() => navigate('saved')}><Icon name="arrow" size={16} /></button></div></div>
      <div className="dashboard-subhead"><div><span className="eyebrow">THE LATEST</span><h2>Recently reported</h2></div><button className="inline-link" onClick={() => navigate('lost')}>View all <Icon name="arrow" size={16} /></button></div>
      {ListingGrid({ list: activeItems.slice(0, 4) })}
      <div className="recovered-panel"><span className="stat-icon peach"><Icon name="heart" size={19} /></span><div><strong>Your recovered items</strong><p>{recovered.length ? recovered.map((item) => item.title).join(', ') : 'Items you mark as recovered will show up here.'}</p></div><button className="button button-outline" onClick={() => setNotice(recovered.length ? `Recovered: ${recovered.map((item) => item.title).join(', ')}` : 'No recovered items yet. Open an item report to mark an item recovered.')}>View history</button></div>
      <section className="claims-panel"><div className="dashboard-subhead"><div><span className="eyebrow">INBOX</span><h2>Claim requests</h2></div><span className="claim-count">{incomingClaims.length}</span></div>{incomingClaims.length ? <div className="claims-list">{incomingClaims.map((claim) => <article className="claim-row" key={claim.id}><div><strong>{claim.items?.title || 'Your reported item'}</strong><p>{claim.message}</p><small>{claim.claimant_email} · {new Date(claim.created_at).toLocaleDateString()}</small></div><a className="button button-outline" href={`mailto:${encodeURIComponent(claim.claimant_email)}?subject=${encodeURIComponent(`CampusFind claim: ${claim.items?.title || 'item'}`)}`}>Contact claimant <Icon name="mail" size={15} /></a></article>)}</div> : <p className="claims-empty">Claim requests for your found-item reports will appear here.</p>}</section>
    </div>
  }

  function BrowsePage() {
    const isLost = page === 'lost'
    return <div className="workspace-page">{PageHeader({ eyebrow: isLost ? 'LOOKING FOR SOMETHING?' : 'HELP IT FIND ITS WAY HOME', title: isLost ? 'Lost items' : 'Found items', description: isLost ? 'Browse lost belongings reported by your campus community.' : 'See what has been handed in around campus.', action: <button className="button button-primary" onClick={() => navigate(isLost ? 'report-lost' : 'report-found')}><Icon name="plus" size={17} /> Report {isLost ? 'lost' : 'found'} item</button> })}
      {notice && <div className="notice-banner"><Icon name="check" size={18} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><Icon name="close" size={16} /></button></div>}
      {Filters()}<div className="results-caption"><span><strong>{filteredItems.length}</strong> {isLost ? 'lost items' : 'found items'} listed</span><span>Recently reported first</span></div>{ListingGrid({})}
    </div>
  }

  function SavedPage() {
    const savedItems = items.filter((item) => savedIds.includes(item.id) && !item.recovered)
    if (!authUser) {
      return <div className="workspace-page">{PageHeader({ eyebrow: 'YOUR SHORTLIST', title: 'Saved items', description: 'Sign in to keep your saved reports with your account.' })}<div className="empty-state"><span className="empty-icon"><Icon name="bookmark" size={25} /></span><h3>Sign in to see saved items</h3><p>Your saved items are stored securely with your Supabase account.</p><button className="button button-primary" onClick={() => navigate('login')}>Sign in</button></div></div>
    }
    return <div className="workspace-page">{PageHeader({ eyebrow: 'YOUR SHORTLIST', title: 'Saved items', description: 'Keep an eye on reports you’d like to come back to.' })}{notice && <div className="notice-banner"><Icon name="check" size={18} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><Icon name="close" size={16} /></button></div>}<div className="results-caption"><span><strong>{savedItems.length}</strong> saved {savedItems.length === 1 ? 'item' : 'items'}</span></div>{ListingGrid({ list: savedItems })}</div>
  }

  function MatchingPage() {
    const sourceItems = activeItems.filter((item) => item.type === 'lost')
    return <div className="workspace-page">{PageHeader({ eyebrow: 'A LITTLE HELP FROM SMARTER SEARCH', title: 'Possible matches', description: 'We compare words in descriptions, categories and locations to surface reports worth a closer look.' })}<div className="match-explainer"><span className="match-sparkle"><Icon name="sparkles" size={21} /></span><span><strong>How matching works</strong><small>Shared keywords and campus locations help rank the most relevant reports. Suggestions are a starting point, not a guarantee.</small></span></div>
      {sourceItems.map((item) => { const matches = matchesFor(item).slice(0, 2); return <section className="match-group" key={item.id}><div className="match-source"><span className="item-badge lost">LOST REPORT</span><strong>{item.title}</strong><span><Icon name="pin" size={15} />{item.location}</span></div>{matches.length ? <div className="match-results">{matches.map(({ item: match, score }) => <button className="match-result" key={match.id} onClick={() => setSelectedItem(match)}>{match.image ? <img src={match.image} alt="" /> : <span className="match-image-placeholder" aria-hidden="true"><Icon name="box" size={20} /></span>}<span className="match-result-content"><span className="match-confidence"><Icon name="sparkles" size={14} />{score}% keyword match</span><strong>{match.title}</strong><small><Icon name="pin" size={14} />{match.location}</small></span><Icon name="chevron" size={18} /></button>)}</div> : <div className="no-match">No close matches yet. We’ll show new reports here as they come in.</div>}</section> })}
      {!sourceItems.length && <div className="empty-state"><span className="empty-icon"><Icon name="sparkles" size={25} /></span><h3>No lost reports to match yet</h3><p>Once a lost item is reported, potential matches will show up here.</p><button className="button button-primary" onClick={() => navigate('report-lost')}>Report a lost item</button></div>}
    </div>
  }

  function ReportPage() {
    const isFound = page === 'report-found'
    return <div className="workspace-page report-workspace">
      {PageHeader({ eyebrow: 'BE A GOOD CAMPUS NEIGHBOUR', title: isFound ? 'Report a found item' : 'Report a lost item', description: isFound ? 'A few details can help this item find its owner.' : 'Tell us what went missing and help your community keep an eye out.' })}
      <div className="report-layout">
        {authUser ? <form className="report-form" onSubmit={addItem}>
          <div className="form-grid">
            <label className="form-field full"><span>Item name <b>*</b></span><input name="title" required maxLength="100" placeholder="e.g. Blue water bottle" /></label>
            <label className="form-field"><span>Category <b>*</b></span><select name="category" required defaultValue=""><option value="" disabled>Choose a category</option>{['Electronics', 'Keys', 'Clothing', 'Bags', 'Personal items', 'Books & notes', 'Other'].map((value) => <option key={value}>{value}</option>)}</select></label>
            <label className="form-field"><span>{isFound ? 'Date found' : 'Date last seen'} <b>*</b></span><input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label>
            <label className="form-field"><span>Campus area <b>*</b></span><input name="location" required placeholder="e.g. North Library" /></label>
            <label className="form-field"><span>Specific spot</span><input name="spot" placeholder="e.g. Second floor study tables" /></label>
            <label className="form-field full"><span>Description <b>*</b></span><textarea name="description" rows="4" required maxLength="2000" placeholder="Colour, brand, distinguishing marks or anything that could help identify it..." /></label>
            <label className="form-field full"><span>Item photo <small>Optional, JPEG / PNG / WebP, max 5 MB</small></span><input name="image" type="file" accept="image/jpeg,image/png,image/webp" /><small className="field-hint">Photos are uploaded to your Supabase Storage bucket and displayed with the report.</small></label>
          </div>
          <div className="form-actions"><span><Icon name="shield" size={16} /> Your report is saved to the campus database.</span><button className="button button-primary" type="submit" disabled={reportBusy}>{reportBusy ? 'Publishing…' : 'Publish report'} {!reportBusy && <Icon name="arrow" size={16} />}</button></div>
        </form> : <div className="auth-required"><span className="aside-icon"><Icon name="user" size={21} /></span><h3>Sign in to post a report</h3><p>Your report will be connected to your student account so you can manage it and receive claim requests.</p><button className="button button-primary" onClick={() => navigate('login')}>Sign in to continue <Icon name="arrow" size={16} /></button></div>}
        <aside className="report-aside"><span className="aside-icon"><Icon name={isFound ? 'heart' : 'sparkles'} size={21} /></span><h3>{isFound ? 'You’re making a difference.' : 'A few details go a long way.'}</h3><p>{isFound ? 'A clear description makes it easier for the right person to recognise their item.' : 'Include unique details and where you last saw it. The more specific you are, the better the chance of a match.'}</p><ul><li><Icon name="check" size={15} /> Meet in a public campus location</li><li><Icon name="check" size={15} /> Keep personal details private</li><li><Icon name="check" size={15} /> Verify ownership before handover</li></ul></aside>
      </div>
    </div>
  }

  function AuthPage() {
    const register = page === 'register'
    return <div className="auth-page"><div className="auth-card"><span className="auth-mark"><Icon name="user" size={22} /></span><span className="eyebrow">CAMPUSFIND STUDENT PORTAL</span><h1>{register ? 'Create your account' : 'Welcome back'}</h1><p>{register ? 'Join your campus community and help belongings find their way home.' : 'Sign in with your college email to continue.'}</p><form onSubmit={submitAuth}><label className="form-field"><span>College email</span><input name="email" type="email" required placeholder="you@college.edu" autoComplete="email" /></label><label className="form-field"><span>Password</span><input name="password" type="password" required minLength="6" placeholder="At least 6 characters" autoComplete={register ? 'new-password' : 'current-password'} /></label><button className="button button-primary auth-submit" type="submit" disabled={!isSupabaseConfigured || authBusy}>{authBusy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <Icon name="arrow" size={16} /></button></form><div className="auth-security"><Icon name="shield" size={16} /> Account sign-in and data access are secured by Supabase.</div>{!isSupabaseConfigured && <div className="auth-config-warning">Supabase is not configured yet. Copy <code>.env.example</code> to <code>.env</code>, add your project URL and publishable key, then restart Vite.</div>}{notice && <div className="notice-banner auth-notice" role="alert">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><Icon name="close" size={16} /></button></div>}<div className="auth-switch">{register ? 'Already have an account?' : 'New to CampusFind?'} <button onClick={() => { setNotice(''); navigate(register ? 'login' : 'register') }}>{register ? 'Sign in' : 'Create an account'}</button></div><button className="back-home" onClick={() => navigate('home')}>← Back to campus home</button></div><div className="auth-note"><span className="live-dot" /> A safer way to bring campus belongings home</div></div>
  }

  function ItemDialog() {
    if (!selectedItem) return null
    const item = selectedItem
    const isOwner = authUser?.id === item.ownerId
    const hasClaimed = claimedIds.includes(item.id)
    return <div className="dialog-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSelectedItem(null) }}><section className="item-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><button className="dialog-close" onClick={() => setSelectedItem(null)} aria-label="Close details"><Icon name="close" /></button>{item.image ? <img className="dialog-photo" src={item.image} alt={item.title} /> : <div className="dialog-photo-placeholder" aria-hidden="true"><Icon name="box" size={48} /></div>}<div className="dialog-content"><span className={`item-badge ${item.type}`}>{item.type === 'lost' ? 'Lost item' : 'Found item'}</span><span className="dialog-category">{item.category}</span><h2 id="dialog-title">{item.title}</h2><p>{item.description}</p><div className="dialog-info"><span><Icon name="pin" size={17} />{item.location}</span><span><Icon name="calendar" size={17} />{item.date}</span></div><div className="dialog-actions"><button className="button button-outline" onClick={() => toggleSaved(item.id)}><Icon name="bookmark" size={17} />{savedIds.includes(item.id) ? 'Saved' : 'Save item'}</button>{item.type === 'lost' && <button className="button button-outline" onClick={() => { setSelectedItem(null); navigate('found') }}>Browse found items <Icon name="arrow" size={16} /></button>}{isOwner && !item.recovered && <button className="button button-primary" onClick={() => { markRecovered(item.id); setSelectedItem(null) }}>Mark recovered <Icon name="check" size={16} /></button>}</div>{item.type === 'found' && !isOwner && (hasClaimed ? <div className="notice-banner"><Icon name="check" size={17} />Your claim was sent to the student who reported this item.</div> : authUser ? <form className="claim-form" onSubmit={(event) => { event.preventDefault(); requestClaim(item, new FormData(event.currentTarget)) }}><h3>Claim this item</h3><p>Share a contact email and enough detail for the reporter to confirm it belongs to you.</p><label className="form-field"><span>Contact email</span><input name="email" type="email" required defaultValue={authUser.email || ''} maxLength="254" /></label><label className="form-field"><span>How can you identify it?</span><textarea name="message" rows="3" required minLength="4" maxLength="1000" placeholder="Describe a detail that is not already in the listing." /></label><button className="button button-primary" type="submit">Send claim <Icon name="arrow" size={16} /></button></form> : <button className="button button-primary claim-signin" onClick={() => { setSelectedItem(null); navigate('login'); setNotice('Sign in before sending an item claim.') }}>Sign in to claim this item <Icon name="arrow" size={16} /></button>)}</div></section></div>
  }

  let content
  if (page === 'home') content = HomePage()
  else if (page === 'dashboard') content = DashboardPage()
  else if (page === 'lost' || page === 'found') content = BrowsePage()
  else if (page === 'saved') content = SavedPage()
  else if (page === 'matching') content = MatchingPage()
  else if (page === 'report-lost' || page === 'report-found') content = ReportPage()
  else content = AuthPage()

  return <div className="app-shell">{Header()}{page === 'login' || page === 'register' ? content : <><div className="app-layout">{Sidebar()}<main className={`main-content ${page === 'home' ? 'home-content' : ''}`}>{!isSupabaseConfigured && <div className="setup-banner"><Icon name="shield" size={17} /> Supabase is not configured. Reports and accounts are unavailable until the project URL and publishable key are set.<button onClick={() => setNotice('Copy .env.example to .env, add your Supabase project URL and publishable key, then restart Vite.')}>Setup</button></div>}{notice && <div className="notice-banner global-notice" role="status"><Icon name="check" size={18} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><Icon name="close" size={16} /></button></div>}{content}</main></div><footer className="site-footer"><button className="footer-brand" onClick={() => navigate('home')}><span className="brand-symbol"><Icon name="search" size={17} /></span>Campus<span className="brand-accent">Find</span></button><span>Made for campus, powered by community.</span><button onClick={() => setNotice('For a safe return, choose a staffed, public campus location and verify ownership before handing over an item.')}>Safety guidelines</button></footer></>}{ItemDialog()}</div>
}

export default App
