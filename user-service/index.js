const express = require('express')
const mongoose = require('mongoose')

const bodyParser = require('body-parser')

const app = express()
const port = 3001

app.use(bodyParser.json())
mongoose.connect('mongodb://mongo:27017/users').then(() => console.log("Connected to MongoDB"))
.catch(err => console.error("MongoDB connection error: ", err));
const userSchema = new mongoose.Schema({
  name: String,
  email:String,
});
const User = mongoose.model('User', userSchema);

app.get('/users', async (req, res) => {
    const users = await User.find();
    res.json(users);
})

app.get('/tasks', async (req, res) => {
    const tasks = await Task.find();
    res.json(tasks);
})

app.post('/users', async (req, res) => {
  try {
    const newUser = new User(req.body);
    await newUser.save();
    res.status(201).json(newUser);
  } catch (error) {
    res.status(400).json({ error: "Internal Server Error" });
  }
});


app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.listen(port, () => {
  console.log(`User service listening on port ${port}`)
})
