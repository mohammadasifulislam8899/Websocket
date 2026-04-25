import express from 'express'
import 'dotenv/config'

const app = express()
app.use(express.json())

app.get('/', (req, res) => {
    return res.status(200).json({ "Status": "I'm Okay baby" })
})

const PORT = Number(process.env.PORT) || 8000
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
})