import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  username: {
    type: String,
    required: true,
    validate: {
      validator: function(userName) {
        return userName.length >= 3 && userName.length <= 20;
      },
     
      message: props => //Creates a readable error message in which the problematic value is embedded.(try/catch code hast to be in CONTROLLER)
        `${props.value} is not a valid username! Must be between 3 and 20 characters.` //
    }
  },
  email: {
    type: String,
    required: true
  }
}, {
  timestamps: true // automatically creates createedAt and updatedAt from user
});

const UserModel = model('User', userSchema);
export default UserModel;
