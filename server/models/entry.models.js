import { Schema, model } from 'mongoose';

const entrySchema= new Schema({
    user:{
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true, // Login-Mode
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