const express = require('express')
const mongoose = require('mongoose')
const bodyParser = require('body-parser')
const amqp = require('amqplib');

const app = express()
const port = 3002

app.use(bodyParser.json())

mongoose.connect('mongodb://mongo:27017/tasks').then(() => console.log("Connected to MongoDB"))

.catch(err => console.error("MongoDB connection error: ", err));

const taskSchema = new mongoose.Schema({
title: String,
description: String,
userId: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Task = mongoose.model('Task', taskSchema);
let channel,connection;

async function connectRabbitMQWithRetry(retries = 15, delay = 3000) {
    while (retries) {
        try {
            connection = await amqp.connect("amqp://rabbitmq");
            channel = await connection.createChannel();
            await channel.assertQueue("task_created");
            console.log("Connected to RabbitMQ");
            return;

        } catch (error) {
            console.error("RabbitMQ Connection Error : ", error.message);
            retries--;
            console.error("Retrying again: ", retries);
            await new Promise(res => setTimeout(res, delay));
        }
    }
}
app.get('/tasks', async (req, res) => {
    const tasks = await Task.find();
    res.json(tasks);
})
app.get('/', (req, res) => {
  res.send('Hello World!')
})
app.post('/tasks', async (req, res) => {
  try {
    const newTask = new Task(req.body);
    await newTask.save();

    // FIXED: Get userId and title from the saved task object
    const message = { 
        taskId: newTask._id, 
        userId: newTask.userId, 
        title: newTask.title 
    };

    if (!channel) {
       return res.status(503).json({ error: "RabbitMQ not connected" });
    }

    // FIXED: Changed 'sentToQueue' to 'sendToQueue'
    channel.sendToQueue("task_created", Buffer.from(JSON.stringify(message)));
    console.log("Message sent to RabbitMQ:", message);

    res.status(201).json(newTask);
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: "Internal Server Error" });
  }
});

app.listen(port, () => {
  console.log(`Task service listening on port ${port}`)
  connectRabbitMQWithRetry();

})