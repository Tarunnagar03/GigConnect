import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema(
  {
    // ─── Core Identity ───────────────────────────────────────────
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // Never returned in queries by default
    },
    role: {
      type: String,
      enum: ['client', 'freelancer', 'admin'],
      required: [true, 'Role is required'],
    },
    avatar: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      default: '',
    },
    location: {
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      country: { type: String, default: 'India' },
      coordinates: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] }, // [longitude, latitude]
      },
    },
    isVerified: { type: Boolean, default: false },
    isActive:   { type: Boolean, default: true },

    // ─── Freelancer-Specific Fields ───────────────────────────────
    freelancerProfile: {
      title: { type: String, default: '' },        // e.g. "Full Stack Developer"
      bio:   { type: String, default: '', maxlength: [1000, 'Bio too long'] },
      category: { type: String, default: '' },      // e.g. "Technology"
      skills: [{ type: String }],                   // e.g. ["React", "Node.js"]
      hourlyRate: { type: Number, default: 0, min: 0 },
      availability: {
        type: String,
        enum: ['available', 'busy', 'not_available'],
        default: 'available',
      },
      experience: {
        type: String,
        enum: ['beginner', 'intermediate', 'expert'],
        default: 'beginner',
      },
      portfolio: [
        {
          title:       { type: String },
          description: { type: String },
          imageUrl:    { type: String },
          link:        { type: String },
        },
      ],
      languages:     [{ type: String }],
      education: [
        {
          degree:      { type: String },
          institution: { type: String },
          year:        { type: Number },
        },
      ],
      totalEarnings:   { type: Number, default: 0 },
      completedGigs:   { type: Number, default: 0 },
      responseTime:    { type: String, default: 'Within a day' },
    },

    // ─── Client-Specific Fields ───────────────────────────────────
    clientProfile: {
      companyName:    { type: String, default: '' },
      companyWebsite: { type: String, default: '' },
      industry:       { type: String, default: '' },
      bio:            { type: String, default: '' },
      totalSpent:     { type: Number, default: 0 },
      totalGigsPosted:{ type: Number, default: 0 },
    },

    // ─── Ratings ──────────────────────────────────────────────────
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count:   { type: Number, default: 0 },
    },

    // ─── Auth Tokens ──────────────────────────────────────────────
    refreshToken:       { type: String, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires:{ type: Date,  select: false },
    lastLogin:          { type: Date },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

// ─── Geospatial Index (for hyperlocal search) ─────────────────────
UserSchema.index({ 'location.coordinates': '2dsphere' });
// email is already indexed via unique:true in the field definition
UserSchema.index({ role: 1 });
UserSchema.index({ 'freelancerProfile.category': 1 });
UserSchema.index({ 'freelancerProfile.skills': 1 });
UserSchema.index({
  name: 'text',
  'freelancerProfile.title': 'text',
  'freelancerProfile.bio': 'text'
});

// ─── Hash password before saving ─────────────────────────────────
// Using pure async/await (no next callback) — compatible with Mongoose 7+
// Mongoose automatically catches thrown errors from async pre-hooks
UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// ─── Compare password method ──────────────────────────────────────
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ─── Profile completeness score ───────────────────────────────────
UserSchema.methods.getProfileScore = function () {
  let score = 0;
  if (this.name)   score += 10;
  if (this.email)  score += 10;
  if (this.avatar) score += 10;
  if (this.phone)  score += 10;
  if (this.location.city) score += 10;
  if (this.role === 'freelancer') {
    if (this.freelancerProfile.title)               score += 10;
    if (this.freelancerProfile.bio)                 score += 10;
    if (this.freelancerProfile.skills.length > 0)   score += 10;
    if (this.freelancerProfile.hourlyRate > 0)       score += 10;
    if (this.freelancerProfile.portfolio.length > 0) score += 10;
  } else {
    if (this.clientProfile.companyName) score += 50;
  }
  return score;
};

// ─── Remove sensitive fields from JSON output ─────────────────────
UserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.__v;
  return obj;
};

const User = mongoose.model('User', UserSchema);
export default User;
