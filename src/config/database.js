const mongoose = require('mongoose');

async function connectDatabase() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required. Add it to your .env file.');
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
}

module.exports = connectDatabase;
