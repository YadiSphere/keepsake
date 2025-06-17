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

}, {
  timestamps: true // createdAt and updatedAt
});

const PhotoModel = model('Photo', photoSchema);
export default PhotoModel;