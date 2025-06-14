import { Schema, model } from 'mongoose';

const entrySchema= new Schema({
    user:{
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: false, // optional for no-login mode
    },

    travelDate:{
        type: Date,
        required: true,
    },

    textContent:{
        type: String,
        default: '',

    }
}, {
  timestamps: true // createdAt and updatedAt
});

const EntryModel= model('Entry', entrySchema);
export default EntryModel;