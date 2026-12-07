const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  first_name: { type: String, required: true, trim: true, maxlength: 60 },
  last_name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Enter a valid email address, such as name@example.com.'] },
  position: { type: String, required: true, trim: true, maxlength: 80 },
  salary: { type: Number, required: true, min: 1 },
  date_of_joining: { type: Date, required: true },
  department: { type: String, required: true, trim: true, maxlength: 80 },
  profile_picture: { type: String, default: '' },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

module.exports = mongoose.model('Employee', employeeSchema);
