import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Briefcase, DollarSign, Calendar, SlidersHorizontal, ChevronDown, Check, X, Zap, Star } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import SavedSearchesWidget from '../../components/SavedSearchesWidget';

const CATEGORIES = [
  'All',
  'Technology',
  'Design',
  'Writing',
  'Marketing',
  'Finance',
  'Education',
  'Photography',
  'Video',
  'Music',
  'Translation',
  'Legal',
  'Other'
];

const GigFeed = () => {
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [budgetType, setBudgetType] = useState(''); // '' | 'fixed' | 'hourly'
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [sort, setSort] = useState('newest'); // newest | oldest | budget_high | budget_low | most_applied | relevance
  const [showFilters, setShowFilters] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Pagination States
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Proximity Search States
  const [radius, setRadius] = useState(''); // '' | '5' | '10' | '20' | '50' | '100'
  const [lat, setLat] = useState(null);
  const [lng, setLng] = useState(null);
  const [locLoading, setLocLoading] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fetch active gigs based on filters
  const fetchGigs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        sort,
        page,
        limit: 12,
      };

      if (selectedCategory && selectedCategory !== 'All') {
        params.category = selectedCategory;
      }
      if (budgetType) {
        params.budgetType = budgetType;
      }
      if (minBudget) {
        params.minBudget = minBudget;
      }
      if (maxBudget) {
        params.maxBudget = maxBudget;
      }
      if (skillFilter.trim()) {
        params.skill = skillFilter.trim();
      }
      if (search.trim()) {
        params.search = search.trim();
      }
      if (radius && lat && lng) {
        params.radius = radius;
        params.lat = lat;
        params.lng = lng;
      }

      const { data } = await api.get('/gigs', { params });
      setGigs(data.data.gigs || []);
      setTotalPages(data.data.pagination?.pages || 1);
    } catch (err) {
      toast.error('Failed to load gigs feed');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, budgetType, minBudget, maxBudget, skillFilter, sort, search, radius, lat, lng, page]);

  useEffect(() => {
    // Debounce search/fetching
    const handler = setTimeout(() => {
      fetchGigs();
    }, 300);
    return () => clearTimeout(handler);
  }, [fetchGigs]);

  // Reset page to 1 on filter changes
  useEffect(() => {
    setPage(1);
  }, [selectedCategory, budgetType, minBudget, maxBudget, skillFilter, sort, search, radius]);

  // Reset sort if search keyword is cleared
  useEffect(() => {
    if (!search && sort === 'relevance') {
      setSort('newest');
    }
  }, [search, sort]);

  // Geolocation Handler
  const getUserLocation = useCallback((targetRadius) => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      setRadius('');
      return;
    }
    
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude);
        setLng(position.coords.longitude);
        setRadius(targetRadius);
        setLocLoading(false);
        toast.success('Location obtained! NearSphere proximity filter active.');
      },
      (error) => {
        console.error('Error getting location:', error);
        toast.error('Could not get your location. Please check browser permissions.');
        setRadius('');
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const handleRadiusChange = (val) => {
    if (!val) {
      setRadius('');
      setLat(null);
      setLng(null);
      return;
    }
    if (!lat || !lng) {
      getUserLocation(val);
    } else {
      setRadius(val);
    }
  };

  const clearFilters = () => {
    setSelectedCategory('All');
    setBudgetType('');
    setMinBudget('');
    setMaxBudget('');
    setSkillFilter('');
    setSearch('');
    setSort('newest');
    setRadius('');
    setLat(null);
    setLng(null);
    setPage(1);
    toast.success('Filters cleared!');
  };

  // Re-apply bookmarked filters
  const applySavedSearch = (query) => {
    setSearch(query.search || '');
    setSelectedCategory(query.category || 'All');
    setBudgetType(query.budgetType || '');
    setMinBudget(query.minBudget || '');
    setMaxBudget(query.maxBudget || '');
    setSkillFilter(query.skillFilter || '');
    setSort(query.sort || 'newest');
    setPage(query.page || 1);
    if (query.radius && query.lat && query.lng) {
      setRadius(query.radius);
      setLat(query.lat);
      setLng(query.lng);
    } else {
      setRadius('');
      setLat(null);
      setLng(null);
    }
  };

  // Pre-formatted query object to send to the SavedSearch bookmark widget
  const currentFilters = {
    search,
    category: selectedCategory,
    budgetType,
    minBudget,
    maxBudget,
    skillFilter,
    sort,
    radius,
    lat,
    lng,
    page,
  };

  // Build active filter chips for display
  const activeChips = [
    search             && { key: 'search',     label: `"${search}"`,          remove: () => setSearch('') },
    selectedCategory !== 'All' && { key: 'category',   label: `📂 ${selectedCategory}`, remove: () => setSelectedCategory('All') },
    budgetType         && { key: 'budgetType', label: `💳 ${budgetType === 'fixed' ? 'Fixed Price' : 'Hourly'}`, remove: () => setBudgetType('') },
    minBudget          && { key: 'minBudget',  label: `₹ Min ${minBudget}`,   remove: () => setMinBudget('') },
    maxBudget          && { key: 'maxBudget',  label: `₹ Max ${maxBudget}`,   remove: () => setMaxBudget('') },
    skillFilter        && { key: 'skill',      label: `🛠 ${skillFilter}`,     remove: () => setSkillFilter('') },
    radius             && { key: 'radius',     label: `📍 ${radius} km`,      remove: () => { setRadius(''); setLat(null); setLng(null); } },
  ].filter(Boolean);

  const fmtBudget = (budget) => {
    if (!budget) return '—';
    const sym = budget.currency === 'INR' ? '₹' : '$';
    const suffix = budget.type === 'hourly' ? '/hr' : '';
    if (budget.minAmount === budget.maxAmount) {
      return `${sym}${Number(budget.maxAmount).toLocaleString()}${suffix}`;
    }
    return `${sym}${Number(budget.minAmount).toLocaleString()} – ${sym}${Number(budget.maxAmount).toLocaleString()}${suffix}`;
  };

  const fmtDate = (d) => d
    ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    : 'Flexible';

  const cardVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: (i) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.05, duration: 0.3 }
    })
  };

  const inputStyle = {
    padding: '0.6rem 0.9rem', borderRadius: '10px',
    border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)',
    color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
    outline: 'none', transition: 'border-color 0.2s', width: '100%',
    boxSizing: 'border-box'
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pageButtons = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, page - 2);
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage < maxVisiblePages - 1) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pageButtons.push(
        <button
          key={i}
          onClick={() => { setPage(i); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            border: '1px solid',
            borderColor: page === i ? '#7C3AED' : 'rgba(255, 255, 255, 0.08)',
            background: page === i ? 'rgba(124, 58, 237, 0.25)' : 'rgba(255, 255, 255, 0.03)',
            color: page === i ? '#C084FC' : 'rgba(255, 255, 255, 0.6)',
            cursor: 'pointer',
            fontWeight: page === i ? 700 : 500,
            fontSize: '0.85rem',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onMouseEnter={(e) => {
            if (page !== i) {
              e.currentTarget.style.borderColor = 'rgba(124, 58, 237, 0.4)';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
            }
          }}
          onMouseLeave={(e) => {
            if (page !== i) {
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
            }
          }}
        >
          {i}
        </button>
      );
    }

    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '0.5rem',
        marginTop: '3rem',
        paddingBottom: '2.5rem',
      }}>
        <button
          disabled={page === 1}
          onClick={() => { setPage(prev => Math.max(1, prev - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          style={{
            padding: '0.5rem 1rem',
            borderRadius: '10px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(255, 255, 255, 0.03)',
            color: page === 1 ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.6)',
            cursor: page === 1 ? 'not-allowed' : 'pointer',
            fontSize: '0.82rem',
            fontWeight: 600,
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            if (page !== 1) e.currentTarget.style.borderColor = 'rgba(124, 58, 237, 0.4)';
          }}
          onMouseLeave={(e) => {
            if (page !== 1) e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
          }}
        >
          Previous
        </button>

        {pageButtons}

        <button
          disabled={page === totalPages}
          onClick={() => { setPage(prev => Math.min(totalPages, prev + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          style={{
            padding: '0.5rem 1rem',
            borderRadius: '10px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(255, 255, 255, 0.03)',
            color: page === totalPages ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.6)',
            cursor: page === totalPages ? 'not-allowed' : 'pointer',
            fontSize: '0.82rem',
            fontWeight: 600,
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            if (page !== totalPages) e.currentTarget.style.borderColor = 'rgba(124, 58, 237, 0.4)';
          }}
          onMouseLeave={(e) => {
            if (page !== totalPages) e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
          }}
        >
          Next
        </button>
      </div>
    );
  };

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      fontFamily: 'var(--font-sans)', color: 'var(--text-primary)',
      padding: '2rem 1.5rem', position: 'relative', overflow: 'hidden',
    }}>
      {/* Background radial glow */}
      <div style={{
        position: 'fixed', top: '-10%', right: '-10%', width: 500, height: 500,
        borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div style={{ maxWidth: 1040, margin: '0 auto', position: 'relative', zIndex: 2 }}>
        
        {/* Header Title */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{
              fontSize: '2rem', fontWeight: 800, margin: 0,
              background: 'linear-gradient(135deg, #fff 50%, #8B5CF6)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              Discover Gigs
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Apply to active hyperlocal freelance listings matching your skills
            </p>
          </div>
          
          <Link to="/dashboard" style={{
            padding: '0.5rem 1rem', borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.02)',
            color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.85rem',
          }}>
            ← Dashboard
          </Link>
        </div>

        {/* Search Bar + Filters Action */}
        <div style={{
          display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap'
        }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
            <input
              type="text"
              placeholder="Search by keywords, title, skills..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                ...inputStyle,
                paddingLeft: '2.75rem',
                height: 44,
              }}
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            style={{
              padding: '0 1.25rem', borderRadius: '10px', height: 44,
              border: `1.5px solid ${showFilters ? '#8B5CF6' : 'rgba(255,255,255,0.1)'}`,
              background: showFilters ? 'rgba(139,92,246,0.1)' : 'rgba(255,255,255,0.03)',
              color: showFilters ? '#A78BFA' : 'var(--text-secondary)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
              fontSize: '0.88rem', fontWeight: 600, transition: 'all 0.2s',
            }}
          >
            <SlidersHorizontal size={16} /> Filters
          </button>

          <SavedSearchesWidget
            type="gig"
            currentFilters={currentFilters}
            onApplySearch={applySavedSearch}
          />

          <select
            value={sort}
            onChange={e => setSort(e.target.value)}
            style={{
              ...inputStyle,
              width: 'auto',
              height: 44,
              cursor: 'pointer',
              paddingRight: '2.5rem'
            }}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="budget_high">Highest Budget</option>
            <option value="budget_low">Lowest Budget</option>
            <option value="most_applied">Most Applied</option>
            {search && <option value="relevance">Best Match</option>}
          </select>
        </div>

        {/* Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            isMobile ? (
              <>
                {/* Mobile Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowFilters(false)}
                  style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.6)',
                    backdropFilter: 'blur(4px)',
                    zIndex: 1000,
                  }}
                />
                {/* Mobile Drawer */}
                <motion.div
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'tween', duration: 0.3 }}
                  style={{
                    position: 'fixed',
                    top: 0,
                    right: 0,
                    width: 'min(85vw, 360px)',
                    height: '100vh',
                    background: '#0a0516',
                    borderLeft: '1px solid rgba(255,255,255,0.1)',
                    boxShadow: '-10px 0 30px rgba(0,0,0,0.5)',
                    padding: '2rem 1.5rem',
                    zIndex: 1001,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    overflowY: 'auto',
                    boxSizing: 'border-box',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                      <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: 'white' }}>Filters</h3>
                      <button
                        onClick={() => setShowFilters(false)}
                        style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer', padding: 4 }}
                      >
                        <X size={20} />
                      </button>
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      {/* Budget Type */}
                      <div>
                        <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Budget Type</label>
                        <select value={budgetType} onChange={e => setBudgetType(e.target.value)} style={inputStyle}>
                          <option value="">Any Type</option>
                          <option value="fixed">Fixed Price</option>
                          <option value="hourly">Hourly Rate</option>
                        </select>
                      </div>

                      {/* Min Budget */}
                      <div>
                        <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Min Budget (₹)</label>
                        <input type="number" placeholder="Min Amount" value={minBudget} onChange={e => setMinBudget(e.target.value)} style={inputStyle} />
                      </div>

                      {/* Max Budget */}
                      <div>
                        <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Max Budget (₹)</label>
                        <input type="number" placeholder="Max Amount" value={maxBudget} onChange={e => setMaxBudget(e.target.value)} style={inputStyle} />
                      </div>

                      {/* Skill Filter */}
                      <div>
                        <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Skill</label>
                        <input type="text" placeholder="e.g. React, Python" value={skillFilter} onChange={e => setSkillFilter(e.target.value)} style={inputStyle} />
                      </div>

                      {/* Location Proximity Radius */}
                      <div>
                        <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                          Proximity Radius {locLoading && '⏳'}
                        </label>
                        <select
                          value={radius}
                          onChange={e => handleRadiusChange(e.target.value)}
                          style={inputStyle}
                          disabled={locLoading}
                        >
                          <option value="">Anywhere (Global)</option>
                          <option value="5">Within 5 km</option>
                          <option value="10">Within 10 km</option>
                          <option value="20">Within 20 km</option>
                          <option value="50">Within 50 km</option>
                          <option value="100">Within 100 km</option>
                          <option value="500">Within 500 km</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: '2rem' }}>
                    <button
                      onClick={clearFilters}
                      style={{
                        flex: 1, padding: '0.75rem', borderRadius: '10px', border: '1px solid rgba(239,68,68,0.2)',
                        background: 'rgba(239,68,68,0.05)', color: '#F87171', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600
                      }}
                    >
                      Clear
                    </button>
                    <button
                      onClick={() => setShowFilters(false)}
                      style={{
                        flex: 2, padding: '0.75rem', borderRadius: '10px', border: 'none',
                        background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)', color: 'white', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600
                      }}
                    >
                      Apply
                    </button>
                  </div>
                </motion.div>
              </>
            ) : (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                style={{ overflow: 'hidden', marginBottom: '2rem' }}
              >
                {/* Desktop Inline Panel */}
                <div style={{
                  background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem'
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                    
                    {/* Budget Type */}
                    <div>
                      <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Budget Type</label>
                      <select value={budgetType} onChange={e => setBudgetType(e.target.value)} style={inputStyle}>
                        <option value="">Any Type</option>
                        <option value="fixed">Fixed Price</option>
                        <option value="hourly">Hourly Rate</option>
                      </select>
                    </div>

                    {/* Min Budget */}
                    <div>
                      <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Min Budget (₹)</label>
                      <input type="number" placeholder="Min Amount" value={minBudget} onChange={e => setMinBudget(e.target.value)} style={inputStyle} />
                    </div>

                    {/* Max Budget */}
                    <div>
                      <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Max Budget (₹)</label>
                      <input type="number" placeholder="Max Amount" value={maxBudget} onChange={e => setMaxBudget(e.target.value)} style={inputStyle} />
                    </div>

                    {/* Skill Filter */}
                    <div>
                      <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Skill</label>
                      <input type="text" placeholder="e.g. React, Python" value={skillFilter} onChange={e => setSkillFilter(e.target.value)} style={inputStyle} />
                    </div>

                    {/* Location Proximity Radius */}
                    <div>
                      <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                        Proximity Radius {locLoading && '⏳'}
                      </label>
                      <select
                        value={radius}
                        onChange={e => handleRadiusChange(e.target.value)}
                        style={inputStyle}
                        disabled={locLoading}
                      >
                        <option value="">Anywhere (Global)</option>
                        <option value="5">Within 5 km</option>
                        <option value="10">Within 10 km</option>
                        <option value="20">Within 20 km</option>
                        <option value="50">Within 50 km</option>
                        <option value="100">Within 100 km</option>
                        <option value="500">Within 500 km</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                    <button
                      onClick={clearFilters}
                      style={{
                        padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.2)',
                        background: 'rgba(239,68,68,0.05)', color: '#F87171', cursor: 'pointer', fontSize: '0.8rem'
                      }}
                    >
                      Clear Filters
                    </button>
                    <button
                      onClick={() => setShowFilters(false)}
                      style={{
                        padding: '0.5rem 1rem', borderRadius: '8px', border: 'none',
                        background: 'rgba(255,255,255,0.1)', color: 'white', cursor: 'pointer', fontSize: '0.8rem'
                      }}
                    >
                      Apply & Close
                    </button>
                  </div>
                </div>
              </motion.div>
            )
          )}
        </AnimatePresence>

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div style={{
            display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem',
            alignItems: 'center',
          }}>
            <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', fontWeight: 600 }}>Active:</span>
            {activeChips.map(chip => (
              <span
                key={chip.key}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                  padding: '0.3rem 0.75rem', borderRadius: '999px',
                  background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.3)',
                  color: '#C084FC', fontSize: '0.78rem', fontWeight: 600,
                }}
              >
                {chip.label}
                <button
                  onClick={chip.remove}
                  style={{
                    background: 'none', border: 'none', color: '#C084FC',
                    cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center',
                    opacity: 0.7,
                  }}
                  title={`Remove ${chip.key} filter`}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
            <button
              onClick={clearFilters}
              style={{
                background: 'none', border: 'none', color: 'rgba(239,68,68,0.7)',
                cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, padding: '0.2rem 0.5rem',
              }}
            >
              Clear all
            </button>
          </div>
        )}

        {/* Category horizontal scrolling filters */}
        <div style={{
          display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '1rem',
          scrollbarWidth: 'none', msOverflowStyle: 'none', marginBottom: '2rem'
        }} className="category-scroll">
          <style>{`.category-scroll::-webkit-scrollbar { display: none; }`}</style>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: '0.5rem 1.1rem', borderRadius: '999px',
                border: '1.5px solid',
                borderColor: selectedCategory === cat ? '#7C3AED' : 'rgba(255,255,255,0.08)',
                background: selectedCategory === cat ? 'rgba(124,58,237,0.15)' : 'rgba(255,255,255,0.03)',
                color: selectedCategory === cat ? '#C084FC' : 'rgba(255,255,255,0.6)',
                cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600,
                whiteSpace: 'nowrap', transition: 'all 0.2s',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Gigs Grid Layout */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '6rem' }}>
            <div style={{
              width: 32, height: 32, border: '3px solid rgba(124,58,237,0.2)',
              borderTop: '3px solid #7C3AED', borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }} />
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1.5rem' }}>
            
            {gigs.map((gig, index) => {
              const client = gig.clientId || {};
              return (
                <motion.div
                  key={gig._id}
                  custom={index}
                  initial="hidden"
                  animate="visible"
                  variants={cardVariants}
                  style={{
                    background: 'rgba(255,255,255,0.02)', backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.07)', borderRadius: '20px',
                    padding: '1.5rem', display: 'flex', flexDirection: 'column',
                    gap: '1rem', transition: 'all 0.2s', position: 'relative',
                    boxSizing: 'border-box'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(139,92,246,0.3)'; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(124,58,237,0.08)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
                >
                  {/* Category + budget header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span style={{
                      padding: '0.25rem 0.75rem', borderRadius: '999px',
                      background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)',
                      fontSize: '0.72rem', color: '#A78BFA', fontWeight: 600,
                    }}>
                      {gig.category}
                    </span>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#34D399' }}>
                      {fmtBudget(gig.budget)}
                    </span>
                  </div>

                  {/* Title & Desc */}
                  <div>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'white', margin: '0.25rem 0 0.5rem 0', lineHeight: 1.35 }}>
                      {gig.title}
                    </h3>
                    <p style={{
                      color: 'var(--text-muted)', fontSize: '0.82rem', lineHeight: 1.5,
                      margin: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
                      overflow: 'hidden', height: '3.65em'
                    }}>
                      {gig.description}
                    </p>
                  </div>

                  {/* Skills required */}
                  {gig.skills?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', margin: '0.25rem 0' }}>
                      {gig.skills.slice(0, 3).map(skill => (
                        <span key={skill} style={{
                          padding: '0.2rem 0.5rem', borderRadius: '6px',
                          background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
                          fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)',
                        }}>
                          {skill}
                        </span>
                      ))}
                      {gig.skills.length > 3 && (
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
                          +{gig.skills.length - 3} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Divider line */}
                  <div style={{ height: 1, background: 'rgba(255,255,255,0.05)' }} />

                  {/* Client card & deadline footer */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {client.avatar ? (
                        <img src={client.avatar} alt={client.name} style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{
                          width: 26, height: 26, borderRadius: '50%',
                          background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.65rem', fontWeight: 800, color: 'white',
                        }}>
                          {client.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                      )}
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        {client.name || 'Anonymous'}
                        {client.rating?.count >= 3 && client.rating?.average > 0 ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', color: '#FBBF24', fontSize: '0.7rem', marginLeft: '0.25rem' }}>
                            <Star size={10} fill="#FBBF24" style={{ marginRight: '1px' }} />
                            {client.rating.average.toFixed(1)}
                          </span>
                        ) : (
                          <span style={{
                            color: '#06B6D4', background: 'rgba(6,182,212,0.1)',
                            padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 600, fontSize: '0.65rem',
                            marginLeft: '0.25rem'
                          }}>New Client</span>
                        )}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      <Calendar size={12} />
                      <span>{fmtDate(gig.deadline)}</span>
                    </div>
                  </div>

                  {/* Click overlay link */}
                  <Link to={`/gigs/${gig._id}`} style={{
                    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                    borderRadius: '20px', zIndex: 1
                  }} />
                </motion.div>
              );
            })}

            {gigs.length === 0 && (
              <div style={{
                gridColumn: '1 / -1', textAlign: 'center', padding: '5rem 2rem',
                border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '24px',
                background: 'rgba(255,255,255,0.01)',
              }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🗂️</div>
                <h3 style={{ color: 'white', fontWeight: 700, margin: '0 0 0.5rem 0' }}>No active gigs found</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', maxWidth: 380, margin: '0 auto' }}>
                  There are no active gig postings matching your category or filters at the moment. Try adjusting your query or filters.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Pagination Controls */}
        {renderPagination()}
      </div>
    </div>
  );
};

export default GigFeed;
