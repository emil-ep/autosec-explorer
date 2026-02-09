import express from 'express';
import cors from 'cors';
import scanRoutes from './routes/scan';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/api/scan', scanRoutes);

app.get('/', (req, res) => {
    res.send('AutoSec Explorer Backend is running');
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
