import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  username: {
    type: String,
    required: true,
    minlength: [3, 'Username must have at least 3 characters.'],
    maxlength: [20, 'Username must have at most 20 characters.']
  },
  email: {
    type: String,
    required: true,
    match: [/^\S+@\S+\.\S+$/, 'Ungültige E-Mail-Adresse']
  }
}, {
  timestamps: true
});

const UserModel = model('User', userSchema);
export default UserModel;