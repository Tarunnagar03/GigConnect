import api from './api.js';

// ─── CREATE GIG ───────────────────────────────────────────────────
export const createGig = async (payload) => {
  const { data } = await api.post('/gigs', payload);
  return data;
};

// ─── GET SINGLE GIG ───────────────────────────────────────────────
export const getGig = async (id) => {
  const { data } = await api.get(`/gigs/${id}`);
  return data;
};

// ─── UPDATE GIG ───────────────────────────────────────────────────
export const updateGig = async (id, payload) => {
  const { data } = await api.put(`/gigs/${id}`, payload);
  return data;
};

// ─── DELETE / CANCEL GIG ─────────────────────────────────────────
export const deleteGig = async (id) => {
  const { data } = await api.delete(`/gigs/${id}`);
  return data;
};

// ─── GET MY GIGS (client) ────────────────────────────────────────
export const getMyGigs = async (params = {}) => {
  const { data } = await api.get('/gigs/mine', { params });
  return data;
};

// ─── GET ALL GIGS (public browse) ────────────────────────────────
export const getAllGigs = async (params = {}) => {
  const { data } = await api.get('/gigs', { params });
  return data;
};

// ─── APPLY TO GIG ───────────────────────────────────────────────────
export const applyToGig = async (gigId, payload) => {
  const { data } = await api.post(`/applications/gig/${gigId}`, payload);
  return data;
};

// ─── WITHDRAW APPLICATION ───────────────────────────────────────────────
export const withdrawApplication = async (applicationId) => {
  const { data } = await api.delete(`/applications/${applicationId}`);
  return data;
};

// ─── GET MY APPLICATIONS (Freelancer) ─────────────────────────────────────
export const getMyApplications = async (params = {}) => {
  const { data } = await api.get('/applications/mine', { params });
  return data;
};

// ─── HIRE FREELANCER (Client) ───────────────────────────────────────────────
export const hireFreelancer = async (gigId, freelancerId) => {
  const { data } = await api.post(`/gigs/${gigId}/hire`, { freelancerId });
  return data;
};
