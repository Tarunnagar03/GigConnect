import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, DollarSign, SlidersHorizontal, Star, Briefcase, Award, Check, Clock, X } from 'lucide-react';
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

const FreelancerDirectory = () => {
  const [freelancers, setFreelancers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [availability, setAvailability] = useState(''); // '' | 'available' | 'busy' | 'not_available'
  const [minRate, setMinRate] = useState('');
  const [maxRate, setMaxRate] = useState('');
  const [minRating, setMinRating] = useState(''); // '' | '3' | '4' | '4.5'
  const [sort, setSort] = useState('rating_desc'); // rating_desc | rate_asc | rate_desc | relevance
  const [showFilters, setShowFilters] = useState(false);

  // Pagination States
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Proximity Search States
  const [radius, setRadius] = useState(''); // '' | '5' | '10' | '20' | '50' | '100'
  const [lat, setLat] = useState(null);
  const [lng, setLng] = useState(null);
  const [locLoading, setLocLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fetch freelancers based on filters
  const fetchFreelancers = useCallback(async () => {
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
      if (availability) {
        params.availability = availability;
      }
      if (minRate) {
        params.minRate = minRate;
      }
      if (maxRate) {
        params.maxRate = maxRate;
      }
      if (minRating) {
        params.rating = minRating;
      }
      if (search.trim()) {
        params.search = search.trim();
      }
      if (radius && lat && lng) {
        params.radius = radius;
        params.lat = lat;
        params.lng = lng;
      }

      const { data } = await api.get('/profiles/freelancers', { params });
      setFreelancers(data.data.freelancers || []);
      setTotalPages(data.data.pagination?.pages || 1);
    } catch (err) {
      toast.error('Failed to load freelancers directory');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, availability, minRate, maxRate, minRating, sort, search, radius, lat, lng, page]);

  useEffect(() => {
    const handler = setTimeout(() => {
      fetchFreelancers();
    }, 300);
    return () => clearTimeout(handler);
  }, [fetchFreelancers]);

  // Reset page to 1 on filter changes
  useEffect(() => {
    setPage(1);
  }, [selectedCategory, availability, minRate, maxRate, minRating, sort, search, radius]);

  // Reset sort if search keyword is cleared
  useEffect(() => {
    if (!search && sort === 'relevance') {
      setSort('rating_desc');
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
    setAvailability('');
    setMinRate('');
    setMaxRate('');
    setMinRating('');
    setSearch('');
    setSort('rating_desc');
    setRadius('');
    setLat(null);
    setLng(null);
    setPage(1);
    toast.success('Filters cleared!');
  };

  // Build active filter chips
  const activeChips = [
    search             && { key: 'search',     label: `"${search}"`,                      remove: () => setSearch('') },
    selectedCategory !== 'All' && { key: 'category',   label: `📂 ${selectedCategory}`,        remove: () => setSelectedCategory('All') },
    availability       && { key: 'avail',      label: `⏰ ${availability}`,                remove: () => setAvailability('') },
    minRate            && { key: 'minRate',    label: `₹ Min ${minRate}/hr`,              remove: () => setMinRate('') },
    maxRate            && { key: 'maxRate',    label: `₹ Max ${maxRate}/hr`,              remove: () => setMaxRate('') },
    minRating          && { key: 'minRating',  label: `⭐ ${minRating}+ stars`,           remove: () => setMinRating('') },
    radius             && { key: 'radius',     label: `📍 ${radius} km`,                  remove: () => { setRadius(''); setLat(null); setLng(null); } },
  ].filter(Boolean);

  const applySavedSearch = (query) => {
    setSearch(query.search || '');
    setSelectedCategory(query.category || 'All');
    setAvailability(query.availability || '');
    setMinRate(query.minRate || '');
    setMaxRate(query.maxRate || '');
    setMinRating(query.minRating || '');
    setSort(query.sort || 'rating_desc');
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

  const currentFilters = {
    search,
    category: selectedCategory,
    availability,
    minRate,
    maxRate,
    minRating,
    sort,
    radius,
    lat,
    lng,
    page,
  };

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
              Browse Freelancers
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Discover local and remote expert talent for your projects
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
              placeholder="Search by name, title, bio, or skills..."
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
            type="freelancer"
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
            <option value="rating_desc">Highest Rated</option>
            <option value="rate_asc">Lowest Hourly Rate</option>
            <option value="rate_desc">Highest Hourly Rate</option>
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
                    background: '#060b13',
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
                      {/* Availability */}
                      <div>
                        <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Availability</label>
                        <select value={availability} onChange={e => setAvailability(e.target.value)} style={inputStyle}>
                          <option value="">Any Availability</option>
                          <option value="available">Available Now</option>
                          <option value="busy">Busy / In Project</option>
                          <option value="not_available">Not Available</option>
                        </select>
                      </div>

                      {/* Min Rate */}
                      <div>
                        <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Min Rate (₹/hr)</label>
                        <input type="number" placeholder="e.g. 100" value={minRate} onChange={e => setMinRate(e.target.value)} style={inputStyle} />
                      </div>

                      {/* Max Rate */}
                      <div>
                        <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Max Rate (₹/hr)</label>
                        <input type="number" placeholder="e.g. 2000" value={maxRate} onChange={e => setMaxRate(e.target.value)} style={inputStyle} />
                      </div>

                      {/* Min Rating */}
                      <div>
                        <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Min Rating</label>
                        <select value={minRating} onChange={e => setMinRating(e.target.value)} style={inputStyle}>
                          <option value="">Any Rating</option>
                          <option value="4.5">★ 4.5 & up</option>
                          <option value="4">★ 4.0 & up</option>
                          <option value="3">★ 3.0 & up</option>
                        </select>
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
                        background: 'linear-gradient(135deg, #06B6D4, #0891B2)', color: 'white', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600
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
                    
                    {/* Availability */}
                    <div>
                      <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Availability</label>
                      <select value={availability} onChange={e => setAvailability(e.target.value)} style={inputStyle}>
                        <option value="">Any Availability</option>
                        <option value="available">Available Now</option>
                        <option value="busy">Busy / In Project</option>
                        <option value="not_available">Not Available</option>
                      </select>
                    </div>

                    {/* Min Rate */}
                    <div>
                      <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Min Rate (₹/hr)</label>
                      <input type="number" placeholder="e.g. 100" value={minRate} onChange={e => setMinRate(e.target.value)} style={inputStyle} />
                    </div>

                    {/* Max Rate */}
                    <div>
                      <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Max Rate (₹/hr)</label>
                      <input type="number" placeholder="e.g. 2000" value={maxRate} onChange={e => setMaxRate(e.target.value)} style={inputStyle} />
                    </div>

                    {/* Min Rating */}
                    <div>
                      <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Min Rating</label>
                      <select value={minRating} onChange={e => setMinRating(e.target.value)} style={inputStyle}>
                        <option value="">Any Rating</option>
                        <option value="4.5">★ 4.5 & up</option>
                        <option value="4">★ 4.0 & up</option>
                        <option value="3">★ 3.0 & up</option>
                      </select>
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
                  background: 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.3)',
                  color: '#22D3EE', fontSize: '0.78rem', fontWeight: 600,
                }}
              >
                {chip.label}
                <button
                  onClick={chip.remove}
                  style={{
                    background: 'none', border: 'none', color: '#22D3EE',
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

        {/* Freelancers Grid Layout */}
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
            
            {freelancers.map((freelancer, index) => {
              const profile = freelancer.freelancerProfile || {};
              const ratingAvg = freelancer.rating?.average || 0;
              const ratingCount = freelancer.rating?.count || 0;
              const location = freelancer.location || {};

              // Availability Badge Styling
              let availColor = '#34D399';
              let availBg = 'rgba(52, 211, 153, 0.1)';
              let availLabel = 'Available Now';
              if (profile.availability === 'busy') {
                availColor = '#FBBF24';
                availBg = 'rgba(251, 191, 36, 0.1)';
                availLabel = 'In Project';
              } else if (profile.availability === 'not_available') {
                availColor = '#F87171';
                availBg = 'rgba(248, 113, 113, 0.1)';
                availLabel = 'Not Available';
              }

              return (
                <motion.div
                  key={freelancer._id}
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
                  {/* Avatar + Rating Head */}
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    {freelancer.avatar ? (
                      <img src={freelancer.avatar} alt={freelancer.name} style={{ width: 50, height: 50, borderRadius: '50%', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.1)' }} />
                    ) : (
                      <div style={{
                        width: 50, height: 50, borderRadius: '50%',
                        background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.1rem', fontWeight: 800, color: 'white',
                      }}>
                        {freelancer.name?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                    )}
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'white', margin: 0 }}>
                        {freelancer.name}
                      </h3>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <span style={{
                          padding: '0.15rem 0.5rem', borderRadius: '4px',
                          background: availBg, color: availColor, fontSize: '0.68rem', fontWeight: 700,
                        }}>
                          {availLabel}
                        </span>
                        
                        <div style={{ display: 'flex', alignItems: 'center', color: '#FBBF24', fontSize: '0.72rem', marginLeft: '0.25rem' }}>
                          {ratingCount >= 3 ? (
                            <>
                              <Star size={11} fill="#FBBF24" style={{ marginRight: '2px' }} />
                              {ratingAvg.toFixed(1)} ({ratingCount})
                            </>
                          ) : (
                            <span style={{
                              color: '#8B5CF6', background: 'rgba(139,92,246,0.1)',
                              padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 600, fontSize: '0.65rem'
                            }}>New</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Title & Bio */}
                  <div>
                    <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: '#A78BFA', margin: '0.25rem 0 0.4rem 0' }}>
                      {profile.title || 'Freelancer'}
                    </h4>
                    <p style={{
                      color: 'var(--text-muted)', fontSize: '0.8rem', lineHeight: 1.45,
                      margin: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
                      overflow: 'hidden', height: '3.4em'
                    }}>
                      {profile.bio || 'No bio provided.'}
                    </p>
                  </div>

                  {/* Skills tags */}
                  {profile.skills?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {profile.skills.slice(0, 4).map(skill => (
                        <span key={skill} style={{
                          padding: '0.15rem 0.45rem', borderRadius: '6px',
                          background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
                          fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)',
                        }}>
                          {skill}
                        </span>
                      ))}
                      {profile.skills.length > 4 && (
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
                          +{profile.skills.length - 4} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Divider line */}
                  <div style={{ height: 1, background: 'rgba(255,255,255,0.05)' }} />

                  {/* Footer details (Hourly rate & Location) */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                    <span style={{ fontSize: '0.98rem', fontWeight: 800, color: '#34D399' }}>
                      ₹{profile.hourlyRate || 0}/hr
                    </span>

                    {location.city && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        <MapPin size={11} />
                        <span>{location.city}, {location.state || location.country}</span>
                      </div>
                    )}
                  </div>

                  {/* Click overlay link */}
                  <Link to={`/profile/${freelancer._id}`} style={{
                    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                    borderRadius: '20px', zIndex: 1
                  }} />
                </motion.div>
              );
            })}

            {freelancers.length === 0 && (
              <div style={{
                gridColumn: '1 / -1', textAlign: 'center', padding: '5rem 2rem',
                border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '24px',
                background: 'rgba(255,255,255,0.01)',
              }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>👥</div>
                <h3 style={{ color: 'white', fontWeight: 700, margin: '0 0 0.5rem 0' }}>No freelancers found</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', maxWidth: 380, margin: '0 auto' }}>
                  There are no freelancer profiles matching your filter combinations at the moment. Try broadening your criteria.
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

export default FreelancerDirectory;
