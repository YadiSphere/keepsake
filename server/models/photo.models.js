const photoSchema = new Schema({
  entryId: {
    type: Schema.Types.ObjectId,
    ref: 'Entry',
    required: true
  },
  ImageUrl: {
    type: String,
    required: true
  },
  caption: {
    type: String,
    default: ''
  }
}, {
  timestamps: true // createdAt and updatedAt
});

const PhotoModel = model('Photo', photoSchema);
export default PhotoModel;