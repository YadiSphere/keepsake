import { Schema, model } from 'mongoose';

const entrySchema= new Schema({
    userId:{
        type: Schema.Type.ObjectID,
        ref: 'User',
        required: true,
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