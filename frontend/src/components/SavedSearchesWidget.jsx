import { useState, useEffect } from 'react';
import { Bookmark, Trash2, X, Sparkles, FolderHeart } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const SavedSearchesWidget = ({ type, currentFilters, onApplySearch }) => {
  const [savedSearches, setSavedSearches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');

  // Fetch saved searches
  const fetchSavedSearches = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/saved-searches?type=${type}`);
      setSavedSearches(data.data.savedSearches || []);
    } catch (err) {
      console.error('Failed to load saved searches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedSearches();
  }, [type]);

  // Handle Save Current Search
  const handleSaveSearch = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      return toast.error('Please enter a name for this search');
    }

    try {
      await api.post('/saved-searches', {
        title: title.trim(),
        query: currentFilters,
        type,
      });
      toast.success('Search bookmarked successfully!');
      setTitle('');
      setIsModalOpen(false);
      fetchSavedSearches();
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to save search';
      toast.error(errMsg);
    }
  };

  // Handle Delete Saved Search
  const handleDeleteSearch = async (id, e) => {
    e.stopPropagation(); // Avoid triggering apply search
    try {
      await api.delete(`/saved-searches/${id}`);
      toast.success('Saved search removed');
      fetchSavedSearches();
    } catch (err) {
      toast.error('Failed to delete saved search');
    }
  };

  const widgetStyle = {
    position: 'relative',
    display: 'inline-block',
  };

  const menuStyle = {
    position: 'absolute',
    top: '115%',
    right: 0,
    width: '320px',
    background: 'rgba(15, 12, 28, 0.95)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(139, 92, 246, 0.25)',
    borderRadius: '16px',
    padding: '1.25rem',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5), 0 0 15px rgba(124, 58, 237, 0.1)',
    zIndex: 100,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.8rem',
  };

  const backdropStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99,
  };

  const modalStyle = {
    position: 'fixed',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    background: 'rgba(15, 12, 28, 0.98)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(139, 92, 246, 0.3)',
    borderRadius: '20px',
    padding: '1.75rem',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px rgba(124, 58, 237, 0.15)',
    zIndex: 1000,
    width: '90%',
    maxWidth: '400px',
  };

  const modalBackdropStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.75)',
    backdropFilter: 'blur(4px)',
    zIndex: 999,
  };

  const buttonStyle = {
    padding: '0.6rem 1rem',
    borderRadius: '10px',
    border: '1.5px solid rgba(139, 92, 246, 0.3)',
    background: 'rgba(124, 58, 237, 0.08)',
    color: '#C084FC',
    cursor: 'pointer',
    fontSize: '0.85rem',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    transition: 'all 0.2s',
  };

  const inputStyle = {
    padding: '0.75rem 1rem',
    borderRadius: '10px',
    border: '1.5px solid rgba(255,255,255,0.1)',
    background: 'rgba(255,255,255,0.05)',
    color: 'white',
    fontSize: '0.9rem',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
    marginBottom: '1rem',
  };

  return (
    <div style={widgetStyle}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={buttonStyle}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'rgba(124, 58, 237, 0.18)';
          e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.6)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'rgba(124, 58, 237, 0.08)';
          e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.3)';
        }}
      >
        <Bookmark size={16} />
        <span>Saved Searches</span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <>
          <div style={backdropStyle} onClick={() => setIsOpen(false)} />
          <div style={menuStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <FolderHeart size={16} style={{ color: '#8B5CF6' }} />
                <h4 style={{ margin: 0, color: 'white', fontSize: '0.95rem', fontWeight: 700 }}>Your Saved Searches</h4>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', padding: 2 }}
              >
                <X size={16} />
              </button>
            </div>

            <button
              onClick={() => {
                setIsOpen(false);
                setIsModalOpen(true);
              }}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '8px',
                border: '1px dashed rgba(139, 92, 246, 0.4)',
                background: 'rgba(124, 58, 237, 0.03)',
                color: '#A78BFA',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(124, 58, 237, 0.08)';
                e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.7)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(124, 58, 237, 0.03)';
                e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.4)';
              }}
            >
              + Bookmark Current Filters
            </button>

            <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)' }} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto', paddingRight: '2px' }}>
              {loading ? (
                <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', padding: '1rem' }}>Loading searches...</div>
              ) : savedSearches.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', padding: '1.5rem 1rem' }}>
                  No saved searches yet. Bookmark your current search options!
                </div>
              ) : (
                savedSearches.map((searchItem) => (
                  <div
                    key={searchItem._id}
                    onClick={() => {
                      onApplySearch(searchItem.query);
                      setIsOpen(false);
                      toast.success(`Applied: "${searchItem.title}"`);
                    }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.6rem 0.8rem',
                      borderRadius: '8px',
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid rgba(255,255,255,0.05)',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                      e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)';
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1, paddingRight: '0.5rem' }}>
                      <span style={{ color: 'white', fontSize: '0.82rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {searchItem.title}
                      </span>
                      <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.7rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {Object.entries(searchItem.query)
                          .filter(([_, v]) => v !== '' && v !== 'All' && v != null)
                          .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
                          .join(', ') || 'No filters'}
                      </span>
                    </div>
                    <button
                      onClick={(e) => handleDeleteSearch(searchItem._id, e)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'rgba(239, 68, 68, 0.5)',
                        cursor: 'pointer',
                        padding: '0.3rem',
                        borderRadius: '6px',
                        transition: 'all 0.15s',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#F87171';
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'rgba(239, 68, 68, 0.5)';
                        e.currentTarget.style.background = 'none';
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* Save Search Title Modal */}
      {isModalOpen && (
        <>
          <div style={modalBackdropStyle} onClick={() => setIsModalOpen(false)} />
          <div style={modalStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Sparkles size={16} style={{ color: '#A78BFA' }} />
                <h3 style={{ margin: 0, color: 'white', fontSize: '1.1rem', fontWeight: 700 }}>Bookmark Search</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSearch}>
              <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                Search Name
              </label>
              <input
                type="text"
                placeholder="e.g. Hyperlocal React Dev Gigs"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={inputStyle}
                autoFocus
              />

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.1)',
                    background: 'rgba(255,255,255,0.03)',
                    color: 'rgba(255,255,255,0.6)',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.5rem 1.25rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #7C3AED, #8B5CF6)',
                    color: 'white',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)',
                  }}
                >
                  Save Search
                </button>
              </div>
            </form>
          </div>
        </>
      )}
    </div>
  );
};

export default SavedSearchesWidget;
