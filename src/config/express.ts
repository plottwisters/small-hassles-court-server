import express from 'express';
import cors from 'cors';
import path from 'path';

const app = express();
app.use(cors());

app.use(express.static(path.join(__dirname, '../../../small-hassles-court/dist')));

app.get(/(.*)/, (req, res) => {
	res.sendFile(path.join(__dirname, '../../../small-hassles-court/dist/index.html'));
});

export default app;
