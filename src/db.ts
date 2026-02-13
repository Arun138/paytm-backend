import mongoose from 'mongoose'

const mongodbUrl = 'mongodb://localhost:27017/'

export async function connectDB(){
    try {
        const connectionInstance = await mongoose.connect(mongodbUrl+'paytm')
        console.log('MongoDB is connected | DB Host: ',connectionInstance.connection.host);
    } catch (error) {
        console.log('MongoDB could not be connected | Error: ',error);
        process.exit()
    }
} 