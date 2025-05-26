import { Schema, model } from 'mongoose'


const photoSchema = new Schema({
  entry: {
    type: Schema.Types.ObjectId,
    ref: 'Entry',
    required: true
  },
  ImageUrl: { /* to save somewhere where the image is located*/
    type: String,
    required: true
  },
  caption: {
    type: String,
    default: ''  /*you make sure that caption is always present as a string (empty if necessary) so that you never have to check for undefined in the front-/backend*/
  }
}, {
  timestamps: true // createdAt and updatedAt
});

const PhotoModel = model('Photo', photoSchema);
export default PhotoModel;