import SavedSearch from '../models/SavedSearch.js';
import AppError from '../utils/AppError.js';

// @desc    Save a search query
// @route   POST /api/saved-searches
// @access  Private
export const saveSearch = async (req, res, next) => {
  try {
    const { title, query, type } = req.body;

    if (!title || title.trim() === '') {
      return next(new AppError('Title is required', 400));
    }
    if (!query) {
      return next(new AppError('Query parameters are required', 400));
    }
    if (!type || !['gig', 'freelancer'].includes(type)) {
      return next(new AppError('Valid search type (gig or freelancer) is required', 400));
    }

    // Check if the title is already taken for this user and type
    const existingSearch = await SavedSearch.findOne({
      userId: req.user._id,
      type,
      title: title.trim(),
    });

    if (existingSearch) {
      return next(new AppError('A saved search with this title already exists', 400));
    }

    const savedSearch = await SavedSearch.create({
      userId: req.user._id,
      title: title.trim(),
      query,
      type,
    });

    res.status(201).json({
      success: true,
      message: 'Search saved successfully!',
      data: { savedSearch },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all saved searches for the user
// @route   GET /api/saved-searches
// @access  Private
export const getSavedSearches = async (req, res, next) => {
  try {
    const { type } = req.query;
    const filter = { userId: req.user._id };
    
    if (type && ['gig', 'freelancer'].includes(type)) {
      filter.type = type;
    }

    const savedSearches = await SavedSearch.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: { savedSearches },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete a saved search
// @route   DELETE /api/saved-searches/:id
// @access  Private
export const deleteSavedSearch = async (req, res, next) => {
  try {
    const savedSearch = await SavedSearch.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!savedSearch) {
      return next(new AppError('Saved search not found or unauthorized', 404));
    }

    await savedSearch.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Saved search deleted successfully!',
    });
  } catch (err) {
    next(err);
  }
};
