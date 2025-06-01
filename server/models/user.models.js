import { Schema, model } from 'mongoose';
import bcrypt from 'bcrypt';


const SALT_WORK_FACTOR = 10;

const userSchema = new Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    minlength: [3, 'Username must have at least 3 characters.'],
    maxlength: [20, 'Username must have at most 20 characters.']
  },
  email: { 
    type: String,
    required: true,
    unique:true,
    match: [/^\S+@\S+\.\S+$/, 'Ungültige E-Mail-Adresse'],
    
  },
  password:{
    type: String,
    required: true,
  }
},
{
  timestamps: true
});



//Pre-Save Hoof for passwort-hashing
userSchema.pre('save', function(next) {
    var user = this;

// only hash the password if it has been modified (or is new)
if (!user.isModified('password')) return next();

// generate a salt
bcrypt.genSalt(SALT_WORK_FACTOR, function(err, salt) {
    if (err) return next(err);

    // hash the password using our new salt
    bcrypt.hash(user.password, salt, function(err, hash) {
        if (err) return next(err);

        // override the cleartext password with the hashed one
        user.password = hash;
        next();
    });
});

})

//Method to compare password
userSchema.methods.comparePassword = function(candidatePassword, cb)  {
    bcrypt.compare(candidatePassword, this.password, function(err, isMatch) {
        if (err) return cb(err);
        cb(null, isMatch);
    });
};

const UserModel = model('User', userSchema);
export default UserModel;