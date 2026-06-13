import mongoose from 'mongoose';

const SavedSearchSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Search title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    query: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Query parameters are required'],
    },
    type: {
      type: String,
      enum: ['gig', 'freelancer'],
      required: [true, 'Search type is required'],
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to ensure uniqueness of titles per user + type (optional, but good practice)
SavedSearchSchema.index({ userId: 1, type: 1, title: 1 });

const SavedSearch = mongoose.model('SavedSearch', SavedSearchSchema);
export default SavedSearch;
